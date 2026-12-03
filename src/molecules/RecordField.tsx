'use client'

// RecordField — one field from its definition, bound by name to the
// surrounding `Form`: label, value or input, error, saving state and the
// actions at its edge (R-19). It binds through `FormField`, which shows the
// error and the hints of a dependent field (R-27).
//
// Quiet presentation (default when the record saves per field): the value
// reads as text and turns into the input on click, Enter or F2. The input
// commits when the user is done with it, which saves the field, and turns back
// into text; Escape restores the value it opened with. Control presentation
// (default when the record saves explicitly): the input stands open. A
// placement's `presentation` sets it for one field.
//
// The field's `suffix` stands after the value and after the input, passive. A
// placement's `renderOption`, `renderValue` and `suffix` win over the definition's.
//
// One commit path: the input's `onCommit` calls `commitField`. The binding's
// `onBlur`, which commits as well, is not wired.
//
// A chip is one of the family of a record's head row: an editable chip opens
// the field's input, or the place's `editor` in its popover, and reads the
// place's `display`; a field that only reads is a read-only chip of the same
// form. Among open inputs (`control`) a value that only reads stands in the
// frame of a field. An input with a clear control of its own takes the action
// `clear` inside it. A field whose `visibleWhen` does not hold renders nothing. A `label` of the place names
// the field in the error overview and in the hints of the fields depending on
// it. `disabled` locks the input and puts its reason under it; a chip shows
// its reason as a tooltip as well, and in a row of chips (`ChipReasonsContext`)
// the row states each reason once under the chips instead.
//
// `loading` stands the field as a busy placeholder of its input's shape.
// `collapsed` puts a link-shaped button in its place until the user asks for
// the field, it holds a value or an error, or `focusField` reveals it.
//
// A row of a property column (`layout: 'property'`) is quiet whatever the
// form's saving: the value reads as text, the row lights up on hover and shows
// at its end a chevron for a choice or a pencil for anything typed, and a
// click on the row opens the input. A field with several values stands as its
// value chips and a dashed chip that adds one.
//
// What a value reads as outside a column: a due date as its date in the colour
// of its pressure, a duration in hours and minutes named.

