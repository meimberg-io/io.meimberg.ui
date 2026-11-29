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

import {
  createContext,
  lazy,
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
import {useCreatedOptions, useResolvedRecordForm} from '../hooks/form-context'
import {useLabels} from '../i18n/context'
import {fillLabel} from '../internal/collection/labels'
import {editorKindOf} from '../internal/data-table/cell-edit'
import {cn} from '../lib/cn'
import {isMissingFieldValue} from '../lib/field-format'
import {isFieldEditable, multilineRowsOf, numericInputOf, percentDisplayOf, type FieldDefinition} from '../lib/fields'
import {fieldAtPlacement, type FieldEditorContext, type FieldPlacement} from '../lib/form'
import type {FieldSaveStatus, FormFieldBinding, RecordFieldLabels, RecordFieldProps} from '../lib/record-components'
import {Check, Loader2} from '../particles/icons'
import {Skeleton} from '../ui/skeleton'
import {FieldActions, FieldInput, fieldActionNow, withCreatedOptions} from './FieldInput'
import {FieldValue} from './FieldValue'
import {FormField, useFormFieldId} from './FormField'

export type {RecordFieldLabels, RecordFieldProps} from '../lib/record-components'

const RichTextField = lazy(() => import('./RichTextField').then(module => ({default: module.RichTextField})))

export const DEFAULT_RECORD_FIELD_LABELS: RecordFieldLabels = {
  saving: 'Saving…',
  saved: 'Saved',
  locked: 'Choose {field} first',
  cleared: 'Cleared because {field} changed',
  edit: 'Edit {field}',
  moreActions: 'More actions',
  clear: 'Clear',
  today: 'Today',
  thisMonth: 'This month',
  now: 'Now',
  choose: 'Choose…',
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
const INLINE_CONTAINER = '@container min-w-0'
const INLINE_FRAME =
  '@min-[28rem]:grid @min-[28rem]:grid-cols-[minmax(6rem,40%)_minmax(0,1fr)] @min-[28rem]:items-start @min-[28rem]:gap-x-3 @min-[28rem]:[&>*]:col-start-2 @min-[28rem]:[&>label]:col-start-1 @min-[28rem]:[&>label]:row-span-3 @min-[28rem]:[&>label]:mb-0 @min-[28rem]:[&>label]:flex @min-[28rem]:[&>label]:min-h-field @min-[28rem]:[&>label]:items-center'
// A chip names itself; its label stays for assistive technology.
const CHIP_FRAME = 'inline-flex max-w-full flex-col [&>label]:sr-only'
// A hidden label stays the accessible name; it takes no space, so the input stands where the label stood.
const HIDDEN_LABEL = '[&>label]:sr-only'

const EMPTY_CONTEXT: Record<string, unknown> = {}

// --- RecordField -------------------------------------------------------------------

export function RecordField({name, mode = 'auto', layout = 'stacked', presentation, className, labels, ...placement}: RecordFieldProps) {
  const form = useResolvedRecordForm(undefined, 'RecordField')
  const scope = useContext(RecordFieldScopeContext)
  const l = useLabels('recordField', DEFAULT_RECORD_FIELD_LABELS, labels)
  const field = form.fields.find(candidate => candidate.id === name)
  if (field === undefined) throw new Error(`No field "${name}" among the fields of the form.`)
  const editable = mode === 'edit' || (mode === 'auto' && placement.readOnly !== true && editsField(field, form.record, scope))
  const chip = (placement.appearance ?? 'field') === 'chip'
  const shown = presentation ?? (form.saveMode === 'field' ? 'quiet' : 'control')
  const quiet = editable && !chip && shown === 'quiet' && hasQuietForm(field)
  const hiddenLabel = placement.labelHidden === true
  // A label column without a visible label would stand empty.
  const inline = !chip && !hiddenLabel && layout === 'inline'
  const frame = (
    <FormField
      name={name}
      label={placement.label ?? field.label}
      hint={placement.hint}
      required={placement.required}
      description={placement.description}
      className={cn(chip ? CHIP_FRAME : inline && INLINE_FRAME, hiddenLabel && HIDDEN_LABEL, !inline && className)}
      labels={l}
    >
      {binding => (
        <RecordFieldBody form={form} field={fieldAtPlacement(field, placement)} binding={binding} placement={placement} editable={editable} quiet={quiet} chip={chip} labels={l} />
      )}
    </FormField>
  )
  if (!inline) return frame
  return (
    <div data-slot="record-field-frame" className={cn(INLINE_CONTAINER, className)}>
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
  chip: boolean
  labels: RecordFieldLabels
  /** Set by `FormField` on its only child: the id its label points to. */
  id?: string
}

function RecordFieldBody({form, field: definition, binding, placement, editable, quiet, chip, labels: l, id: frameId}: RecordFieldBodyProps) {
  const contextId = useFormFieldId()
  const id = frameId ?? contextId
  const valueId = useId()
  const editId = useId()
  const {name, value} = binding
  // Options the field created through `create` name its values in the text as well.
  const field = withCreatedOptions(definition, useCreatedOptions(form, name).options)
  const control = form.methods.control
  const dependency = useWatch({control, name: field.dependsOn ?? name, disabled: field.dependsOn === undefined})
  const context = field.dependsOn === undefined ? EMPTY_CONTEXT : {[field.dependsOn]: dependency}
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

  const hasActions = (placement.actions?.length ?? 0) > 0 || (placement.menuActions?.length ?? 0) > 0
  const actions =
    editable && !chip && hasActions ? (
      <FieldActions
        field={field}
        name={name}
        value={value}
        values={form.methods.getValues() as Record<string, unknown>}
        onChange={binding.onChange}
        onCommit={fieldMode ? () => void form.commitField(name) : undefined}
        actions={placement.actions}
        menuActions={placement.menuActions}
        disabled={binding.disabled}
        now={fieldActionNow(field, form.today)}
        labels={l}
      />
    ) : null
  const statusElement = fieldMode && editable ? <SaveStatus status={status} labels={l} /> : null
  const suffix = <FieldSuffix field={field} value={value} record={form.record} />
  const multiline = multilineRowsOf(field) > 0

  if (!editable) {
    // A bar fills its line and does not break; its suffix stands beside it.
    if (percentDisplayOf(field) === 'bar') {
      return (
        <div data-slot="record-field" data-state="read" id={id} ref={bindingRef} tabIndex={-1} className="flex min-h-field min-w-0 items-center gap-2 outline-none">
          <ReadValue field={field} value={value} record={form.record} placement={placement} />{' '}
          {suffix}
        </div>
      )
    }
    return (
      <div data-slot="record-field" data-state="read" id={id} ref={bindingRef} tabIndex={-1} className="flex min-h-field min-w-0 items-center outline-none">
        {/* Value and suffix are one run of text: where the value breaks, the suffix breaks with it. */}
        <div data-slot="record-field-value" className="min-w-0 break-words">
          <ReadValue field={field} value={value} record={form.record} placement={placement} />{' '}
          <FieldSuffix field={field} value={value} record={form.record} inline />
        </div>
      </div>
    )
  }

  if (chip) {
    return (
      <div data-slot="record-field" data-state="chip" className="inline-flex max-w-full items-center gap-1">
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
          labels={l}
        />
        {suffix}
        {statusElement}
      </div>
    )
  }

  const input = placement.editor ? (
    <div ref={setInputRef} tabIndex={-1} className="min-w-0 outline-none" onFocus={focusFirstControl} onBlur={leaveEditor}>
      <CustomEditor
        render={placement.editor}
        context={{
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
        }}
      />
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
        {showsText ? (
          <button
            ref={setQuietRef}
            type="button"
            id={id}
            // The name holds the value the button shows (WCAG 2.5.3, label in name).
            aria-labelledby={`${editId} ${valueId}`}
            aria-invalid={binding.invalid || undefined}
            disabled={binding.disabled}
            className={cn(
              'flex min-h-field w-full min-w-0 cursor-text rounded-md px-2 -mx-2 text-left outline-none',
              multiline ? 'items-start py-2' : 'items-center',
              'hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring',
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
                <QuietValue field={field} value={value} record={form.record} placement={placement} />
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
      {!showsText && <div className="flex min-h-field shrink-0 items-center empty:hidden">{suffix}</div>}
      {(statusElement !== null || actions !== null) && (
        <div className="flex min-h-field shrink-0 items-center gap-1">
          {statusElement}
          {actions}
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
}

function ReadValue({field, value, record, placement}: ValueProps) {
  if (placement.display) return <>{placement.display({field, value, record})}</>
  if (field.type === 'richText') {
    return (
      <Suspense fallback={<Skeleton className="h-16 w-full rounded-md" />}>
        <RichTextField value={typeof value === 'string' ? value : ''} onChange={() => {}} readOnly />
      </Suspense>
    )
  }
  return <FieldValue field={field} value={value} className={multilineRowsOf(field) > 0 ? LINE_BREAKS : undefined} />
}

function QuietValue({field, value, record, placement}: ValueProps) {
  if (placement.display) return <>{placement.display({field, value, record})}</>
  if (isMissingFieldValue(value) && placement.placeholder !== undefined) {
    return <span className="text-muted-foreground">{placement.placeholder}</span>
  }
  return <FieldValue field={field} value={value} />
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

function SaveStatus({status, labels}: {status: FieldSaveStatus; labels: RecordFieldLabels}) {
  const text = status === 'saving' ? labels.saving : status === 'saved' ? labels.saved : ''
  return (
    <span role="status" data-slot="field-status" data-status={status} title={text || undefined} className="inline-flex size-4 items-center justify-center text-muted-foreground empty:size-0">
      {status === 'saving' && <Loader2 aria-hidden className="size-3.5 animate-spin" />}
      {status === 'saved' && <Check aria-hidden className="size-3.5 text-success-text" />}
      {text !== '' && <span className="sr-only">{text}</span>}
    </span>
  )
}
