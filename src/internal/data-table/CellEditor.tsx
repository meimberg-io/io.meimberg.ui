'use client'

// The editor of one cell: the input atom of the field type, the draft value and
// the keyboard contract (Enter, Tab, Escape, blur). It reports once how the
// edit ended and where the focus should go.

import {useEffect, useRef, useState, type KeyboardEvent, type MutableRefObject, type ReactNode} from 'react'
import {Avatar} from '../../atoms/Avatar'
import {Combobox, type ComboboxItem} from '../../atoms/Combobox'
import {CurrencyField} from '../../atoms/CurrencyField'
import {DatePicker} from '../../atoms/DatePicker'
import {DateTimePicker} from '../../molecules/DateTimePicker'
import {DurationField} from '../../atoms/DurationField'
import {MonthPicker} from '../../atoms/MonthPicker'
import {MultiSelect} from '../../molecules/MultiSelect'
import {NumberField} from '../../atoms/NumberField'
import {PercentField} from '../../atoms/PercentField'
import {Select} from '../../atoms/Select'
import {TextField} from '../../atoms/TextField'
import {TimeField} from '../../atoms/TimeField'
import {multilineRowsOf, wrapLinesOf, type FieldDefinition, type FieldReference} from '../../lib/fields'
import type {DurationDisplay} from '../../lib/format'
import {FieldStepInput, isStepInput} from '../field-step-input'
import {focusWhenShown} from '../focus-when-shown'
import {editorKindOf, type EditorKind} from './cell-edit'
import {initialsOf} from './cell-format'
import {lineClampStyle} from './table-styles'
import {fillLabel, type DataTableLabels} from './labels'
import type {DataTableCellEditMove, DataTableCellEditorContext} from './types'

/** Where the focus goes after an edit; see `DataTableCellEditMove`. */
export type EditMove = DataTableCellEditMove

export type EditResult = {commit: true; value: unknown} | {commit: false}

// 32 px in the comfortable tier, 26 px in the compact tier: one step below the row height.
const CONTROL = 'h-8 in-data-[density=compact]:h-6.5'
/** A number in a column stands at its end, as the cells around it do. */
const NUMERIC_CONTROL = `${CONTROL} text-right`
const TRIGGER = 'w-full h-8 in-data-[density=compact]:h-6.5'
const STEP = 'flex w-full items-center gap-3 px-3 h-8 min-h-0 in-data-[density=compact]:h-6.5 in-data-[density=compact]:px-2'
const OPEN_KEY = 'Enter'

export interface CellEditorProps<Row> {
  field: FieldDefinition<Row>
  row: Row
  /** The value the draft starts with. */
  initial: unknown
  /** Text typed to start the edit; it replaces the value of an input. */
  startText?: string
  labels: DataTableLabels
  durationDisplay?: DurationDisplay
  custom?: (context: DataTableCellEditorContext<Row>) => ReactNode
  onFinish: (result: EditResult, move: EditMove) => void
  /** Set by the editor: ends the edit and keeps the draft without moving the focus. */
  flushRef: MutableRefObject<(() => void) | null>
  /** Set by the editor: the draft value, for a table that has to end the edit after the editor is gone. */
  draftRef: MutableRefObject<unknown>
}

function toItem(reference: FieldReference): ComboboxItem {
  return {id: reference.id, label: reference.label}
}

interface ReferenceEditorProps<Row> {
  field: Extract<FieldDefinition<Row>, {type: 'reference' | 'person'}>
  value: FieldReference | null
  label: string
  onChoose: (value: FieldReference) => void
}