import {
  createContext,
  lazy,
  useLayoutEffect,
  useMemo,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import {useWatch} from 'react-hook-form'
import type {AnyRecordForm} from '../hooks/form-context'
import {useKnownOptions, useResolvedRecordForm} from '../hooks/form-context'
import {useLabels} from '../i18n/context'
import {fillLabel} from '../internal/collection/labels'
import {editorKindOf} from '../internal/data-table/cell-edit'
import {INLINE_FIELD_CONTAINER, INLINE_FIELD_FRAME, INLINE_GRID_FRAME, INLINE_GRID_VALUE_ROW, InlineGridContext, PROPERTY_EDIT_SLOT, PROPERTY_FIELD_FRAME, PROPERTY_REVEAL} from '../internal/inline-field-frame'
import {DEFAULT_RECORD_TITLE_LABELS, SaveStatus} from '../internal/record-title'
import {cn} from '../lib/cn'
import {isMissingFieldValue} from '../lib/field-format'
import {dependencyIdsOf, fieldPlaceholderOf, fieldRoleOf, isFieldEditable, multilineRowsOf, numericInputOf, percentDisplayOf, type FieldDefinition} from '../lib/fields'
import {fieldAtPlacement, isFieldVisible, type FieldActionEntry, type FieldEdgeActions, type FieldEditorContext, type FieldPlacement} from '../lib/form'
import type {FieldSaveStatus, FormFieldBinding, RecordFieldLabels, RecordFieldProps} from '../lib/record-components'
import {Button} from '../atoms/Button'
import {AddIcon, ChevronDown, EditIcon} from '../particles/icons'
import {DueLabel} from '../atoms/DueLabel'
import {Skeleton} from '../ui/skeleton'
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from '../ui/tooltip'
import {FieldActions, FieldInput, FieldValueChips, SelectedOption, fieldActionNow, hasOwnClear} from './FieldInput'
import {withCreatedOptions} from '../internal/field-option-loads'
import {FieldValue} from '../atoms/FieldValue'
import {recordFormShared} from '../hooks/form-context'
import {FormField} from './FormField'
import {useFormFieldId, useFormFieldMessageId} from '../hooks/form-field-context'

export type {RecordFieldLabels, RecordFieldProps} from '../lib/record-components'

const RichTextField = lazy(() => import('../organisms/RichTextField').then(module => ({default: module.RichTextField})))

export const DEFAULT_RECORD_FIELD_LABELS: RecordFieldLabels = {
  ...DEFAULT_RECORD_TITLE_LABELS,
  locked: 'Choose {field} first',
  cleared: 'Cleared because {field} changed',
  moreActions: 'More actions',
  clear: 'Clear',
  today: 'Today',
  thisMonth: 'This month',
  now: 'Now',
  choose: 'Choose…',
  showSecret: 'Show',
  hideSecret: 'Hide',
  pickColor: 'Choose colour',
  colorDefault: 'Use default',
  removeValue: 'Remove {value}',
  addValue: 'Add',
  optional: 'optional',
  reveal: 'Add {field}',
  revealGroupEmpty: 'empty',
  loading: 'Loading {field}…',
}

// --- Which fields a place edits ------------------------------------------------

/**
 * Which fields `mode: 'auto'` edits. `editable`: what the definition marks `editable`, as a record page and a
 * detail panel do. `placed`: every field placed, as a form does.
 */
export type RecordFieldEdits = 'editable' | 'placed'

const RecordFieldScopeContext = createContext<RecordFieldEdits | null>(null)

export interface RecordFieldScopeProps {
  edits: RecordFieldEdits
  children: ReactNode
}

/**
 * Sets which fields the record fields inside edit. Without a scope a form that creates a record (no `record`)
 * edits every field it places, any other form what the definitions mark `editable`. `readOnly` at a place wins.
 */
export function RecordFieldScope({edits, children}: RecordFieldScopeProps) {
  return <RecordFieldScopeContext.Provider value={edits}>{children}</RecordFieldScopeContext.Provider>
}

function editsField(field: FieldDefinition<unknown>, record: unknown, scope: RecordFieldEdits | null): boolean {
  const edits = scope ?? (record === undefined ? 'placed' : 'editable')
  if (edits === 'placed') return true
  return record === undefined ? field.editable !== undefined && field.editable !== false : isFieldEditable(field, record)
}

/**
 * Whether a field at a place is edited, as `RecordField` decides it for `mode`: the answer of the surrounding scope
 * and the record. For a row that stands for several fields shown on request and must know which of them would edit.
 */
export function useEditsPlacement(form: AnyRecordForm, mode: NonNullable<RecordFieldProps['mode']> = 'auto'): (field: FieldDefinition<unknown>, placement: Pick<FieldPlacement, 'readOnly'>) => boolean {
  const scope = useContext(RecordFieldScopeContext)
  return (field, placement) => mode === 'edit' || (mode === 'auto' && placement.readOnly !== true && editsField(field, form.record, scope))
}

/** Types whose input reads well enough to stand open even in a quiet presentation: a switch, a file list, a rating. */
function hasQuietForm(field: FieldDefinition<unknown>): boolean {
  return field.type !== 'boolean' && field.type !== 'files' && numericInputOf(field) !== 'rating'
}

/** A text of several lines keeps its line breaks where it reads. */
const LINE_BREAKS = 'whitespace-pre-line break-words'

// --- Layout ----------------------------------------------------------------------

// The label in a column beside label-less rows: description, control and message stand in the second column. A
// field narrower than 28rem, e.g. on a phone, stacks its label above the input (R-26); the frame around it is the
// container the width is read from.
// A chip names itself; its label stays for assistive technology.
const CHIP_FRAME = 'inline-flex max-w-full flex-col [&>label]:sr-only'
// A hidden label stays the accessible name; it takes no space, so the input stands where the label stood.
const HIDDEN_LABEL = '[&>label]:sr-only'
// The frame of a field without its input: the border and radius of `field-shell` on a muted surface.
const READ_FRAME = 'rounded-[var(--radius)] border-[1.5px] border-border surface-sunken px-3 body-sm'

const EMPTY_CONTEXT: Record<string, unknown> = {}

// --- Reasons of locked chips -------------------------------------------------------

/**
 * A row of chips that states the reason of each locked chip once under the chips: a chip registers its reason and
 * is described by the element that states it.
 */
export interface ChipReasons {
  /** Registers the reason of the chip `name`; returns the unregister. Stable for the row's lifetime. */
  register: (name: string, reason: string) => () => void
  /** The id of the element that states `reason`, once a chip registered it. */
  idOf: (reason: string) => string | undefined
}

export const ChipReasonsContext = createContext<ChipReasons | null>(null)

/** A locked chip with its reason as a tooltip; the wrapper takes the focus and the pointer the locked chip does not. */
function LockedChip({reason, describedBy, children}: {reason: string; describedBy: string | undefined; children: ReactNode}) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span data-slot="locked-chip" tabIndex={0} aria-describedby={describedBy} className="inline-flex max-w-full rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {children}
          </span>
        </TooltipTrigger>
        <TooltipContent>{reason}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

/**
 * Registers the label a place gives a field, so the error overview and the hints of the fields depending on it
 * name it as the page does. Set while rendering, so a field placed after it reads it in the same pass.
 */
function usePlacedLabel(form: AnyRecordForm, name: string, label: string | undefined) {
  const labels = recordFormShared(form).labels
  const current = useMemo(() => (label === undefined ? undefined : (candidate: string) => (candidate === name ? label : undefined)), [name, label])
  if (current !== undefined && labels.get(name) !== current) labels.set(name, current)
  useLayoutEffect(() => {
    if (current === undefined) return
    labels.set(name, current)
    return () => {
      if (labels.get(name) === current) labels.delete(name)
    }
  }, [labels, name, current])
}

// --- RecordField -------------------------------------------------------------------

export function RecordField({name, mode = 'auto', layout = 'stacked', presentation, className, labels, ...placement}: RecordFieldProps) {
  const form = useResolvedRecordForm(undefined, 'RecordField')
  const scope = useContext(RecordFieldScopeContext)
  const l = useLabels('recordField', DEFAULT_RECORD_FIELD_LABELS, labels)
  const field = form.fields.find(candidate => candidate.id === name)
  if (field === undefined) throw new Error(`No field "${name}" among the fields of the form.`)
  usePlacedLabel(form, name, placement.label)
  const values = useWatch({control: form.methods.control, disabled: field.visibleWhen === undefined}) as Record<string, unknown> | undefined
  const visible = field.visibleWhen === undefined || isFieldVisible(field, values ?? (form.methods.getValues() as Record<string, unknown>))
  const editable = mode === 'edit' || (mode === 'auto' && placement.readOnly !== true && editsField(field, form.record, scope))
  const disabledReason = typeof placement.disabled === 'string' && placement.disabled !== '' ? placement.disabled : undefined
  const chip = (placement.appearance ?? 'field') === 'chip'
  const chipReasons = useContext(ChipReasonsContext)
  const inGrid = useContext(InlineGridContext)
  // In a row of chips the row states the reason of a locked chip, once for every chip it locks.
  const rowReason = visible && chip && editable && chipReasons !== null ? disabledReason : undefined
  const registerReason = chipReasons?.register
  useLayoutEffect(() => (rowReason === undefined || registerReason === undefined ? undefined : registerReason(name, rowReason)), [registerReason, name, rowReason])
  // A field shown on request: once a value, an error, the press or `focusField` showed it, it stays.
  const collapsible = placement.collapsed !== undefined && !chip && editable
  const [revealed, setRevealed] = useState(false)
  const current = useWatch({control: form.methods.control, name, disabled: !collapsible})
  const failed = collapsible && form.errors.some(entry => entry.name === name)
  if (collapsible && !revealed && (failed || !isMissingFieldValue(current))) setRevealed(true)
  const registerReveal = form.registerReveal
  useEffect(() => {
    if (!collapsible) return
    return registerReveal(target => {
      if (target === name) setRevealed(true)
    })
  }, [collapsible, registerReveal, name])
  if (!visible) return null
  if (collapsible && !revealed) {
    const text = placement.collapsed === true ? fillLabel(l.reveal, {field: placement.label ?? field.label}) : placement.collapsed
    return (
      <div data-slot="record-field" data-state="collapsed" className={cn('flex', layout === 'inline' && inGrid && INLINE_GRID_VALUE_ROW, className)}>
        <Button
          variant="link"
          size="sm"
          icon={AddIcon}
          className="h-auto min-h-0 px-0 py-0.5"
          onClick={() => {
            setRevealed(true)
            form.focusField(name)
          }}
        >
          {text}
        </Button>
      </div>
    )
  }
  const hiddenLabel = placement.labelHidden === true
  // A label column without a visible label would stand empty.
  const inline = !chip && !hiddenLabel && layout === 'inline'
  // In the label column of a card the frame is a subgrid; it needs no container of its own.
  const gridded = inline && inGrid
  const property = !chip && !hiddenLabel && layout === 'property'
  const shown = presentation ?? (property || form.saveMode === 'field' ? 'quiet' : 'control')
  const quiet = editable && !chip && shown === 'quiet' && hasQuietForm(field)
  // Among open inputs a value that only reads stands in the frame of a field.
  const framed = !editable && !chip && shown === 'control'
  const frame = (
    <FormField
      name={name}
      label={placement.label ?? field.label}
      hint={placement.hint}
      required={placement.required}
      optional={placement.optional}
      description={placement.description}
      className={cn(chip ? CHIP_FRAME : gridded ? INLINE_GRID_FRAME : inline ? INLINE_FIELD_FRAME : property && PROPERTY_FIELD_FRAME, hiddenLabel && HIDDEN_LABEL, !inline && className)}
      disabled={editable && Boolean(placement.disabled)}
      note={editable && rowReason === undefined ? disabledReason : undefined}
      labels={l}
    >
      {binding => (
        <RecordFieldBody
          form={form}
          field={fieldAtPlacement(field, placement)}
          binding={binding}
          placement={placement}
          editable={editable}
          quiet={quiet}
          framed={framed}
          chip={chip}
          property={property}
          lockedReason={chip && editable ? disabledReason : undefined}
          reasonId={rowReason === undefined ? undefined : chipReasons?.idOf(rowReason)}
          labels={l}
        />
      )}
    </FormField>
  )
  if (!inline || gridded) return frame
  return (
    <div data-slot="record-field-frame" className={cn(INLINE_FIELD_CONTAINER, className)}>
      {frame}
    </div>
  )
}

interface RecordFieldBodyProps {
  form: AnyRecordForm
  field: FieldDefinition<unknown>
  binding: FormFieldBinding
  placement: Omit<FieldPlacement, 'field'>
  editable: boolean
  quiet: boolean
  /** A value that only reads stands in the frame of a field. */
  framed: boolean
  chip: boolean
  /** A row of a property column. */
  property: boolean
  /** A locked chip: the reason it shows as a tooltip. */
  lockedReason: string | undefined
  /** In a row of chips: the id of the element that states the reason under the row. */
  reasonId: string | undefined
  labels: RecordFieldLabels
  /** Set by `FormField` on its only child: the id its label points to. */
  id?: string
}

function RecordFieldBody({form, field: definition, binding, placement: givenPlacement, editable, quiet, framed, chip, property, lockedReason, reasonId, labels: l, id: frameId}: RecordFieldBodyProps) {
  const contextId = useFormFieldId()
  const messageId = useFormFieldMessageId()
  const id = frameId ?? contextId
  const valueId = useId()
  const editId = useId()
  const {name, value} = binding
  // Options the field created through `create` or loaded through `loadOptionsFor` name its values in the text as well.
  const field = withCreatedOptions(definition, useKnownOptions(form, name))
  const control = form.methods.control
  const dependencies = dependencyIdsOf(field)
  const dependencyValues = useWatch({control, name: (dependencies.length === 0 ? [name] : dependencies) as string[], disabled: dependencies.length === 0}) as unknown[]
  const context = dependencies.length === 0 ? EMPTY_CONTEXT : Object.fromEntries(dependencies.map((id, index) => [id, dependencyValues[index]]))
  // The empty text of the place, else of the definition.
  const placeholder = givenPlacement.placeholder ?? fieldPlaceholderOf(definition, form.record)
  const placement = placeholder === givenPlacement.placeholder ? givenPlacement : {...givenPlacement, placeholder}
  const fieldMode = form.saveMode === 'field'
  const status: FieldSaveStatus = fieldMode ? form.fieldStatus(name) : 'idle'

  const [editing, setEditing] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const quietRef = useRef<HTMLButtonElement | null>(null)
  const inputRef = useRef<HTMLDivElement | null>(null)
  const openedWith = useRef<unknown>(undefined)
  const refocus = useRef(false)
  const bindingRef = binding.ref

  const setQuietRef = useCallback(
    (element: HTMLButtonElement | null) => {
      quietRef.current = element
      bindingRef(element)
    },
    [bindingRef],
  )
  const setInputRef = useCallback(
    (element: HTMLDivElement | null) => {
      inputRef.current = element
      bindingRef(element)
    },
    [bindingRef],
  )

  const open = quiet && editing

  // Entering the input moves the focus into it and opens a select's list; leaving it hands the focus back to the
  // text when the user finished on the keyboard or in a list.
  useEffect(() => {
    if (!quiet) return
    if (!editing) {
      if (refocus.current) quietRef.current?.focus()
      refocus.current = false
      return
    }
    const root = inputRef.current
    if (root === null) return
    root.focus()
    const active = document.activeElement
    if (field.type === 'select' && active instanceof HTMLElement && root.contains(active)) {
      active.dispatchEvent(new globalThis.KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}))
    }
  }, [editing, quiet, field.type])

  const startEdit = () => {
    if (binding.disabled) return
    openedWith.current = value
    setEditing(true)
  }
  const stopEdit = (focusText: boolean) => {
    refocus.current = focusText
    setEditing(false)
  }

  const commit = () => {
    if (fieldMode) void form.commitField(name)
    if (!open) return
    const kind = editorKindOf(field)
    const inside = containerRef.current?.contains(document.activeElement) ?? false
    stopEdit(kind === 'picker' || kind === 'toggle' || kind === null || inside)
  }
  const blur = () => {
    if (open) stopEdit(false)
  }

  // An editor of the app leaves once the focus is outside the field, popovers of the editor (portals) excepted.
  const leaveEditor = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget
    if (next instanceof Node && (event.currentTarget.contains(next) || containerRef.current?.contains(next))) return
    if (next instanceof Element && next.closest('[data-radix-popper-content-wrapper]')) return
    blur()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Keys typed in a list of the input (a portal) belong to that list.
    if (!open || event.defaultPrevented || !containerRef.current?.contains(event.target as Node)) return
    // Enter finishes the quiet input, which has committed already, instead of submitting the surrounding form.
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
      event.preventDefault()
      return
    }
    if (event.key !== 'Escape') return
    event.preventDefault()
    form.setFieldValue(name, openedWith.current)
    stopEdit(true)
  }

  // An open input with a clear control of its own clears inside it; the edge keeps the other actions. A quiet field
  // keeps `clear` at its edge, where it reaches the value without opening the input.
  const ownClear = !quiet && placement.editor === undefined && hasOwnClear(field)
  const placedActions: readonly FieldActionEntry[] | undefined = placement.actions
  const edgeActions = ownClear ? placedActions?.filter(entry => entry !== 'clear') : placedActions
  const edgeMenuActions = ownClear ? placement.menuActions?.filter(entry => entry !== 'clear') : placement.menuActions
  const hasActions = (edgeActions?.length ?? 0) > 0 || (edgeMenuActions?.length ?? 0) > 0
  const actions =
    editable && !chip && hasActions ? (
      <FieldActions
        field={field}
        name={name}
        value={value}
        values={form.methods.getValues() as Record<string, unknown>}
        onChange={binding.onChange}
        onCommit={fieldMode ? () => void form.commitField(name) : undefined}
        actions={edgeActions as FieldEdgeActions | undefined}
        menuActions={edgeMenuActions}
        disabled={binding.disabled}
        now={fieldActionNow(field, form.today)}
        labels={l}
      />
    ) : null
  const statusElement = fieldMode && editable ? <SaveStatus status={status} labels={l} /> : null
  const suffix = <FieldSuffix field={field} value={value} record={form.record} />
  const multiline = multilineRowsOf(field) > 0

  if (placement.loading === true) {
    return (
      <div
        data-slot="record-field"
        data-state="loading"
        id={id}
        ref={bindingRef}
        tabIndex={-1}
        role="status"
        aria-busy="true"
        className={cn('outline-none', chip ? 'inline-flex' : cn('flex min-w-0 items-center', property ? 'min-h-9' : 'min-h-field'))}
      >
        <Skeleton aria-hidden className={chip ? 'h-7 w-24 rounded-md' : cn('w-full rounded-[var(--radius)]', field.type === 'richText' ? 'h-24' : 'h-field')} />
        <span className="sr-only">{fillLabel(l.loading, {field: placement.label ?? field.label})}</span>
      </div>
    )
  }

  if (!editable && chip) {
    return (
      <div data-slot="record-field" data-state="chip-read" ref={bindingRef} tabIndex={-1} className="inline-flex max-w-full items-center gap-1 outline-none">
        <FieldValueChips
          field={field}
          value={value}
          id={id}
          title={placement.label ?? field.label}
          aria-describedby={messageId}
          placeholder={placement.placeholder}
          today={form.today}
          display={placement.display === undefined || isMissingFieldValue(value) ? undefined : placement.display({field, value, record: form.record})}
        />
        {suffix}
      </div>
    )
  }

  if (!editable) {
    // The frame of a field around a value that reads among open inputs; formatted text brings a surface of its own.
    const frame = cn(
      framed && field.type !== 'richText' ? cn(READ_FRAME, multiline ? 'items-start py-2' : 'items-center') : 'items-center',
      property && 'min-h-9! body-sm',
    )
    // A bar fills its line and does not break; its suffix stands beside it.
    if (percentDisplayOf(field) === 'bar') {
      return (
        <div data-slot="record-field" data-state="read" data-framed={framed || undefined} id={id} ref={bindingRef} tabIndex={-1} className={cn('flex min-h-field min-w-0 gap-2 outline-none', frame)}>
          <ReadValue field={field} value={value} record={form.record} placement={placement} today={form.today} />{' '}
          {suffix}
        </div>
      )
    }
    return (
      <div data-slot="record-field" data-state="read" data-framed={framed || undefined} id={id} ref={bindingRef} tabIndex={-1} className={cn('flex min-h-field min-w-0 outline-none', frame)}>
        {/* Value and suffix are one run of text: where the value breaks, the suffix breaks with it. */}
        <div data-slot="record-field-value" className="min-w-0 break-words">
          <ReadValue field={field} value={value} record={form.record} placement={placement} framed={framed} today={form.today} />{' '}
          <FieldSuffix field={field} value={value} record={form.record} inline />
        </div>
      </div>
    )
  }

  const editorContext: FieldEditorContext = {
    field,
    name,
    value,
    onChange: binding.onChange,
    onCommit: commit,
    onBlur: blur,
    context,
    invalid: binding.invalid,
    disabled: binding.disabled,
    id: id ?? '',
    appearance: 'field',
  }

  if (chip) {
    const shown = placement.display !== undefined && !isMissingFieldValue(value) ? placement.display({field, value, record: form.record}) : undefined
    const describedBy = [messageId, reasonId].filter(Boolean).join(' ') || undefined
    // The chip is the library's in every case; an app's editor fills its popover.
    const chipControl = (
      <FieldInput
        ref={setInputRef}
        field={definition}
        name={name}
        id={id}
        appearance="chip"
        value={value}
        onChange={binding.onChange}
        onCommit={commit}
        context={context}
        disabled={binding.disabled}
        invalid={binding.invalid}
        placeholder={placement.placeholder}
        today={form.today}
        actions={placement.actions}
        menuActions={placement.menuActions}
        values={form.methods.getValues() as Record<string, unknown>}
        record={form.record}
        chipDisplay={shown}
        editor={placement.editor}
        aria-describedby={describedBy}
        labels={l}
      />
    )
    return (
      <div data-slot="record-field" data-state="chip" className="inline-flex max-w-full items-center gap-1">
        {lockedReason === undefined ? (
          chipControl
        ) : (
          <LockedChip reason={lockedReason} describedBy={describedBy}>
            {chipControl}
          </LockedChip>
        )}
        {suffix}
        {statusElement}
      </div>
    )
  }

  // A field with several values in a property row stands as its value chips and the chip that adds one.
  if (property && field.type === 'multiSelect' && placement.editor === undefined) {
    return (
      <div ref={containerRef} data-slot="record-field" data-state="chips" className="flex min-h-9 min-w-0 items-center gap-1 py-1">
        <FieldInput
          ref={setInputRef}
          field={definition}
          name={name}
          id={id}
          appearance="chip"
          value={value}
          onChange={binding.onChange}
          onCommit={commit}
          context={context}
          disabled={binding.disabled}
          invalid={binding.invalid}
          placeholder={placement.placeholder}
          today={form.today}
          values={form.methods.getValues() as Record<string, unknown>}
          record={form.record}
          aria-describedby={messageId}
          labels={l}
        />
        {statusElement}
      </div>
    )
  }

  const input = placement.editor ? (
    <div ref={setInputRef} tabIndex={-1} className="min-w-0 outline-none" onFocus={focusFirstControl} onBlur={leaveEditor}>
      <CustomEditor render={placement.editor} context={editorContext} />
    </div>
  ) : field.type === 'richText' && quiet ? (
    <div ref={setInputRef} tabIndex={-1} className="min-w-0 outline-none" onFocus={focusFirstControl}>
      <Suspense fallback={<Skeleton className="h-24 w-full rounded-md" />}>
        <RichTextField
          id={id}
          mode="read"
          value={typeof value === 'string' ? value : ''}
          onChange={binding.onChange}
          onCommit={() => {
            if (fieldMode) void form.commitField(name)
          }}
          placeholder={placement.placeholder}
          disabled={binding.disabled}
          invalid={binding.invalid}
          aria-describedby={messageId}
        />
      </Suspense>
    </div>
  ) : (
    <FieldInput
      ref={setInputRef}
      field={definition}
      name={name}
      id={id}
      value={value}
      onChange={binding.onChange}
      onCommit={commit}
      onBlur={blur}
      context={context}
      disabled={binding.disabled}
      invalid={binding.invalid}
      placeholder={placement.placeholder}
      today={form.today}
      record={form.record}
      trailing={placement.trailing}
      actions={ownClear && placedActions?.includes('clear') ? ['clear'] : undefined}
      menuActions={ownClear && placement.menuActions?.includes('clear') ? ['clear'] : undefined}
      aria-describedby={messageId}
      labels={l}
    />
  )

  const showsText = quiet && !editing && field.type !== 'richText'

  return (
    <div
      ref={containerRef}
      data-slot="record-field"
      data-state={showsText ? 'quiet' : 'edit'}
      // The field's width decides whether its edge actions stand as buttons or collapse into its menu.
      className={cn('flex min-w-0 items-start gap-1', actions !== null && '@container')}
      onKeyDown={handleKeyDown}
    >
      <div className="min-w-0 flex-1">
        {showsText && property ? (
          <button
            ref={setQuietRef}
            type="button"
            id={id}
            data-slot={PROPERTY_EDIT_SLOT}
            // The name holds the value the button shows (WCAG 2.5.3, label in name).
            aria-labelledby={`${editId} ${valueId}`}
            aria-describedby={messageId}
            aria-invalid={binding.invalid || undefined}
            disabled={binding.disabled}
            className={cn(
              'body-sm flex min-h-9 w-full min-w-0 cursor-pointer gap-2 text-left text-foreground outline-none',
              multiline ? 'items-start py-2' : 'items-center',
              'aria-invalid:text-destructive-text disabled:cursor-not-allowed disabled:opacity-60',
            )}
            onClick={startEdit}
            onKeyDown={event => {
              if (event.key !== 'F2') return
              event.preventDefault()
              startEdit()
            }}
          >
            <span id={valueId} className="flex min-w-0 flex-1 items-center gap-2">
              <span className={cn('min-w-0', multiline ? LINE_BREAKS : 'truncate')}>
                <QuietValue field={field} value={value} record={form.record} placement={placement} today={form.today} />
              </span>{' '}
              {suffix}
            </span>
            <span aria-hidden data-slot="property-affordance" className={cn('flex shrink-0 text-muted-foreground [&_svg]:size-3', PROPERTY_REVEAL)}>
              {isChoice(field) ? <ChevronDown /> : <EditIcon />}
            </span>
            <span id={editId} hidden>
              {fillLabel(l.edit, {field: placement.label ?? field.label})}
            </span>
          </button>
        ) : showsText ? (
          <button
            ref={setQuietRef}
            type="button"
            id={id}
            // The name holds the value the button shows (WCAG 2.5.3, label in name).
            aria-labelledby={`${editId} ${valueId}`}
            aria-describedby={messageId}
            aria-invalid={binding.invalid || undefined}
            disabled={binding.disabled}
            className={cn(
              'flex min-h-field w-full min-w-0 cursor-text rounded-md px-2 -mx-2 text-left outline-none',
              multiline ? 'items-start py-2' : 'items-center',
              'state-hover focus-visible:ring-2 focus-visible:ring-ring',
              'aria-invalid:ring-1 aria-invalid:ring-destructive',
              'disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent',
            )}
            onClick={startEdit}
            onKeyDown={event => {
              if (event.key !== 'F2') return
              event.preventDefault()
              startEdit()
            }}
          >
            <span id={valueId} className="flex min-w-0 items-center gap-2">
              <span className={cn('min-w-0', multiline ? LINE_BREAKS : 'truncate')}>
                <QuietValue field={field} value={value} record={form.record} placement={placement} today={form.today} />
              </span>{' '}
              {suffix}
            </span>
            <span id={editId} hidden>
              {fillLabel(l.edit, {field: placement.label ?? field.label})}
            </span>
          </button>
        ) : (
          input
        )}
      </div>
      {!showsText && <div className={cn('flex shrink-0 items-center empty:hidden', property ? 'min-h-9' : 'min-h-field')}>{suffix}</div>}
      {showsText && placement.trailing !== undefined && placement.trailing !== null && (
        <span data-slot="field-trailing" className="flex min-h-field shrink-0 items-center">
          {placement.trailing}
        </span>
      )}
      {(statusElement !== null || actions !== null) && (
        <div className={cn('flex shrink-0 items-center gap-1', property ? 'min-h-9' : 'min-h-field')}>
          {statusElement}
          {actions !== null && property ? <span className={cn('flex items-center', PROPERTY_REVEAL)}>{actions}</span> : actions}
        </div>
      )}
    </div>
  )
}

