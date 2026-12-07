'use client'

// FieldInput — the input of one field, chosen by its type; controlled, without
// label and form. `RecordField` puts it in place, a custom form uses it
// directly. `FieldActions` renders the actions at a field's edge (R-19).
//
// `onCommit` says the user is done, at the moment that fits the input: a text
// or number on Enter and when the focus leaves the field, a picker on choosing,
// a multi select and tags when the focus leaves the field with its list, a
// yes/no check box on toggling, files after each upload and removal, formatted text when
// the focus leaves the editor. A text of several lines commits on Cmd+Enter
// or Ctrl+Enter and on leaving, Enter breaks the line. A slider commits when
// the pointer lets go of the thumb, a rating on a click; both commit on Enter
// and on leaving after the arrow keys. In the form `chip` every field is a chip
// of the family of a record's head row (`internal/field-chip`): a select opens
// a menu with a check at the chosen option, a date, month or range its picker,
// a person, reference or searchable select its combobox, a yes/no field toggles, the
// values of a field with several stand as chips beside the one that adds, and
// every other field, an app's `editor` included, opens a popover with its
// input; closing it commits, Escape restores the value it opened with. The chip
// form also places the field's actions: `clear` as the picker's own clear
// control or in the menu of a select, the others in the footer of the chip's
// popover, or beside the chip where it has no footer (a select's menu, a
// yes/no field). The field form has no actions of its own: they stand beside the
// input, placed by the caller with `FieldActions`, as `RecordField` does. A month
// and a date range, whose inputs clear themselves, drop that control inside their
// border once `clear` is among the actions. A rating reads as its dots in the chip.
//
// A select with more than seven options, or with `loadOptionsFor`, is a
// searchable combobox; `input: 'segmented'` shows its options as segments and `input: 'scale'` those of a
// priority as a track of cells, each with the dot of its level.
// An option's `icon` leads in the list, the input and the chip, its
// `description` stands under it in the list. `trailing` stands inside a free
// input at its end, beside every other input.

import {lazy, Suspense, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode} from 'react'
import {Avatar} from '../atoms/Avatar'
import {BadgeDot} from '../particles/BadgeDot'
import {Checkbox} from '../atoms/Checkbox'
import {Tag, TagAddButton} from '../atoms/Tag'
import {useInTagsArea} from '../internal/tags-area'
import {TagPicker} from './TagPicker'
import {Combobox, type ComboboxItem} from '../atoms/Combobox'
import {CurrencyField} from '../atoms/CurrencyField'
import {DatePicker} from '../atoms/DatePicker'
import {DateRangePicker} from '../atoms/DateRangePicker'
import {DateTimePicker} from './DateTimePicker'
import {DurationField} from '../atoms/DurationField'
import {FileField} from './FileField'
import {IconButton} from '../atoms/IconButton'
import {CHIP_ADD} from '../internal/chip-form'
import {ChipButton, ChipText} from '../internal/field-chip'
import {contextMarkOf, priorityPressureOf, roleLeadingOf} from '../internal/role-value'
import type {ContextTileSize} from '../particles/ContextTile'
import {DueLabel, useDueText} from '../atoms/DueLabel'
import {ContextTile} from '../particles/ContextTile'
import {CONTEXT_TINT_FILL, DUE_PRESSURE, PRESSURE_SOFT, PRESSURE_TEXT, dueStatusOf} from '../lib/visual-language'
import {MonthPicker} from '../atoms/MonthPicker'
import {MultiSelect} from './MultiSelect'
import {NumberField} from '../atoms/NumberField'
import {PercentField} from '../atoms/PercentField'
import {SegmentedControl} from '../atoms/SegmentedControl'
import {Select} from '../atoms/Select'
import {TagInput} from './TagInput'
import {TextField} from '../atoms/TextField'
import {TimeField} from '../atoms/TimeField'
import {WeightDots, type WeightDotsLabels} from '../atoms/WeightDots'
import {useCreatedOptions, useFieldOptionLoads, useLoadedOptions, useRecordFormContext} from '../hooks/form-context'
import {useLabels, useUiLocale, useUiTimeZone} from '../i18n/context'
import {editorKindOf} from '../internal/data-table/cell-edit'
import {contextKeyOf, namesUnknownOption, withCreatedOptions, type FieldOptionLoads} from '../internal/field-option-loads'
import {FieldStepInput, isStepInput} from '../internal/field-step-input'
import {useFocusLeave} from '../internal/focus-leave'
import {fillLabel} from '../internal/collection/labels'
import {focusWhenShown} from '../internal/focus-when-shown'
import {multiSelectInputOf} from '../internal/multi-select-input'
import type {Action} from '../lib/actions'
import {cn} from '../lib/cn'
import {formatFieldText, isMissingFieldValue, parseHexColor} from '../lib/field-format'
import {
  type FieldDateRange,
  type FieldDefinition,
  type FieldFile,
  type FieldOption,
  type FieldReference,
  type FieldType,
  fieldPlaceholderOf,
  fieldRoleOf,
  getFieldReference,
  isSecretField,
  multilineMaxRowsOf,
  multilineRowsOf,
  numericBoundsOf,
  numericInputOf,
} from '../lib/fields'
import {
  emptyFieldValue,
  fieldActionPresetValue,
  fieldOptionsFor,
  isFieldActionPresetAvailable,
  isFieldLocked,
  MAX_FIELD_EDGE_ACTIONS,
  type FieldAction,
  type FieldActionContext,
  type FieldActionEntry,
  type FieldActionPreset,
  type FieldEdgeActions,
} from '../lib/form'
import type {FieldActionsLabels, FieldActionsProps, FieldInputLabels, FieldInputProps} from '../lib/record-components'
import {CONTROL_SIZE, type ControlSize, type IconComponent, type Tone} from '../lib/variants'
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import {Popover, PopoverContent, PopoverTrigger} from '../ui/popover'
import {Skeleton} from '../ui/skeleton'
import {AddIcon, CalendarDays, Check, Clock, CloseIcon, Eye, EyeOff, MoreHorizontal, RotateCcw, Sun, Sunrise, UserCheck} from '../particles/icons'
import {ActionMenuItems} from '../atoms/ActionMenu'
import {useCurrentPerson} from '../hooks/current-person-context'
import {useFormFieldId, useFormFieldLabelId} from '../hooks/form-field-context'

export type {FieldActionsLabels, FieldActionsProps, FieldInputLabels, FieldInputProps} from '../lib/record-components'

const RichTextField = lazy(() => import('../organisms/RichTextField').then(module => ({default: module.RichTextField})))

// --- When an input commits -----------------------------------------------------

/**
 * - `enter`: free text; Enter and leaving the field commit.
 * - `choice`: choosing commits (a picker, a check box, a finished range, an upload).
 * - `leave`: several changes in a row; leaving the field commits.
 * - `self`: the input commits on its own (formatted text).
 *
 * A slider and a rating are `leave`: the arrow keys change the value step by step. The pointer's choice and Enter
 * commit them besides.
 */
type CommitMoment = 'enter' | 'choice' | 'leave' | 'self'

/** Whether a key finishes the input: Enter, in a text area Cmd+Enter or Ctrl+Enter. */
function isFinishKey(event: KeyboardEvent<HTMLElement>): boolean {
  if (event.key !== 'Enter' || event.defaultPrevented) return false
  return event.target instanceof HTMLTextAreaElement ? event.metaKey || event.ctrlKey : true
}

function commitMomentOf<Row>(field: FieldDefinition<Row>): CommitMoment {
  if (isStepInput(field)) return 'leave'
  if (field.type === 'color') return 'enter'
  switch (editorKindOf(field)) {
    case 'input':
      return 'enter'
    case 'picker':
    case 'toggle':
      return 'choice'
    case 'multi':
      return 'leave'
    default:
      return field.type === 'richText' ? 'self' : 'choice'
  }
}

export {multiSelectInputOf}

/** `options`, then each of `extra` they do not hold. */
function withMissing(options: readonly FieldOption[], extra: readonly FieldOption[]): FieldOption[] {
  const known = new Set(options.map(option => option.value))
  return [...options, ...extra.filter(option => !known.has(option.value))]
}

function isCompleteRange(range: FieldDateRange): boolean {
  return (range.from === null) === (range.to === null)
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && !Number.isNaN(value) ? value : null
}

function asStrings(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : []
}

function asRange(value: unknown): FieldDateRange {
  if (typeof value !== 'object' || value === null) return {from: null, to: null}
  const range = value as Partial<FieldDateRange>
  return {from: range.from ?? null, to: range.to ?? null}
}

function asFiles(value: unknown): (FieldFile | File)[] {
  return Array.isArray(value) ? (value as (FieldFile | File)[]) : []
}