function ReferenceEditor<Row>({field, value, label, onChoose}: ReferenceEditorProps<Row>) {
  // Records a search returned: they resolve the choice and render the options with every property of the app.
  const [known, setKnown] = useState<ReadonlyMap<string, FieldReference>>(() => new Map())
  const {loadOptions, options = [], renderOption, renderValue} = field
  const loadItems = loadOptions
    ? async (query: string) => {
        const references = await loadOptions(query, {})
        setKnown(previous => new Map([...previous, ...references.map(reference => [reference.id, reference] as const)]))
        return references.map(toItem)
      }
    : undefined
  const byId = (id: string, item: ComboboxItem): FieldReference =>
    known.get(id) ?? options.find(reference => reference.id === id) ?? (value?.id === id ? value : {id, label: String(item.label)})
  const person = (reference: FieldReference) => (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar size="xs" src={reference.imageUrl} initials={initialsOf(reference.label)} colorSeed={reference.id} decorative />
      <span className="truncate">{reference.label}</span>
    </span>
  )
  const own = (render: ((reference: FieldReference) => ReactNode) | undefined) =>
    render ? (item: ComboboxItem) => render(byId(item.id, item)) : field.type === 'person' ? (item: ComboboxItem) => person(byId(item.id, item)) : undefined
  return (
    <Combobox
      aria-label={label}
      className={CONTROL}
      items={options.length > 0 ? options.map(toItem) : value ? [toItem(value)] : []}
      value={value?.id ?? null}
      selectedItem={value ? toItem(value) : null}
      searchable={loadOptions !== undefined || options.length > MANY_OPTIONS}
      loadItems={loadItems}
      renderItem={own(renderOption)}
      renderSelected={own(renderValue)}
      onChange={(id, item) => onChoose(byId(id, item))}
    />
  )
}

const MANY_OPTIONS = 7

function CustomEditor<Row>({render, context}: {render: (context: DataTableCellEditorContext<Row>) => ReactNode; context: DataTableCellEditorContext<Row>}) {
  return <>{render(context)}</>
}