/** Hands the focus of a wrapper on to the first control inside it. */
function focusFirstControl(event: FocusEvent<HTMLDivElement>) {
  if (event.target !== event.currentTarget) return
  event.currentTarget.querySelector<HTMLElement>('input, textarea, button, [tabindex="0"], [contenteditable="true"]')?.focus()
}

function CustomEditor({render, context}: {render: (context: FieldEditorContext) => ReactNode; context: FieldEditorContext}) {
  return <>{render(context)}</>
}

interface ValueProps {
  field: FieldDefinition<unknown>
  value: unknown
  record: unknown
  placement: Omit<FieldPlacement, 'field'>
  /** The user's day a due date is read from. */
  today: Date | undefined
}

/** Types whose input is a choice among values: their row opens with a chevron, the others with a pencil. */
function isChoice(field: FieldDefinition<unknown>): boolean {
  return field.type === 'select' || field.type === 'multiSelect' || field.type === 'reference' || field.type === 'person'
}

/** A field's value as a single place reads it: a duration with its units named, else as the table shows it. */
function SingleValue({field, value, today}: {field: FieldDefinition<unknown>; value: unknown; today: Date | undefined}) {
  if (fieldRoleOf(field) === 'due') {
    return <DueLabel date={typeof value === 'string' ? value : null} today={today} timeZone={field.type === 'datetime' ? field.timeZone : undefined} display="date" />
  }
  const units = field.type === 'duration' && field.display === undefined ? 'units' : undefined
  return <FieldValue field={field} value={value} durationDisplay={units} className={multilineRowsOf(field) > 0 ? LINE_BREAKS : undefined} />
}