/** Height of a free input at `size`; without it the input has the height of a field. */
function inputHeight(size: ControlSize | undefined): string | undefined {
  return size === undefined ? undefined : CONTROL_SIZE[size].height
}

const TONE_DOT: Record<Tone, string> = {
  neutral: 'text-muted-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  ai: 'text-ai-text',
  destructive: 'text-destructive-text',
}

/**
 * What leads an option: the mark of its field's role (the dot of a priority, the tile of a context at `size`), else
 * its icon, else a dot in its tint, else a dot in its tone.
 */
function optionLeading<Row>(option: FieldOption, field?: FieldDefinition<Row>, size: ContextTileSize = 16): ReactNode {
  const role = field === undefined ? undefined : roleLeadingOf(field, option, size)
  if (role !== undefined) return role
  if (option.icon !== undefined) return <option.icon aria-hidden data-slot="option-icon" className={cn('size-3.5 shrink-0', option.tone === undefined ? 'text-muted-foreground' : TONE_DOT[option.tone])} />
  if (option.tint !== undefined) return <BadgeDot className={CONTEXT_TINT_FILL[option.tint]} />
  return option.tone === undefined ? undefined : <BadgeDot className={TONE_DOT[option.tone]} />
}

/** The text colour of a chosen option of a priority: that of its pressure; `undefined` for any other. */
function optionTextClass<Row>(field: FieldDefinition<Row>, option: FieldOption | undefined): string | undefined {
  const pressure = priorityPressureOf(field, option)
  return pressure === undefined ? undefined : PRESSURE_TEXT[pressure]
}

/** The options of a select as `Select` takes them: with their mark and their description. */
function selectOptionsOf<Row>(options: readonly FieldOption[], field: FieldDefinition<Row>) {
  return options.map(option => ({
    value: option.value,
    label: option.label,
    leading: optionLeading(option, field, 22),
    description: option.description,
  }))
}

/** An option as a list item of `Combobox` and `MultiSelect`: its description as the second line. */
interface OptionItem extends ComboboxItem {
  option: FieldOption
}

function optionItemOf(option: FieldOption): OptionItem {
  return {id: option.value, label: option.label, sub: option.description, group: option.group, option}
}

function OptionContent<Row>({option, field, sub = true}: {option: FieldOption; field?: FieldDefinition<Row>; sub?: boolean}) {
  const leading = optionLeading(option, field, sub ? 22 : 16)
  return (
    <span className="flex min-w-0 items-center gap-2">
      {leading}
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{option.label}</span>
        {sub && option.description !== undefined && <span className="caption truncate text-muted-foreground">{option.description}</span>}
      </span>
    </span>
  )
}

/** Whether a select is entered in a searchable combobox: its options load, or there are more than `MANY_OPTIONS`. */
function searchesOptions<Row>(field: FieldDefinition<Row>, options: readonly FieldOption[]): boolean {
  return field.type === 'select' && (field.loadOptionsFor !== undefined || options.length > MANY_OPTIONS) && field.input !== 'segmented' && field.input !== 'scale'
}

/**
 * The loader of a field with `loadOptionsFor`, in the shape `Combobox` and `MultiSelect` load with: it loads the
 * options once per context of the fields it depends on, through the loads of the form (else of the input), and
 * filters them by the query. While the field holds a value that none of its known options names, it loads at once,
 * so the value reads by its label before the input opens. `undefined` for a field without `loadOptionsFor`.
 */
function useOptionLoader<Row>(field: FieldDefinition<Row>, name: string, value: unknown, context: Record<string, unknown>, loads: FieldOptionLoads) {
  const load = field.type === 'select' || field.type === 'multiSelect' ? field.loadOptionsFor : undefined
  const key = contextKeyOf(context)
  const latestContext = useRef(context)
  useLayoutEffect(() => {
    latestContext.current = context
  })
  const unknown = load !== undefined && !isFieldLocked(field, context) && namesUnknownOption(field.type === 'select' || field.type === 'multiSelect' ? field.options : [], value)
  useEffect(() => {
    if (!unknown || load === undefined) return
    loads.preload(name, key, signal => load(latestContext.current, {signal}))
  }, [unknown, load, loads, name, key])
  // Stable while the context reads the same, or the list would load again on every render.
  return useMemo(() => {
    if (load === undefined) return undefined
    return async (query: string): Promise<OptionItem[]> => {
      const options = await loads.load(name, key, signal => load(latestContext.current, {signal}))
      const needle = query.trim().toLowerCase()
      const shown = needle === '' ? options : options.filter(option => `${option.label} ${option.description ?? ''}`.toLowerCase().includes(needle))
      return shown.map(optionItemOf)
    }
  }, [load, loads, name, key])
}

/** `now` of the field's actions: `today` on a date or month, the current moment on a time and a date with time. */
export function fieldActionNow<Row>(field: FieldDefinition<Row>, today: Date | undefined): (() => Date) | undefined {
  return today === undefined || field.type === 'time' || field.type === 'datetime' ? undefined : () => today
}

const defaultInputLabels: FieldInputLabels = {
  choose: 'Choose…',
  showSecret: 'Show',
  hideSecret: 'Hide',
  pickColor: 'Choose colour',
  colorDefault: 'Use default',
  removeValue: 'Remove {value}',
  addValue: 'Add',
  clear: 'Clear',
  today: 'Today',
  thisMonth: 'This month',
  now: 'Now',
  tomorrow: 'Tomorrow',
  me: 'Me',
  moreActions: 'More actions',
}

// --- FieldInput ----------------------------------------------------------------

// The control a field's `focus()` reaches: an input first, so tags and files skip their chips' and rows' buttons.
const CONTROLS = [
  'input:not([type="file"]):not([type="hidden"]), textarea, [contenteditable="true"], [role="slider"], [role="radio"][tabindex="0"]',
  '[role="combobox"], [role="checkbox"], [data-slot="field-chip"]',
  'button:not([disabled]), a[href], [tabindex="0"]',
]

// A control that comes before the order above for one type: a datetime field starts at its day, not at the time input.
const FIRST_CONTROL: Partial<Record<FieldType, string>> = {
  datetime: '[data-slot="date-time-day"]:not([disabled])',
}

// The only control of a type: formatted text takes the focus in its editor, never in the toolbar that renders first.
const ONLY_CONTROL: Partial<Record<FieldType, string>> = {
  richText: '[contenteditable="true"]',
}

function controlOf(root: HTMLElement, type: FieldType): HTMLElement | null {
  const only = ONLY_CONTROL[type]
  if (only !== undefined) return root.querySelector<HTMLElement>(only)
  const first = FIRST_CONTROL[type]
  for (const selector of first === undefined ? CONTROLS : [first, ...CONTROLS]) {
    const control = root.querySelector<HTMLElement>(selector)
    if (control) return control
  }
  return null
}

/** How long a control that mounts later may still take the focus the field was given. */
const LATE_CONTROL_MS = 5000

function focusControl(root: HTMLElement, type: FieldType) {
  const control = controlOf(root, type)
  if (control !== null) {
    focusWhenShown(control)
    return
  }
  if (typeof MutationObserver === 'undefined') return
  // A control that mounts later, e.g. the editor of formatted text that loads on demand, takes the focus once it is
  // there, as long as the focus still rests on the field.
  const observer = new MutationObserver(() => {
    if (root.ownerDocument.activeElement !== root) {
      observer.disconnect()
      return
    }
    const late = controlOf(root, type)
    if (late === null) return
    observer.disconnect()
    focusWhenShown(late)
  })
  observer.observe(root, {childList: true, subtree: true, attributes: true, attributeFilter: ['contenteditable']})
  setTimeout(() => observer.disconnect(), LATE_CONTROL_MS)
}