export function CellEditor<Row>({field, row, initial, startText, labels, durationDisplay, custom, onFinish, flushRef, draftRef}: CellEditorProps<Row>) {
  const [draft, setDraft] = useState<unknown>(initial)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const finishedRef = useRef(false)
  const insideRef = useRef(false)
  // The focus has left the editor: a blur whose target is outside it, until the focus comes back.
  const leftRef = useRef(false)
  const pendingMove = useRef<EditMove | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const onFinishRef = useRef(onFinish)
  const kind: EditorKind = custom ? 'picker' : (editorKindOf(field) ?? 'picker')
  const label = fillLabel(labels.editCell, {field: field.label})

  useEffect(() => {
    draftRef.current = initial
    // The draft starts with the value the editor opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const update = (value: unknown) => {
    draftRef.current = value
    setDraft(value)
  }

  const finish = (result: EditResult, move: EditMove) => {
    if (finishedRef.current) return
    finishedRef.current = true
    window.clearTimeout(timer.current)
    onFinishRef.current(result, move)
  }

  /** A choice in a list ends the edit at once. */
  const choose = (value: unknown) => {
    update(value)
    finish({commit: true, value}, 'stay')
  }

  /** `commit` of a custom editor: the draft unless a value is given; `stay` becomes `leave` once the focus has left the editor. */
  const commitCustom = (value?: unknown, move: EditMove = 'stay') => {
    if (value !== undefined) update(value)
    finish({commit: true, value: value === undefined ? draftRef.current : value}, move === 'stay' && leftRef.current ? 'leave' : move)
  }

  const inputOf = () => wrapperRef.current?.querySelector<HTMLInputElement>('input') ?? null

  // A date with time has two controls: Tab moves between its day and its time, its time input takes Enter and Tab
  // as an input does.
  const timeInput = field.type === 'datetime' && !custom
  const isInputTarget = (target: EventTarget) => (kind === 'input' || timeInput) && target instanceof HTMLInputElement
  const tabStaysInside = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!timeInput) return false
    const input = inputOf()
    return event.shiftKey ? event.target === input : event.target !== input && input !== null
  }

  // Focus the control; an input takes the typed start or selects its text; a select opens.
  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    // A rating focuses its chosen dot, a slider its thumb.
    const control =
      wrapper.querySelector<HTMLElement>('[role="radio"][tabindex="0"], [role="slider"]') ??
      wrapper.querySelector<HTMLElement>('input, textarea, button, [tabindex="0"]')
    if (!control) return
    focusWhenShown(control)
    if (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement) {
      if (startText === undefined) {
        control.select()
      } else {
        const prototype = control instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
        const setValue = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
        setValue?.call(control, startText)
        control.dispatchEvent(new Event('input', {bubbles: true}))
      }
    } else if (field.type === 'select' && !custom) {
      control.dispatchEvent(new KeyboardEvent('keydown', {key: OPEN_KEY, bubbles: true, cancelable: true}))
    }
    // The control is focused once, when the editor opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    onFinishRef.current = onFinish
  })

  useEffect(() => {
    flushRef.current = () => {
      if (finishedRef.current) return
      // Blurring makes an input parse its text; the draft is final after it.
      const active = document.activeElement
      if (active instanceof HTMLElement && wrapperRef.current?.contains(active)) active.blur()
      finish({commit: true, value: draftRef.current}, 'leave')
    }
    return () => {
      flushRef.current = null
    }
  })

  const settle = () => {
    if (finishedRef.current || insideRef.current) return
    const move = pendingMove.current
    if (move === 'next' || move === 'previous') {
      const input = inputOf()
      if (input?.getAttribute('aria-invalid') === 'true') {
        pendingMove.current = null
        input.focus()
        return
      }
    }
    finish({commit: true, value: draftRef.current}, move ?? 'leave')
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const wrapper = wrapperRef.current
    // Keys typed in a list (a portal) belong to that list.
    if (event.defaultPrevented || !wrapper || !wrapper.contains(event.target as Node)) return
    if (event.key === 'Escape') {
      event.preventDefault()
      finish({commit: false}, 'stay')
    } else if (event.key === 'Enter' && (kind === 'input' || isInputTarget(event.target) || (custom && event.target instanceof HTMLInputElement))) {
      // In a text of several lines Enter breaks the line; Cmd+Enter or Ctrl+Enter commits.
      if (event.target instanceof HTMLTextAreaElement && !event.metaKey && !event.ctrlKey) return
      event.preventDefault()
      const input = event.target as HTMLElement
      // The input has parsed its text on this key; unparsable text keeps the editor open.
      queueMicrotask(() => {
        if (input.getAttribute('aria-invalid') === 'true') return
        finish({commit: true, value: draftRef.current}, 'down')
      })
    } else if (event.key === 'Tab') {
      if (tabStaysInside(event)) return
      event.preventDefault()
      const move: EditMove = event.shiftKey ? 'previous' : 'next'
      if (kind === 'input' || isInputTarget(event.target)) {
        pendingMove.current = move
        ;(event.target as HTMLElement).blur()
      } else {
        finish({commit: true, value: draftRef.current}, move)
      }
    }
  }

  // Enter on the closed trigger of a multi select commits; opening is for the arrow keys, Space and the mouse.
  const handleKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    if (kind !== 'multi' || event.key !== 'Enter' || event.target !== event.currentTarget.querySelector('[role="combobox"]')) return
    if ((event.target as HTMLElement).getAttribute('aria-expanded') === 'true') return
    event.preventDefault()
    event.stopPropagation()
    finish({commit: true, value: draftRef.current}, 'down')
  }

  let control: ReactNode
  if (custom) {
    control = <CustomEditor render={custom} context={{row, field, value: draft, onChange: update, commit: commitCustom, cancel: () => finish({commit: false}, 'stay')}} />
  } else if (isStepInput(field)) {
    control = <FieldStepInput aria-label={label} className={STEP} field={field} value={draft} onChange={update} onChoose={() => finish({commit: true, value: draftRef.current}, 'stay')} />
  } else {
    switch (field.type) {
      case 'text': {
        const rows = multilineRowsOf(field)
        control =
          rows > 0 ? (
            // The text area lies over the rows below. The text it opened with stays in the flow, unseen, so the row keeps its height.
            <div className="relative min-h-8 w-full px-3 in-data-[density=compact]:min-h-6.5 in-data-[density=compact]:px-2">
              <span aria-hidden className="invisible block whitespace-pre-line break-words" style={lineClampStyle(wrapLinesOf(field))}>
                {typeof initial === 'string' ? initial : ''}
              </span>
              <TextField
                as="textarea"
                aria-label={label}
                rows={rows}
                className="absolute inset-x-0 top-0 z-20 shadow-md"
                value={typeof draft === 'string' ? draft : ''}
                onChange={event => update(event.target.value)}
              />
            </div>
          ) : (
            <TextField aria-label={label} className={CONTROL} value={typeof draft === 'string' ? draft : ''} onChange={event => update(event.target.value)} />
          )
        break
      }
      case 'number':
        control = <NumberField aria-label={label} className={NUMERIC_CONTROL} value={(draft as number | null) ?? null} decimals={field.decimals} unit={field.unit} onChange={update} />
        break
      case 'currency':
        control = <CurrencyField aria-label={label} className={NUMERIC_CONTROL} value={(draft as number | null) ?? null} currency={field.currency} decimals={field.decimals} onChange={update} />
        break
      case 'percent':
        control = <PercentField aria-label={label} className={NUMERIC_CONTROL} value={(draft as number | null) ?? null} basis={field.basis} decimals={field.decimals} onChange={update} />
        break
      case 'duration':
        control = <DurationField aria-label={label} className={NUMERIC_CONTROL} value={(draft as number | null) ?? null} display={durationDisplay ?? field.display} onChange={update} />
        break
      case 'time':
        control = <TimeField aria-label={label} className={CONTROL} value={(draft as string | null) ?? null} onChange={update} />
        break
      case 'date':
        control = <DatePicker aria-label={label} size="sm" className={TRIGGER} value={(draft as string | null) ?? null} onChange={choose} />
        break
      case 'datetime':
        control = <DateTimePicker aria-label={label} size="sm" className={TRIGGER} value={(draft as string | null) ?? null} timeZone={field.timeZone} onChange={update} />
        break
      case 'month':
        control = <MonthPicker aria-label={label} size="sm" className={TRIGGER} value={(draft as string | null) ?? null} onChange={choose} />
        break
      case 'select':
        control = (
          <Select
            aria-label={label}
            size="sm"
            className={TRIGGER}
            value={typeof draft === 'string' ? draft : null}
            options={field.options.map(option => ({value: option.value, label: option.label}))}
            onChange={choose}
          />
        )
        break
      case 'multiSelect':
        control = (
          <MultiSelect
            aria-label={label}
            className={CONTROL}
            maxVisible={1}
            items={field.options.map(option => ({id: option.value, label: option.label}))}
            value={Array.isArray(draft) ? (draft as string[]) : []}
            onChange={update}
          />
        )
        break
      case 'reference':
      case 'person':
        control = <ReferenceEditor field={field} label={label} value={(draft as FieldReference | null) ?? null} onChoose={choose} />
        break
      default:
        control = null
    }
  }

  return (
    <div
      ref={wrapperRef}
      data-slot="cell-editor"
      className="-mx-3 flex items-center in-data-[density=compact]:-mx-2"
      onKeyDownCapture={handleKeyDownCapture}
      onKeyDown={handleKeyDown}
      // A right click in an input belongs to the browser's menu, not to the row's.
      onContextMenu={event => event.stopPropagation()}
      onFocus={() => {
        insideRef.current = true
        leftRef.current = false
      }}
      onBlurCapture={event => {
        leftRef.current = !(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))
      }}
      onBlur={() => {
        insideRef.current = false
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(settle, 0)
      }}
    >
      {control}
    </div>
  )
}