function ReadValue({field, value, record, placement, today, framed = false}: ValueProps & {framed?: boolean}) {
  if (placement.display) return <>{placement.display({field, value, record})}</>
  // In the frame of a field a chosen option reads as the select beside it shows one.
  if (framed && field.type === 'select' && field.options.some(candidate => candidate.value === value)) return <SelectedOption field={field} value={value} />
  if (field.type === 'richText') {
    return (
      <Suspense fallback={<Skeleton className="h-16 w-full rounded-md" />}>
        <RichTextField
          value={typeof value === 'string' ? value : ''}
          onChange={() => {}}
          readOnly
          placeholder={placement.placeholder}
          // Only among open inputs does a text that reads keep the surface of a field; elsewhere it is text.
          className={framed ? undefined : 'border-0 bg-transparent px-0 py-0'}
        />
      </Suspense>
    )
  }
  if (isMissingFieldValue(value) && placement.placeholder !== undefined) {
    return <span className="text-muted-foreground">{placement.placeholder}</span>
  }
  return <SingleValue field={field} value={value} today={today} />
}

function QuietValue({field, value, record, placement, today}: ValueProps) {
  if (placement.display) return <>{placement.display({field, value, record})}</>
  if (isMissingFieldValue(value) && placement.placeholder !== undefined) {
    return <span className="text-muted-foreground">{placement.placeholder}</span>
  }
  return <SingleValue field={field} value={value} today={today} />
}

/** The field's `suffix` for the value as it stands; nothing without one. */
/** `inline`: part of the value's run of text, breaking with it; else a box of its own beside the value or input. */
function FieldSuffix({field, value, record, inline = false}: {field: FieldDefinition<unknown>; value: unknown; record: unknown; inline?: boolean}) {
  const content = field.suffix?.(value, record)
  if (content === undefined || content === null || content === false || content === '') return null
  return (
    <span data-slot="field-suffix" data-inline={inline || undefined} className={cn('body-sm text-muted-foreground tabular-nums', !inline && 'shrink-0')}>
      {content}
    </span>
  )
}