export function FieldInput<Row>({
  field: givenField,
  value,
  onChange,
  onCommit,
  onBlur,
  context,
  appearance = 'field',
  size,
  disabled = false,
  invalid = false,
  placeholder,
  durationDisplay,
  id,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  className,
  ref,
  name,
  today,
  actions = [],
  menuActions = [],
  values,
  record,
  trailing,
  chipDisplay,
  editor,
  labels,
}: FieldInputProps<Row>) {
  const contextId = useFormFieldId()
  const l = useLabels('recordField', defaultInputLabels, labels)
  const form = useRecordFormContext()
  const fieldName = name ?? givenField.id
  const created = useCreatedOptions(form, fieldName)
  const loads = useFieldOptionLoads(form)
  const loaded = useLoadedOptions(loads, fieldName)
  const known = useMemo(() => withMissing(created.options, loaded), [created.options, loaded])
  const field = withCreatedOptions(givenField, known)
  const moment = commitMomentOf(field)
  // An Enter committed and nothing changed since: leaving the field does not commit again.
  const enterCommitted = useRef(false)

  const change = (next: unknown) => {
    enterCommitted.current = false
    onChange(next)
  }
  const commit = () => {
    onCommit?.()
  }
  // A pointer's choice on a slider or a rating is final: leaving the field afterwards does not commit again.
  const commitChoice = () => {
    enterCommitted.current = true
    commit()
  }

  const leave = useFocusLeave(() => {
    if (appearance === 'field' && (moment === 'enter' || moment === 'leave') && !enterCommitted.current) commit()
    enterCommitted.current = false
    onBlur?.()
  })

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (appearance !== 'field' || !isFinishKey(event)) return
    if (isStepInput(field)) {
      event.preventDefault()
      enterCommitted.current = true
      commit()
      return
    }
    const target = event.target
    if (moment !== 'enter' || !(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return
    if (target instanceof HTMLTextAreaElement) event.preventDefault()
    // The input parses its text on this key; text it cannot read stays without a commit.
    queueMicrotask(() => {
      if (!invalid && target.getAttribute('aria-invalid') === 'true') return
      enterCommitted.current = true
      commit()
    })
  }

  const create = givenField.type === 'multiSelect' ? givenField.create : undefined
  const onCreate =
    create === undefined
      ? undefined
      : async (label: string, group?: string) => {
          const option = await create(label, group)
          if (option !== null && option !== undefined) created.remember(option)
          return option
        }

  const common: ControlProps<Row> = {
    field,
    value,
    change,
    commit,
    commitChoice,
    context: context ?? {},
    size,
    disabled,
    invalid,
    placeholder: placeholder ?? fieldPlaceholderOf(givenField, record as Row | undefined),
    durationDisplay,
    id: id ?? contextId,
    ariaLabel,
    ariaDescribedBy,
    today,
    labels: l,
    onCreate,
    created: known,
    loads,
    record,
    chipDisplay,
    editor,
    edge: {name: fieldName, actions, menuActions, values},
  }
  const control = appearance === 'chip' ? <ChipControl {...common} /> : <FieldControl {...common} />

  return (
    <div
      data-slot="field-input"
      data-type={field.type}
      data-appearance={appearance}
      ref={ref}
      // Focusable by script only: `focus()` on the field hands the focus to its input.
      tabIndex={-1}
      className={cn('min-w-0 outline-none', appearance === 'chip' ? 'inline-flex max-w-full' : 'w-full', className)}
      onFocus={event => {
        leave.onFocus(event)
        if (event.target === event.currentTarget) focusControl(event.currentTarget, field.type)
      }}
      onBlur={leave.onBlur}
      onKeyDown={handleKeyDown}
    >
      {trailing === undefined || trailing === null || appearance === 'chip' ? control : <WithTrailing field={field} trailing={trailing}>{control}</WithTrailing>}
    </div>
  )
}

interface ControlProps<Row> {
  field: FieldDefinition<Row>
  value: unknown
  change: (value: unknown) => void
  commit: () => void
  /** Commits the pointer's choice of a slider or a rating. */
  commitChoice: () => void
  context: Record<string, unknown>
  size: ControlSize | undefined
  disabled: boolean
  invalid: boolean
  placeholder: string | undefined
  durationDisplay: FieldInputProps<Row>['durationDisplay']
  id: string | undefined
  ariaLabel: string | undefined
  ariaDescribedBy: string | undefined
  today: Date | undefined
  labels: FieldInputLabels
  onCreate: ((label: string, group?: string) => Promise<FieldOption | null>) | undefined
  /** Options the field created through `create` or loaded through `loadOptionsFor`. */
  created: readonly FieldOption[]
  /** Where the options of `loadOptionsFor` load. */
  loads: FieldOptionLoads
  record: unknown
  chipDisplay: ReactNode | undefined
  /** The chip form: an app's input in the chip's popover. */
  editor: FieldInputProps<Row>['editor']
  /** The field's actions: `clear` for an input with a clear control of its own, all of them in the chip form. */
  edge: {name: string; actions: FieldEdgeActions; menuActions: readonly FieldActionEntry[]; values: Readonly<Record<string, unknown>> | undefined}
}

function FieldControl<Row>(props: ControlProps<Row>) {
  const {field, value, change, commit, context, size, disabled, invalid, placeholder, durationDisplay, id, ariaLabel, ariaDescribedBy, today, labels: l, onCreate} = props
  const labelId = useFormFieldLabelId()
  const loadOptions = useOptionLoader(field, props.edge.name, value, context, props.loads)
  const a11y = {id, 'aria-label': ariaLabel, 'aria-describedby': ariaDescribedBy}
  const choose = (next: unknown) => {
    change(next)
    commit()
  }
  // A month and a date range clear themselves inside their border, unless the caller places `clear` beside them.
  const clearBeside = [...props.edge.actions, ...props.edge.menuActions].includes('clear')
  // A due date, today or late, colours the whole field and says how far it is from today.
  const dueText = useDueText(fieldRoleOf(field) === 'due' && (field.type === 'date' || field.type === 'datetime') ? asString(value) : null, {
    today,
    timeZone: field.type === 'datetime' ? field.timeZone : undefined,
  })

  if (isStepInput(field)) {
    return (
      <FieldStepInput
        field={field}
        value={value}
        onChange={change}
        onChoose={props.commitChoice}
        disabled={disabled}
        invalid={invalid}
        id={id}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel === undefined ? labelId : undefined}
        aria-describedby={ariaDescribedBy}
      />
    )
  }

  switch (field.type) {
    case 'text': {
      const rows = multilineRowsOf(field)
      if (isSecretField(field)) return <SecretInput {...props} />
      return rows > 0 ? (
        <TextField
          {...a11y}
          as="textarea"
          rows={rows}
          maxRows={multilineMaxRowsOf(field) ?? undefined}
          value={typeof value === 'string' ? value : ''}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          onChange={event => change(event.target.value)}
        />
      ) : (
        <TextField
          {...a11y}
          className={inputHeight(size)}
          value={typeof value === 'string' ? value : ''}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          onChange={event => change(event.target.value)}
        />
      )
    }
    case 'number':
      return (
        <NumberField
          {...a11y}
          className={inputHeight(size)}
          value={asNumber(value)}
          decimals={field.decimals}
          unit={field.unit}
          min={field.min}
          max={field.max}
          step={field.step}
          placeholder={placeholder}
          disabled={disabled}
          invalid={invalid}
          onChange={change}
        />
      )
    case 'currency':
      return <CurrencyField {...a11y} className={inputHeight(size)} value={asNumber(value)} currency={field.currency} decimals={field.decimals} placeholder={placeholder} disabled={disabled} invalid={invalid} onChange={change} />
    case 'percent':
      return (
        <PercentField
          {...a11y}
          className={inputHeight(size)}
          value={asNumber(value)}
          basis={field.basis}
          decimals={field.decimals}
          min={percentBound(field.min, field.basis)}
          max={percentBound(field.max, field.basis)}
          placeholder={placeholder}
          disabled={disabled}
          invalid={invalid}
          onChange={change}
        />
      )
    case 'duration':
      return <DurationField {...a11y} className={inputHeight(size)} value={asNumber(value)} display={durationDisplay ?? field.display} placeholder={placeholder} disabled={disabled} invalid={invalid} onChange={change} />
    case 'time':
      return <TimeField {...a11y} className={inputHeight(size)} value={asString(value)} placeholder={placeholder} disabled={disabled} invalid={invalid} onChange={change} />
    case 'date':
      return (
        <DatePicker
          {...a11y}
          size={size}
          value={asString(value)}
          referenceDate={today}
          due={dueText !== null}
          note={dueText ?? undefined}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          labels={{clear: l.clear}}
          onChange={choose}
        />
      )
    case 'month':
      return <MonthPicker {...a11y} size={size} value={asString(value)} referenceDate={today} placeholder={placeholder} disabled={disabled} aria-invalid={invalid || undefined} labels={{clear: l.clear}} clearable={!clearBeside} onChange={choose} />
    case 'datetime':
      return (
        <DateTimePicker
          {...a11y}
          size={size}
          value={asString(value)}
          timeZone={field.timeZone}
          referenceDate={today}
          due={dueText !== null}
          note={dueText ?? undefined}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          labels={{clear: l.clear}}
          onChange={choose}
        />
      )
    case 'dateRange':
      return (
        <DateRangePicker
          {...a11y}
          size={size}
          value={asRange(value)}
          referenceDate={today}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          clearable={!clearBeside}
          labels={{clear: l.clear}}
          onChange={range => {
            change(range)
            if (isCompleteRange(range)) commit()
          }}
        />
      )
    case 'select': {
      const options = fieldOptionsFor(field, context)
      if (field.input === 'segmented' || field.input === 'scale') {
        const scale = field.input === 'scale'
        return (
          <SegmentedControl
            id={id}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabel === undefined ? labelId : undefined}
            aria-describedby={ariaDescribedBy}
            aria-invalid={invalid || undefined}
            size={size ?? 'lg'}
            look="field"
            value={asString(value)}
            options={options.map(option => ({
              value: option.value,
              label: option.label,
              icon: scale ? undefined : option.icon,
              pressure: scale ? priorityPressureOf(field, option) : undefined,
            }))}
            disabled={disabled}
            onChange={choose}
          />
        )
      }
      if (searchesOptions(field, options)) {
        return <OptionCombobox {...props} options={options} loadOptions={loadOptions} className={inputHeight(size)} onChoose={choose} />
      }
      return (
        <Select
          {...a11y}
          size={size}
          value={asString(value)}
          options={selectOptionsOf(options, field)}
          placeholder={placeholder ?? l.choose}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          onChange={next => choose(next === '' ? emptyFieldValue(field) : next)}
        />
      )
    }
    case 'multiSelect':
      return multiSelectInputOf(field) === 'tags' ? (
        <TagInput
          {...a11y}
          className={size === undefined ? undefined : 'min-h-7.5'}
          value={asStrings(value)}
          options={withMissing(fieldOptionsFor(field, context), props.created)}
          onCreate={onCreate}
          placeholder={placeholder}
          disabled={disabled}
          invalid={invalid}
          onChange={change}
        />
      ) : (
        <MultiSelect
          {...a11y}
          className={inputHeight(size)}
          items={withMissing(fieldOptionsFor(field, context), props.created).map(optionItemOf)}
          loadItems={loadOptions}
          renderItem={item => <OptionContent option={item.option} />}
          value={asStrings(value)}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          onChange={change}
        />
      )
    case 'reference':
    case 'person':
      return <ReferenceInput {...props} className={inputHeight(size)} onChoose={choose} />
    case 'boolean':
      return (
        <Checkbox {...a11y} checked={value === true} label={placeholder} disabled={disabled} invalid={invalid} onChange={choose} />
      )
    case 'richText':
      return (
        <Suspense fallback={<Skeleton className="h-36 w-full rounded-md" />}>
          <RichTextField
            {...a11y}
            value={typeof value === 'string' ? value : ''}
            placeholder={placeholder}
            disabled={disabled}
            invalid={invalid}
            onChange={change}
            onCommit={commit}
          />
        </Suspense>
      )
    case 'files':
      return (
        <FileField
          {...a11y}
          value={asFiles(value)}
          onChange={choose}
          deferred={field.deferred}
          preview={field.preview}
          removable={field.removable}
          avatarName={typeof field.avatarName === 'function' ? field.avatarName(props.record as Row | undefined) : field.avatarName}
          upload={field.upload}
          accept={field.accept}
          multiple={field.multiple}
          maxSize={field.maxSize}
          disabled={disabled}
          invalid={invalid}
        />
      )
    case 'color':
      return <ColorInput {...props} />
  }
}

/** A bound of a percent field, given in percent as shown, in the unit of its value. */
function percentBound(bound: number | undefined, basis: 'fraction' | 'percent' | undefined): number | undefined {
  return bound === undefined || basis === 'percent' ? bound : bound / 100
}

// --- Searchable and loaded options --------------------------------------------------

/** A select as a searchable combobox: its options filter as the user types, or load through `loadOptionsFor`. */
function OptionCombobox<Row>({
  field,
  value,
  options,
  loadOptions,
  disabled,
  invalid,
  placeholder,
  id,
  ariaLabel,
  ariaDescribedBy,
  className,
  labels: l,
  created,
  onChoose,
  onClear,
  clearLabel,
  footer,
  chip = false,
}: ControlProps<Row> & {
  options: readonly FieldOption[]
  loadOptions: ((query: string) => Promise<OptionItem[]>) | undefined
  /** The chip of a record's head row instead of a field. */
  chip?: boolean
  className?: string
  onChoose: (value: string) => void
  onClear?: () => void
  clearLabel?: string
  footer?: (close: () => void) => ReactNode
}) {
  const known = field.type === 'select' ? withMissing(field.options, created) : created
  const selectedValue = asString(value)
  const selected = selectedValue === null ? undefined : (known.find(option => option.value === selectedValue) ?? {value: selectedValue, label: selectedValue})
  return (
    <Combobox<OptionItem>
      id={id}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      aria-invalid={invalid || undefined}
      size={chip ? 'sm' : undefined}
      className={className}
      items={options.map(optionItemOf)}
      groups={field.type === 'select' ? field.groups : undefined}
      value={selectedValue}
      selectedItem={selected === undefined ? null : optionItemOf(selected)}
      searchable
      loadItems={loadOptions}
      // The list holds every option at once: an answer of exactly the page size means nothing for it.
      pageSize={Number.MAX_SAFE_INTEGER}
      placeholder={placeholder ?? l.choose}
      disabled={disabled}
      renderSelected={item => <OptionContent option={item.option} field={field} sub={false} />}
      renderItem={item => <OptionContent option={item.option} field={field} />}
      onClear={onClear}
      labels={clearLabel === undefined ? undefined : {clear: clearLabel}}
      footer={footer}
      onChange={next => onChoose(next)}
    />
  )
}

// --- Secrets ------------------------------------------------------------------------

/** A masked text with a button that shows it; the browser offers no stored password for it. */
function SecretInput<Row>({value, change, size, disabled, invalid, placeholder, id, ariaLabel, ariaDescribedBy, labels: l}: ControlProps<Row>) {
  const [shown, setShown] = useState(false)
  return (
    <div data-slot="secret-input" className="relative w-full">
      <TextField
        id={id}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        type={shown ? 'text' : 'password'}
        autoComplete="new-password"
        spellCheck={false}
        className={cn(inputHeight(size), 'pr-10')}
        value={typeof value === 'string' ? value : ''}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        onChange={event => change(event.target.value)}
      />
      <span className="absolute inset-y-0 right-1 flex items-center">
        <IconButton
          size="sm"
          aria-label={shown ? l.hideSecret : l.showSecret}
          aria-pressed={shown}
          title={shown ? l.hideSecret : l.showSecret}
          disabled={disabled}
          onClick={() => setShown(current => !current)}
        >
          {shown ? <EyeOff /> : <Eye />}
        </IconButton>
      </span>
    </div>
  )
}

// --- Colours ------------------------------------------------------------------------

/** The colour that applies while a `color` field is empty: its `fallback`, for the record where it is a function. */
export function colorFallbackOf<Row>(field: FieldDefinition<Row>, record: Row | undefined): string | undefined {
  if (field.type !== 'color' || field.fallback === undefined) return undefined
  const fallback = typeof field.fallback === 'function' ? field.fallback(record) : field.fallback
  return fallback === undefined ? undefined : (parseHexColor(fallback) ?? undefined)
}

/**
 * A colour: a swatch that opens the system's colour picker and the hex code as text. Text that is no colour stays
 * in the input, marked invalid, and does not change the value. While the field is empty its fallback shows; a
 * button returns a set colour to it.
 */
function ColorInput<Row>({field, value, change, commit, size, disabled, invalid, placeholder, id, ariaLabel, ariaDescribedBy, labels: l, record}: ControlProps<Row>) {
  const color = typeof value === 'string' ? parseHexColor(value) : null
  const fallback = colorFallbackOf(field, record as Row | undefined)
  const [text, setText] = useState(color === null ? '' : color.toUpperCase())
  const [shownFor, setShownFor] = useState(color)
  if (shownFor !== color) {
    // The value changed from outside, e.g. the picker or an action: the text follows.
    setShownFor(color)
    setText(color === null ? '' : color.toUpperCase())
  }
  const typedInvalid = text.trim() !== '' && parseHexColor(text) === null
  const swatch = color ?? fallback
  return (
    <div data-slot="color-input" className="flex w-full min-w-0 items-center gap-2">
      <label
        data-slot="color-swatch"
        title={l.pickColor}
        className={cn(
          'relative inline-flex size-7.5 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border focus-within:ring-2 focus-within:ring-ring',
          disabled && 'cursor-not-allowed opacity-50',
        )}
        style={{backgroundColor: swatch ?? 'transparent'}}
      >
        <input
          type="color"
          aria-label={l.pickColor}
          className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          value={swatch ?? '#000000'}
          disabled={disabled}
          onChange={event => {
            const next = parseHexColor(event.target.value)
            if (next !== null) change(next)
          }}
          onBlur={commit}
        />
      </label>
      <TextField
        id={id}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-invalid={invalid || typedInvalid || undefined}
        className={cn(inputHeight(size), 'min-w-0 flex-1 font-mono uppercase')}
        spellCheck={false}
        autoComplete="off"
        value={text}
        placeholder={placeholder ?? fallback?.toUpperCase() ?? '#RRGGBB'}
        disabled={disabled}
        onChange={event => {
          const next = event.target.value
          setText(next)
          if (next.trim() === '') change(emptyFieldValue(field))
          else {
            const parsed = parseHexColor(next)
            if (parsed !== null) {
              setShownFor(parsed)
              change(parsed)
            }
          }
        }}
        onBlur={() => {
          if (typedInvalid) setText(color === null ? '' : color.toUpperCase())
        }}
      />
      {fallback !== undefined && color !== null && (
        <IconButton size="md" aria-label={l.colorDefault} title={l.colorDefault} disabled={disabled} onClick={() => {
          change(emptyFieldValue(field))
          commit()
        }}>
          <RotateCcw />
        </IconButton>
      )}
    </div>
  )
}

// --- An element inside the input -----------------------------------------------------

/** Free inputs whose text box can hold an element at its end. */
const TEXT_BOX_TYPES = new Set<FieldType>(['text', 'number', 'currency', 'percent', 'duration', 'time'])

/**
 * `trailing` at the end of the input: inside the text box of a free input of one line, which keeps room for it;
 * beside every other input.
 */
function WithTrailing<Row>({field, trailing, children}: {field: FieldDefinition<Row>; trailing: ReactNode; children: ReactNode}) {
  const inside = TEXT_BOX_TYPES.has(field.type) && multilineRowsOf(field) === 0 && !isSecretField(field) && !isStepInput(field)
  if (!inside) {
    return (
      <div className="flex w-full min-w-0 items-center gap-2">
        <div className="min-w-0 flex-1">{children}</div>
        <span data-slot="field-trailing" className="inline-flex shrink-0 items-center">
          {trailing}
        </span>
      </div>
    )
  }
  return (
    <div className="relative w-full [&_input]:pr-9">
      {children}
      <span data-slot="field-trailing" className="absolute inset-y-0 right-2.5 inline-flex items-center">
        {trailing}
      </span>
    </div>
  )
}

// --- References and persons ------------------------------------------------------

function toItem(reference: FieldReference): ComboboxItem {
  return {id: reference.id, label: reference.label, sub: reference.description, group: reference.group}
}

const MANY_OPTIONS = 7

function ReferenceInput<Row>({
  field,
  value,
  context,
  disabled,
  invalid,
  placeholder,
  id,
  ariaLabel,
  ariaDescribedBy,
  className,
  onChoose,
  onClear,
  clearLabel,
  footer,
  chip = false,
}: ControlProps<Row> & {
  /** The chip of a record's head row instead of a field. */
  chip?: boolean
  className?: string
  onChoose: (value: FieldReference) => void
  onClear?: () => void
  clearLabel?: string
  footer?: (close: () => void) => ReactNode
}) {
  // Records a search returned: they resolve the choice and the avatar of a loaded entry.
  const [loaded, setLoaded] = useState<ReadonlyMap<string, FieldReference>>(() => new Map())
  const selected = getFieldReference(value)
  if (field.type !== 'reference' && field.type !== 'person') return null
  const {loadOptions, options = [], groups, renderOption, renderValue} = field
  const loadItems = loadOptions
    ? async (query: string) => {
        const references = await loadOptions(query, context)
        setLoaded(previous => new Map([...previous, ...references.map(reference => [reference.id, reference] as const)]))
        return references.map(toItem)
      }
    : undefined
  const items = options.length > 0 ? options.map(toItem) : selected ? [toItem(selected)] : []
  const person = field.type === 'person'
  const byId = (itemId: string) =>
    loaded.get(itemId) ?? options.find(reference => reference.id === itemId) ?? (selected?.id === itemId ? selected : undefined)
  const avatar = (reference: FieldReference | undefined, label: ReactNode) =>
    person ? (
      <span className={cn('flex min-w-0 items-center', chip ? 'gap-1.5' : 'gap-2')}>
        <Avatar size="xs" src={reference?.imageUrl} initials={initialsOf(String(reference?.label ?? label))} colorSeed={reference?.id} decorative />
        <span className="truncate">{label}</span>
      </span>
    ) : (
      label
    )
  return (
    <Combobox
      id={id}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      aria-invalid={invalid || undefined}
      size={chip ? 'sm' : undefined}
      className={className}
      items={items}
      value={selected?.id ?? null}
      selectedItem={selected ? toItem(selected) : null}
      searchable={loadOptions !== undefined || options.length > MANY_OPTIONS}
      groups={groups}
      loadItems={loadItems}
      placeholder={placeholder}
      disabled={disabled}
      renderSelected={
        renderValue ? item => renderValue(byId(item.id) ?? {id: item.id, label: String(item.label)}) : person ? item => avatar(byId(item.id), item.label) : undefined
      }
      renderItem={
        renderOption ? item => renderOption(byId(item.id) ?? {id: item.id, label: String(item.label)}) : person ? item => avatar(byId(item.id), item.label) : undefined
      }
      onClear={onClear}
      labels={clearLabel === undefined ? undefined : {clear: clearLabel}}
      footer={footer}
      onChange={(itemId, item) => onChoose(byId(itemId) ?? {id: itemId, label: String(item.label)})}
    />
  )
}

function initialsOf(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean)
  return words.length === 0 ? '?' : words.slice(0, 2).map(word => word[0]?.toUpperCase() ?? '').join('')
}

// --- The form `chip` -------------------------------------------------------------

const DEFAULT_WEIGHT_DOTS_LABELS: WeightDotsLabels = {label: 'Weight', value: '{value} of {max}'}

/** The bounds of a field entered as a rating; `null` for every other field. */
function ratingOf<Row>(field: FieldDefinition<Row>): {max: number} | null {
  if (field.type !== 'number' || numericInputOf(field) !== 'rating') return null
  const bounds = numericBoundsOf(field)
  return bounds === null ? null : {max: bounds.max}
}

/** The chip form's actions split by where they stand: `clear` at the picker, the rest elsewhere. */
function splitChipActions<Row>(props: ControlProps<Row>) {
  const {actions, menuActions} = props.edge
  const entries: readonly FieldActionEntry[] = [...actions, ...menuActions]
  const clear = entries.includes('clear')
  const others = entries.filter(entry => entry !== 'clear')
  return {clear, others}
}

/** The actions of a chip as `FieldActions`: three at the edge, the rest in its menu. */
function ChipActions<Row>({props, entries, onDone}: {props: ControlProps<Row>; entries: readonly FieldActionEntry[]; onDone?: () => void}) {
  const {field, value, change, commit, disabled, today, labels, edge} = props
  if (entries.length === 0) return null
  const edgeEntries = entries.slice(0, MAX_FIELD_EDGE_ACTIONS) as unknown as FieldEdgeActions
  return (
    <FieldActions
      field={field}
      name={edge.name}
      value={value}
      values={edge.values}
      onChange={change}
      onCommit={() => {
        commit()
        onDone?.()
      }}
      actions={edgeEntries}
      menuActions={entries.slice(MAX_FIELD_EDGE_ACTIONS)}
      size="md"
      disabled={disabled}
      now={fieldActionNow(field, today)}
      labels={labels}
    />
  )
}

/** The footer of a chip's popover with the field's actions; nothing without actions. */
function chipFooter<Row>(props: ControlProps<Row>, entries: readonly FieldActionEntry[]): ((close: () => void) => ReactNode) | undefined {
  if (entries.length === 0) return undefined
  const footer = (close: () => void) => (
    <div className="flex justify-end">
      <ChipActions props={props} entries={entries} onDone={close} />
    </div>
  )
  return footer
}

/** The text a chip reads for a value, and the name it carries: the field's label, then that text. */
function useChipText<Row>(field: FieldDefinition<Row>, value: unknown, ariaLabel: string | undefined) {
  const locale = useUiLocale()
  const timeZone = useUiTimeZone()
  const dots = useLabels('weightDots', DEFAULT_WEIGHT_DOTS_LABELS)
  const name = ariaLabel ?? field.label
  const rating = ratingOf(field)
  const empty = isMissingFieldValue(value) || (field.type === 'dateRange' && asRange(value).from === null)
  // A rating reads as its dots in the chip, named as the dots are, e.g. "3 of 5".
  const text = empty ? '' : rating !== null && typeof value === 'number' ? fillLabel(dots.value, {value, max: rating.max}) : formatFieldText(field, value, {locale, timeZone})
  return {name, text, chipName: empty ? name : `${name}: ${text}`}
}

function ChipControl<Row>(props: ControlProps<Row>) {
  const {field, value, change, commit, context, disabled, invalid, placeholder, id, ariaLabel, ariaDescribedBy, today, labels: l} = props
  const {name, text, chipName} = useChipText(field, value, ariaLabel)
  // A picker puts the text it shows into its name itself, after the field's.
  const pickerA11y = {id, 'aria-label': name, 'aria-describedby': ariaDescribedBy, 'aria-invalid': invalid || undefined}
  const {clear, others} = splitChipActions(props)
  const choose = (next: unknown) => {
    change(next)
    commit()
  }
  const footer = chipFooter(props, others)
  const loadOptions = useOptionLoader(field, props.edge.name, value, context, props.loads)
  const display = props.chipDisplay !== undefined && props.chipDisplay !== null
  const texts = {name, text, chipName}
  // A select's menu and a toggle hold no footer: their actions stand beside the chip.
  const beside = (chip: ReactNode) =>
    others.length === 0 ? (
      chip
    ) : (
      <span className="inline-flex max-w-full items-center gap-0.5">
        {chip}
        <ChipActions props={props} entries={others} />
      </span>
    )

  if (props.editor !== undefined) return <ChipPopover {...props} {...texts} />
  if (field.type === 'multiSelect') return <MultiValueChips {...props} {...texts} />
  if (field.type === 'boolean') {
    return beside(
      <ChipButton
        id={id}
        pressed={value === true}
        disabled={disabled}
        aria-describedby={ariaDescribedBy}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        onClick={() => choose(value !== true)}
      >
        {field.label}
      </ChipButton>,
    )
  }
  if (field.type === 'select') {
    const options = fieldOptionsFor(field, context)
    if (!searchesOptions(field, options)) {
      return beside(<OptionMenuChip {...props} {...texts} options={options} clear={clear} onChoose={choose} />)
    }
    if (!display) {
      return (
        <OptionCombobox
          {...props}
          options={options}
          loadOptions={loadOptions}
          chip
          ariaLabel={chipName}
          placeholder={placeholder ?? field.label}
          onChoose={choose}
          onClear={clear ? () => choose(emptyFieldValue(field)) : undefined}
          clearLabel={l.clear}
          footer={footer}
        />
      )
    }
  }
  if (display) return <ChipPopover {...props} {...texts} />

  switch (field.type) {
    case 'date':
      return (
        <DatePicker
          {...pickerA11y}
          size="sm"
          value={asString(value)}
          referenceDate={today}
          allowClear={clear}
          placeholder={placeholder ?? field.label}
          disabled={disabled}
          footer={footer}
          labels={{clear: l.clear}}
          onChange={choose}
        />
      )
    case 'month':
      return (
        <MonthPicker
          {...pickerA11y}
          size="sm"
          value={asString(value)}
          referenceDate={today}
          placeholder={placeholder ?? field.label}
          disabled={disabled}
          footer={footer}
          labels={{clear: l.clear}}
          onChange={choose}
        />
      )
    case 'dateRange':
      return (
        <DateRangePicker
          {...pickerA11y}
          size="sm"
          value={asRange(value)}
          referenceDate={today}
          placeholder={placeholder ?? field.label}
          disabled={disabled}
          footer={footer}
          labels={{clear: l.clear}}
          onChange={range => {
            change(range)
            if (isCompleteRange(range)) commit()
          }}
        />
      )
    case 'reference':
    case 'person':
      return (
        <ReferenceInput
          {...props}
          chip
          ariaLabel={chipName}
          placeholder={placeholder ?? field.label}
          onChoose={choose}
          onClear={clear ? () => choose(emptyFieldValue(field)) : undefined}
          clearLabel={l.clear}
          footer={footer}
        />
      )
    default:
      return <ChipPopover {...props} {...texts} />
  }
}

interface ChipTexts {
  /** The field's label at this place. */
  name: string
  /** The value as text; empty without a value. */
  text: string
  /** The chip's accessible name: the field's label, then the value. */
  chipName: string
}

/** A select as a chip: its value with its icon or dot, a menu of the options with a check at the chosen one. */
function OptionMenuChip<Row>(
  props: ControlProps<Row> & ChipTexts & {options: readonly FieldOption[]; clear: boolean; onChoose: (value: unknown) => void},
) {
  const {field, value, disabled, invalid, placeholder, id, ariaDescribedBy, labels: l, options, clear, onChoose, chipName, name} = props
  const selectedValue = asString(value)
  const known = withMissing(options, props.created)
  const selected = selectedValue === null ? undefined : known.find(option => option.value === selectedValue)
  const display = props.chipDisplay !== undefined && props.chipDisplay !== null && selectedValue !== null
  const baseId = useId()
  // Where some options lead with an icon or dot, every label starts at the same place.
  const leads = options.some(option => optionLeading(option, field) !== undefined)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <ChipButton
          id={id}
          disabled={disabled}
          aria-label={chipName}
          aria-describedby={ariaDescribedBy}
          aria-invalid={invalid || undefined}
          empty={selectedValue === null}
          leading={display || selected === undefined ? undefined : optionLeading(selected, field)}
          className={display ? undefined : optionTextClass(field, selected)}
        >
          {display ? props.chipDisplay : selectedValue === null ? (placeholder ?? field.label) : (selected?.label ?? selectedValue)}
        </ChipButton>
      </DropdownMenuTrigger>
      {/* `z-60` sits above dialog overlay and content (both z-50). */}
      <DropdownMenuContent align="start" aria-label={name} className="z-60 max-h-80 min-w-44 max-w-72 overflow-y-auto">
        <DropdownMenuRadioGroup value={selectedValue ?? ''} onValueChange={next => onChoose(next)}>
          {options.map((option, index) => (
            <DropdownMenuPrimitive.RadioItem
              key={option.value}
              value={option.value}
              data-slot="option-menu-item"
              // The label names the item, the description describes it.
              aria-label={option.label}
              aria-describedby={option.description === undefined ? undefined : `${baseId}-${index}`}
              className="flex cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 body-sm outline-none focus:bg-surface-hover focus:text-surface-hover-foreground"
            >
              {leads && (
                <span aria-hidden className="inline-flex min-w-3.5 shrink-0 justify-center">
                  {optionLeading(option, field, 22)}
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{option.label}</span>
                {option.description !== undefined && (
                  <span id={`${baseId}-${index}`} className="caption truncate text-muted-foreground">
                    {option.description}
                  </span>
                )}
              </span>
              <DropdownMenuPrimitive.ItemIndicator>
                <Check aria-hidden className="size-3.5 shrink-0 text-primary-text" />
              </DropdownMenuPrimitive.ItemIndicator>
            </DropdownMenuPrimitive.RadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {clear && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={selectedValue === null} className="gap-2 body-sm text-muted-foreground" onSelect={() => onChoose(emptyFieldValue(field))}>
              <CloseIcon aria-hidden className="size-3.5" />
              {l.clear}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * A field with several values as chips: each value a chip of its own, which removes it, and beside them a chip that
 * opens the input (tags, or a list of the options).
 */
function MultiValueChips<Row>(props: ControlProps<Row> & ChipTexts) {
  const {field, value, change, commit, context, disabled, labels: l} = props
  const values = asStrings(value)
  const options = withMissing(fieldOptionsFor(field, context), props.created)
  return (
    <span data-slot="field-chip-values" className="inline-flex max-w-full flex-wrap items-center gap-1.5">
      {values.map(entry => {
        const option = options.find(candidate => candidate.value === entry)
        const label = option?.label ?? entry
        const remove = disabled
          ? undefined
          : () => {
              change(values.filter(candidate => candidate !== entry))
              commit()
            }
        if (multiSelectInputOf(field) === 'tags') {
          return <Tag key={entry} label={label} tint={option?.tint} onRemove={remove} labels={{remove: fillLabel(l.removeValue, {value: label})}} />
        }
        return (
          <ChipText
            key={entry}
            leading={option === undefined ? undefined : optionLeading(option)}
            removeLabel={fillLabel(l.removeValue, {value: label})}
            onRemove={remove}
          >
            {label}
          </ChipText>
        )
      })}
      <ChipPopover {...props} adds />
    </span>
  )
}

/**
 * A chip that opens a popover with the field's input: for text, numbers, files, formatted text, the values of a
 * field with several, a value with an app's `display` and an app's `editor`. `adds`: the chip that adds values beside
 * the chips of a field with several.
 */
function ChipPopover<Row>(props: ControlProps<Row> & ChipTexts & {adds?: boolean}) {
  const {field, value, change, commit, context, disabled, invalid, placeholder, id, ariaDescribedBy, name, text, chipName, edge, adds = false} = props
  const rating = ratingOf(field)
  const [open, setOpen] = useState(false)
  const opened = useRef<unknown>(value)
  const cancelled = useRef(false)

  const close = (keep: boolean) => {
    setOpen(false)
    if (keep) commit()
  }

  const handleOpenChange = (next: boolean) => {
    if (next) {
      opened.current = value
      cancelled.current = false
      setOpen(true)
      return
    }
    close(!cancelled.current)
    cancelled.current = false
  }

  const inner: ControlProps<Row> = {
    ...props,
    size: undefined,
    id: undefined,
    ariaLabel: name,
    ariaDescribedBy: undefined,
    // Files stay open for more uploads; formatted text and several values commit once the popover closes.
    commit: field.type === 'files' ? commit : field.type === 'richText' || field.type === 'multiSelect' ? () => {} : () => close(true),
    commitChoice: () => close(true),
  }
  // The popover's input has no clear control of its own: `clear` stands in the footer with the other actions.
  const entries: readonly FieldActionEntry[] = [...edge.actions, ...edge.menuActions]
  const display = props.chipDisplay !== undefined && props.chipDisplay !== null && text !== '' && !adds
  const editor = props.editor
  // A chosen option leads with its icon or dot, as in the menu of a select.
  const option = field.type === 'select' && !display ? withMissing(field.options, props.created).find(candidate => candidate.value === value) : undefined
  const inTagsArea = useInTagsArea()
  // The place that adds a value shows the word for adding, or the field while it has none; its name starts with what
  // it shows, so speech input finds it, and goes on with the field and its values.
  const addText = asStrings(value).length === 0 ? (placeholder ?? field.label) : props.labels.addValue
  const addName = addText === name ? chipName : `${addText}, ${chipName}`

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        {adds && inTagsArea && multiSelectInputOf(field) === 'tags' ? (
          // Among nothing but tags the place that adds one is a tag; beside chips it is a chip.
          <TagAddButton id={id} disabled={disabled} aria-label={addName} aria-describedby={ariaDescribedBy} aria-invalid={invalid || undefined}>
            {addText}
          </TagAddButton>
        ) : (
          <ChipButton
            id={id}
            disabled={disabled}
            aria-label={adds ? addName : chipName}
            aria-describedby={ariaDescribedBy}
            aria-invalid={invalid || undefined}
            empty={!adds && text === ''}
            chevron={!adds}
            leading={adds ? <AddIcon aria-hidden /> : option === undefined ? undefined : optionLeading(option, field)}
            className={adds ? CHIP_ADD : optionTextClass(field, option)}
          >
            {adds ? (
              <span className="truncate">{addText}</span>
            ) : display ? (
              <span data-slot="chip-display" className="inline-flex min-w-0 items-center gap-1.5 truncate">
                {props.chipDisplay}
              </span>
            ) : rating !== null && text !== '' ? (
              <WeightDots value={asNumber(value)} max={rating.max} size="sm" aria-hidden />
            ) : (
              <span className="truncate">{text === '' ? (placeholder ?? field.label) : text}</span>
            )}
          </ChipButton>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={name}
        // `z-60` sits above dialog overlay and content (both z-50).
        onOpenAutoFocus={event => {
          // The thumb of a slider cannot take the focus in the render that opens the popover.
          const thumb = event.currentTarget instanceof HTMLElement ? event.currentTarget.querySelector<HTMLElement>('[role="slider"]') : null
          if (thumb === null) return
          event.preventDefault()
          focusWhenShown(thumb)
        }}
        className={cn('z-60 p-2', field.type === 'richText' ? 'w-[min(36rem,calc(100vw-2rem))]' : multilineRowsOf(field) > 0 ? 'w-[min(24rem,calc(100vw-2rem))]' : 'w-72')}
        onEscapeKeyDown={() => {
          cancelled.current = true
          change(opened.current)
        }}
        onKeyDown={event => {
          // Enter in a free input, a slider or a rating finishes; a list or the formatted text keeps Enter for itself.
          if (editor !== undefined || !isFinishKey(event)) return
          if (isStepInput(field)) {
            event.preventDefault()
            close(true)
            return
          }
          if (commitMomentOf(field) !== 'enter') return
          if (!(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) return
          if (event.target instanceof HTMLTextAreaElement) event.preventDefault()
          const target = event.target
          queueMicrotask(() => {
            if (!invalid && target.getAttribute('aria-invalid') === 'true') return
            close(true)
          })
        }}
      >
        {editor !== undefined ? (
          editor({
            field: field as FieldDefinition<unknown>,
            name: edge.name,
            value,
            onChange: change,
            onCommit: () => close(true),
            onBlur: () => {},
            context,
            invalid,
            disabled,
            id: id ?? '',
            appearance: 'chip',
          })
        ) : field.type === 'multiSelect' && multiSelectInputOf(field) === 'tags' ? (
          <TagPicker
            options={withMissing(fieldOptionsFor(field, context), props.created)}
            groups={field.groups}
            value={asStrings(value)}
            onToggle={entry => {
              const values = asStrings(value)
              change(values.includes(entry) ? values.filter(candidate => candidate !== entry) : [...values, entry])
            }}
            onCreate={props.onCreate}
            createIn={field.createIn}
          />
        ) : field.type === 'multiSelect' && multiSelectInputOf(field) === 'list' ? (
          <OptionChecklist label={name} options={withMissing(fieldOptionsFor(field, context), props.created)} value={asStrings(value)} onChange={change} />
        ) : (
          <FieldControl {...inner} />
        )}
        {entries.length > 0 && (
          <div data-slot="picker-footer" className="-mx-2 -mb-2 mt-2 flex justify-end border-t border-border p-1.5">
            <ChipActions props={props} entries={entries} onDone={() => setOpen(false)} />
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

function OptionChecklist({label, options, value, onChange}: {label: string; options: readonly FieldOption[]; value: string[]; onChange: (value: string[]) => void}) {
  return (
    <div role="group" aria-label={label} className="flex max-h-72 flex-col gap-0.5 overflow-y-auto">
      {options.map(option => (
        <label key={option.value} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 state-hover">
          <Checkbox
            checked={value.includes(option.value)}
            onChange={checked => onChange(checked ? [...value, option.value] : value.filter(entry => entry !== option.value))}
            aria-label={option.label}
          />
          <span className="body-sm min-w-0">
            <OptionContent option={option} sub={false} />
          </span>
        </label>
      ))}
    </div>
  )
}

// --- A value that only reads, as chips -----------------------------------------------

/**
 * The chosen option of a select as its input shows it: its icon or dot, then its label. A value in the frame of a
 * field reads so among the inputs beside it, not as a badge. `null` when the value names no option.
 */
export function SelectedOption<Row>({field, value}: {field: FieldDefinition<Row>; value: unknown}) {
  const option = field.type === 'select' ? field.options.find(candidate => candidate.value === value) : undefined
  if (option === undefined) return null
  return (
    <span data-slot="selected-option" className={cn('inline-flex min-w-0 items-center gap-2', optionTextClass(field, option))}>
      {optionLeading(option, field)}
      <span className="truncate">{option.label}</span>
    </span>
  )
}


export interface FieldValueChipsProps<Row> {
  field: FieldDefinition<Row>
  value: unknown
  /** What the chip reads instead of the value's text, e.g. the `display` of a place. */
  display?: ReactNode
  /** What an empty value reads as. */
  placeholder?: string
  /** Names the field for the pointer, e.g. its label, which the chip does not show. */
  title?: string
  id?: string
  'aria-describedby'?: string
  /** The user's day a due date is read from. Default: the runtime's. */
  today?: Date
}

/**
 * A value that only reads, in the form of the chips of a record's head row: a select with its icon or dot, each value
 * of a field with several as a chip of its own, a switch as its label with a check while on, a rating as its dots. A
 * priority fills its chip with the soft band of its pressure, as does a due date that is late or due today.
 */
export function FieldValueChips<Row>({field, value, display, placeholder, title, id, today, 'aria-describedby': ariaDescribedBy}: FieldValueChipsProps<Row>) {
  const {text} = useChipText(field, value, undefined)
  const common = {id, title, 'aria-describedby': ariaDescribedBy}
  if (display !== undefined && display !== null && text !== '') return <ChipText {...common}>{display}</ChipText>
  if (field.type === 'boolean') {
    // With labels of its own a switch reads as the label of its value, else as its field's label, muted while off.
    return (
      <ChipText {...common} empty={value !== true && field.labels === undefined} leading={value === true ? <Check aria-hidden /> : undefined}>
        {field.labels === undefined ? field.label : text}
      </ChipText>
    )
  }
  if (text === '') {
    // No due date reads as nothing, not as a dash.
    if (placeholder === undefined && fieldRoleOf(field) === 'due') return null
    return (
      <ChipText {...common} empty>
        {placeholder ?? '–'}
      </ChipText>
    )
  }
  if (field.type === 'multiSelect') {
    return (
      <span {...common} data-slot="field-chip-values" className="inline-flex max-w-full flex-wrap items-center gap-1.5">
        {asStrings(value).map(entry => {
          const option = field.options.find(candidate => candidate.value === entry)
          if (multiSelectInputOf(field) === 'tags') return <Tag key={entry} label={option?.label ?? entry} tint={option?.tint} />
          return (
            <ChipText key={entry} leading={option === undefined ? undefined : optionLeading(option)}>
              {option?.label ?? entry}
            </ChipText>
          )
        })}
      </span>
    )
  }
  if (fieldRoleOf(field) === 'due') {
    const timeZone = field.type === 'datetime' ? field.timeZone : undefined
    const status = dueStatusOf(value, {today, timeZone})
    const pressure = status === null ? null : DUE_PRESSURE[status]
    return (
      <ChipText {...common} className={pressure === null ? undefined : PRESSURE_SOFT[pressure]}>
        <DueLabel date={asString(value)} today={today} timeZone={timeZone} />
      </ChipText>
    )
  }
  const option = field.type === 'select' ? field.options.find(candidate => candidate.value === value) : undefined
  const context = field.type === 'reference' ? contextMarkOf(field, value) : undefined
  const leading =
    option !== undefined ? optionLeading(option, field) : context !== undefined ? <ContextTile tint={context.tint} label={context.label} initials={context.initials} imageUrl={context.imageUrl} size={16} decorative /> : undefined
  const rating = ratingOf(field)
  const pressure = priorityPressureOf(field, option)
  return (
    <ChipText {...common} leading={leading} className={cn(optionTextClass(field, option), pressure !== undefined && PRESSURE_SOFT[pressure])}>
      {rating !== null ? (
        <>
          <WeightDots value={asNumber(value)} max={rating.max} size="sm" aria-hidden />
          <span className="sr-only">{text}</span>
        </>
      ) : (
        text
      )}
    </ChipText>
  )
}

// --- Actions beside the field (R-19) ----------------------------------------------

const defaultActionLabels: FieldActionsLabels = {
  clear: 'Clear',
  today: 'Today',
  thisMonth: 'This month',
  now: 'Now',
  tomorrow: 'Tomorrow',
  me: 'Me',
  moreActions: 'More actions',
}

interface ResolvedFieldAction {
  id: string
  label: string
  icon?: IconComponent
  tone?: FieldAction['tone']
  disabled: boolean
  reason?: string
  hidden: boolean
  pressed?: boolean
  run: () => void
}

function presetLabel<Row>(preset: FieldActionPreset, field: FieldDefinition<Row>, labels: FieldActionsLabels): string {
  switch (preset) {
    case 'clear':
      return labels.clear
    case 'tomorrow':
      return labels.tomorrow
    case 'me':
      return labels.me
    case 'now':
      if (field.type === 'date') return labels.today
      return field.type === 'month' ? labels.thisMonth : labels.now
  }
}

function presetIcon<Row>(preset: FieldActionPreset, field: FieldDefinition<Row>): IconComponent {
  switch (preset) {
    case 'clear':
      return CloseIcon
    case 'tomorrow':
      return Sunrise
    case 'me':
      return UserCheck
    case 'now':
      if (field.type === 'time' || field.type === 'datetime') return Clock
      return field.type === 'month' ? CalendarDays : Sun
  }
}

/** A button beside a field: ghost, the height of the field (or of `size`), 28 px wide while it holds only an icon. */
const EDGE_BUTTON = cn(
  'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-control text-muted-foreground outline-none transition-colors',
  'hover:bg-field hover:text-foreground aria-pressed:bg-field aria-pressed:text-foreground',
  'focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
  'pointer-coarse:min-h-tap [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
)
const EDGE_ICON_WIDTH = 'w-7 pointer-coarse:min-w-tap'
const EDGE_TEXT_WIDTH = 'px-2 body-sm font-medium whitespace-nowrap'

/** Container queries on the nearest `@container`: below 16rem the buttons beside the field collapse into one menu. */
const FIELD_ACTIONS_WIDE = '@max-[16rem]:hidden'
const FIELD_ACTIONS_NARROW = 'hidden @max-[16rem]:contents'

/**
 * The actions beside a field (R-19), never inside its border: up to three ghost buttons of the field's height, the
 * rest behind a "…" button in the same row. `clear` empties the field, `now` sets today, this month or the current
 * time, `tomorrow` the next day, `me` the current person (`UiProviders currentPerson`; not shown without one). An
 * app's action receives the field's name and values and a `setValue` that changes and commits the field; with
 * `pressed` it is a toggle and reads as pressed while that returns `true`.
 */
export function FieldActions<Row>({
  field,
  name,
  value,
  values,
  onChange,
  onCommit,
  actions = [],
  menuActions = [],
  disabled = false,
  now = () => new Date(),
  size,
  className,
  labels,
}: FieldActionsProps<Row>) {
  const l = useLabels('recordField', defaultActionLabels, labels)
  const currentPerson = useCurrentPerson()
  const fieldName = name ?? field.id
  const formValues = useMemo(() => values ?? {[fieldName]: value}, [values, fieldName, value])
  const height = size === undefined ? 'h-field' : CONTROL_SIZE[size].height

  const setValue = (next: unknown) => {
    onChange(next)
    onCommit?.()
  }

  const resolve = (entry: FieldActionEntry): ResolvedFieldAction | null => {
    if (typeof entry === 'string') {
      if (!isFieldActionPresetAvailable(entry, field)) return null
      if (entry === 'me') {
        if (currentPerson === null) return null
        return {
          id: entry,
          label: presetLabel(entry, field, l),
          icon: presetIcon(entry, field),
          disabled: disabled || getFieldReference(value)?.id === currentPerson.id,
          hidden: false,
          run: () => setValue(currentPerson),
        }
      }
      const empty = entry === 'clear' && isMissingFieldValue(value)
      return {
        id: entry,
        label: presetLabel(entry, field, l),
        icon: presetIcon(entry, field),
        disabled: disabled || empty,
        hidden: false,
        run: () => setValue(fieldActionPresetValue(entry, field, now())),
      }
    }
    const context: FieldActionContext = {name: fieldName, value, values: formValues, setValue}
    return {
      id: entry.id,
      label: entry.label,
      icon: entry.icon,
      tone: entry.tone,
      disabled: disabled || Boolean(entry.disabled),
      reason: typeof entry.disabled === 'string' ? entry.disabled : undefined,
      hidden: entry.hidden === true,
      pressed: entry.pressed === undefined ? undefined : entry.pressed(context),
      run: () => void entry.run(context),
    }
  }

  const edge = actions
    .slice(0, MAX_FIELD_EDGE_ACTIONS)
    .map(resolve)
    .filter((entry): entry is ResolvedFieldAction => entry !== null && !entry.hidden)
  const asAction = (entry: ResolvedFieldAction): Action => ({
    id: entry.id,
    label: entry.label,
    icon: entry.icon,
    tone: entry.tone,
    disabled: entry.reason ?? entry.disabled,
    pressed: entry.pressed,
    run: entry.run,
  })
  const menu: Action[] = menuActions
    .map(resolve)
    .filter((entry): entry is ResolvedFieldAction => entry !== null && !entry.hidden)
    .map(asAction)

  if (edge.length === 0 && menu.length === 0) return null

  // Inside a container narrower than 16rem, e.g. a field of `RecordField`, the buttons give way to one menu that
  // holds them and the menu actions.
  const collapsible = edge.length > 0
  const more = (items: readonly Action[], hiddenClass?: string) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" data-slot="field-action" aria-label={l.moreActions} title={l.moreActions} disabled={disabled} className={cn(EDGE_BUTTON, EDGE_ICON_WIDTH, height, hiddenClass)}>
          <MoreHorizontal />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <ActionMenuItems actions={items} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
  return (
    <div data-slot="field-actions" className={cn('flex shrink-0 items-center gap-0.5', className)}>
      {edge.map(entry => {
        const title = entry.reason ? `${entry.label} – ${entry.reason}` : entry.label
        return (
          <button
            key={entry.id}
            type="button"
            data-slot="field-action"
            title={title}
            aria-label={entry.icon ? entry.label : undefined}
            aria-pressed={entry.pressed}
            disabled={entry.disabled}
            className={cn(EDGE_BUTTON, height, entry.icon ? EDGE_ICON_WIDTH : EDGE_TEXT_WIDTH, entry.tone === 'destructive' && 'hover:text-destructive-text', FIELD_ACTIONS_WIDE)}
            onClick={entry.run}
          >
            {entry.icon ? <entry.icon aria-hidden /> : entry.label}
          </button>
        )
      })}
      {menu.length > 0 && more(menu, collapsible ? FIELD_ACTIONS_WIDE : undefined)}
      {collapsible && <span data-slot="field-actions-collapsed" className={FIELD_ACTIONS_NARROW}>{more([...edge.map(asAction), ...menu])}</span>}
    </div>
  )
}
