'use client'

// The editor of one field's filter: the operator choice and the value editor
// of the field type. It writes every complete condition to the collection at
// once; an incomplete one (one bound of "between", an empty text) is the
// editor's draft and no filter yet. Text is written a moment after the last
// keystroke, and at once on Enter, when the field loses the focus and when the
// editor goes away, so closing the popover right after typing keeps the text.
//
// The editor keeps to the field: its `operators`, the values of its
// `filterValues`, and its `maxValues`. With a limit of one value a choice takes
// the place of the one made; with a higher limit the other values are disabled
// once it is reached.

import {useEffect, useId, useMemo, useRef, useState, type ReactNode} from 'react'
import {BadgeDot} from '../../atoms/Badge'
import {Button} from '../../atoms/Button'
import {Chip} from '../../atoms/Chip'
import {CurrencyField} from '../../atoms/CurrencyField'
import {DatePicker} from '../../atoms/DatePicker'
import {DateRangePicker} from '../../atoms/DateRangePicker'
import {DurationField} from '../../atoms/DurationField'
import {MonthPicker} from '../../atoms/MonthPicker'
import {NumberField} from '../../atoms/NumberField'
import {PercentField} from '../../atoms/PercentField'
import {Select} from '../../atoms/Select'
import {TextField} from '../../atoms/TextField'
import {TimeField} from '../../atoms/TimeField'
import {useAsyncItems} from '../../atoms/internal/useAsyncItems'
import {useCollectionContext} from '../../hooks/collection-context'
import {useLabels} from '../../i18n/context'
import {
  DATE_RANGE_PRESET_IDS,
  ME_TOKEN,
  defaultFilterOperatorLabels,
  filterOperators,
  isFilterValid,
} from '../../lib/collection'
import type {FilterCondition, FilterOperator} from '../../lib/collection'
import {allowedFilterValues, datePresetId, filterDependencyContext, maxFilterValues} from '../../lib/collection-state'
import {cn} from '../../lib/cn'
import {isNumericField} from '../../lib/fields'
import type {
  BooleanFieldDefinition,
  FieldDefinition,
  FieldReference,
  NumericFieldDefinition,
  ReferenceFieldDefinition,
  SelectFieldDefinition,
} from '../../lib/fields'
import type {Tone} from '../../lib/variants'
import {Checkbox} from '../../ui/checkbox'
import {RadioGroup, RadioGroupItem} from '../../ui/radio-group'
import {filterOptionsOf} from './filter-chips'
import {filterWriter, operatorChoiceLabel, referencesInRows, rememberReferences} from './filters'
import {defaultDatePresetLabels, defaultFilterMenuLabels, fillLabel, type FilterMenuLabels} from './labels'

const TONE_DOT: Record<Tone, string> = {
  neutral: 'text-muted-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  destructive: 'text-destructive-text',
}

const SET_OPERATORS = new Set<FilterOperator>(['in', 'notIn', 'all'])
const NO_VALUE_OPERATORS = new Set<FilterOperator>(['empty', 'notEmpty'])
const TEXT_COMMIT_DELAY = 250
const SEARCHABLE_FROM = 9
const NO_REFERENCES: FieldReference[] = []
const FIELD_CLASS = 'h-8 body-sm'

/** The values a condition keeps when its operator changes; an unfilled bound is `''`. */
function adaptValues(values: string[], from: FilterOperator, to: FilterOperator): string[] {
  if (NO_VALUE_OPERATORS.has(to)) return []
  if (SET_OPERATORS.has(to)) return SET_OPERATORS.has(from) ? values : []
  if (SET_OPERATORS.has(from) || NO_VALUE_OPERATORS.has(from)) return []
  const first = values[0] ?? ''
  if (first === '') return []
  // A date preset stands for a whole range, also under "between".
  if (to === 'between' && datePresetId(first) === null) return [first, '']
  return [first]
}

function isComplete<Row>(condition: FilterCondition, field: FieldDefinition<Row>): boolean {
  if (NO_VALUE_OPERATORS.has(condition.operator)) return true
  return condition.values.length > 0 && condition.values.every(value => value !== '') && isFilterValid(condition, field)
}

export interface FilterEditorProps {
  /** Id of the field whose filter is edited. */
  fieldId: string
  /** The operator of the condition to open with. Default: the field's first condition, else its first operator. */
  operator?: FilterOperator
}

export function FilterEditor<Row>({fieldId, operator: initialOperator}: FilterEditorProps) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('filterMenu', defaultFilterMenuLabels)
  const operatorLabels = useLabels('filterOperators', defaultFilterOperatorLabels)
  const field = collection.fields.find(candidate => candidate.id === fieldId)
  const operators = field === undefined ? [] : filterOperators(field)
  const {filters} = collection.state
  const [operator, setOperator] = useState<FilterOperator | undefined>(
    () => initialOperator ?? filters.find(condition => condition.field === fieldId)?.operator ?? operators[0],
  )
  // Values typed so far that do not make a complete condition yet.
  const [pending, setPending] = useState<string[] | null>(null)
  // Text typed into a text value that is not written yet, and how to write it: read when the editor goes away.
  const textDraft = useRef<string | null>(null)
  const writeText = useRef<((text: string) => void) | null>(null)
  useEffect(
    () => () => {
      if (textDraft.current !== null) writeText.current?.(textDraft.current)
    },
    [],
  )

  if (field === undefined || operator === undefined) return null

  const writer = filterWriter(collection)
  const committed = filters.find(condition => condition.field === fieldId && condition.operator === operator)
  const values = pending ?? committed?.values ?? []

  const write = (nextOperator: FilterOperator, next: string[]) => {
    const condition: FilterCondition = {field: fieldId, operator: nextOperator, values: next}
    if (isComplete(condition, field)) {
      writer.put(condition, committed)
      setPending(null)
      return
    }
    if (committed !== undefined) writer.remove(committed)
    setPending(next.some(value => value !== '') ? next : null)
  }

  const changeOperator = (next: FilterOperator) => {
    if (next === operator) return
    // Text that is typed and not written yet is the value the new operator starts with.
    const current = textDraft.current === null ? values : [textDraft.current]
    textDraft.current = null
    setOperator(next)
    write(next, adaptValues(current, operator, next))
  }

  const apply = (next: string[]) => write(operator, next)
  const max = maxFilterValues(field)
  const toggle = (value: string) => {
    setPending(null)
    if (max !== undefined && !values.includes(value)) {
      if (max === 1) {
        write(operator, [value])
        return
      }
      if (values.length >= max) return
    }
    writer.toggle(fieldId, value, operator)
  }
  const clear = () => {
    if (committed !== undefined) writer.remove(committed)
    setPending(null)
  }

  // A field that only knows whether it has a value offers its operators as the choice itself: nothing to fill in.
  if (operators.every(entry => NO_VALUE_OPERATORS.has(entry))) {
    const choose = (next: FilterOperator) => {
      setOperator(next)
      writer.put({field: fieldId, operator: next, values: []}, filters.find(condition => condition.field === fieldId && NO_VALUE_OPERATORS.has(condition.operator)))
    }
    return (
      <div data-slot="filter-editor" className="flex flex-col gap-3">
        <RadioChoice
          name={l.operator}
          value={committed?.operator ?? ''}
          choices={operators.map(entry => ({value: entry, label: operatorChoiceLabel(field, entry, operatorLabels)}))}
          onChange={next => choose(next as FilterOperator)}
        />
        {committed !== undefined && (
          <div className="flex justify-end">
            <Button variant="ghost" size="xs" onClick={clear}>
              {l.clear}
            </Button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div data-slot="filter-editor" className="flex flex-col gap-3">
      {operators.length > 1 && (
        <Select
          size="sm"
          aria-label={l.operator}
          value={operator}
          onChange={changeOperator}
          options={operators.map(entry => ({value: entry, label: operatorChoiceLabel(field, entry, operatorLabels)}))}
        />
      )}
      {!NO_VALUE_OPERATORS.has(operator) && (
        <ValueEditor
          field={field}
          operator={operator}
          values={values}
          onChange={apply}
          onToggle={toggle}
          onTextDraft={(text, write) => {
            textDraft.current = text
            writeText.current = write
          }}
          labels={l}
        />
      )}
      {(committed !== undefined || pending !== null) && (
        <div className="flex justify-end">
          <Button variant="ghost" size="xs" onClick={clear}>
            {l.clear}
          </Button>
        </div>
      )}
    </div>
  )
}

interface ValueEditorProps<Row> {
  field: FieldDefinition<Row>
  operator: FilterOperator
  values: string[]
  onChange: (next: string[]) => void
  onToggle: (value: string) => void
  /** Reports the text of a text value that is typed and not written yet, with the function that writes it; `null` once it is written. */
  onTextDraft: (text: string | null, write: (text: string) => void) => void
  labels: FilterMenuLabels
}

function ValueEditor<Row>({field, operator, values, onChange, onToggle, onTextDraft, labels}: ValueEditorProps<Row>) {
  const max = maxFilterValues(field)
  // With a limit above one, the values that are not chosen wait once it is reached.
  const full = max !== undefined && max > 1 && values.length >= max
  const limit = max !== undefined && max > 1 ? <p className="caption text-muted-foreground">{fillLabel(labels.maxValues, {count: max})}</p> : null
  if (isNumericField(field)) {
    return (
      <Bounds operator={operator} values={values} onChange={onChange} labels={labels}>
        {(value, change, name) => <NumericValue field={field} value={value} onChange={change} name={name} />}
      </Bounds>
    )
  }
  switch (field.type) {
    case 'select':
    case 'multiSelect':
      return (
        <>
          <OptionChecklist field={field} values={values} onToggle={onToggle} full={full} />
          {limit}
        </>
      )
    case 'reference':
    case 'person':
      return (
        <>
          <ReferenceChecklist field={field} values={values} onToggle={onToggle} labels={labels} full={full} />
          {limit}
        </>
      )
    case 'text':
    case 'richText':
      return <TextValue value={values[0] ?? ''} onChange={next => onChange(next === '' ? [] : [next])} onDraft={onTextDraft} labels={labels} name={field.label} />
    case 'date':
    case 'datetime':
      return <DateValue operator={operator} values={values} onChange={onChange} labels={labels} name={field.label} />
    case 'month':
      return (
        <Bounds operator={operator} values={values} onChange={onChange} labels={labels}>
          {(value, change, name) => <MonthValue name={name ?? field.label} value={value} onChange={change} />}
        </Bounds>
      )
    case 'time':
      return (
        <Bounds operator={operator} values={values} onChange={onChange} labels={labels}>
          {(value, change, name) => (
            <TimeField className={FIELD_CLASS} aria-label={name ?? field.label} value={value === '' ? null : value} onChange={next => change(next ?? '')} />
          )}
        </Bounds>
      )
    case 'boolean':
      return <BooleanValue field={field} value={values[0] ?? ''} onChange={next => onChange([next])} />
    case 'dateRange':
    case 'files':
    case 'color':
      return null
  }
  return null
}

interface BoundsProps {
  operator: FilterOperator
  values: string[]
  onChange: (next: string[]) => void
  labels: FilterMenuLabels
  /** Renders one input; `name` is set for the two bounds of "between". */
  children: (value: string, change: (next: string) => void, name: string | undefined) => ReactNode
}

/** One input, or the two bounds of "between" side by side. */
function Bounds({operator, values, onChange, labels, children}: BoundsProps) {
  if (operator !== 'between') return <>{children(values[0] ?? '', next => onChange(next === '' ? [] : [next]), undefined)}</>
  const from = values[0] ?? ''
  const to = values[1] ?? ''
  const change = (next: [string, string]) => onChange(next[0] === '' && next[1] === '' ? [] : next)
  return (
    <div className="grid grid-cols-2 gap-2">
      <BoundLabel text={labels.from}>{children(from, next => change([next, to]), labels.from)}</BoundLabel>
      <BoundLabel text={labels.to}>{children(to, next => change([from, next]), labels.to)}</BoundLabel>
    </div>
  )
}

function BoundLabel({text, children}: {text: string; children: ReactNode}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span aria-hidden className="caption text-muted-foreground">
        {text}
      </span>
      {children}
    </div>
  )
}

interface NumericValueProps<Row> {
  field: NumericFieldDefinition<Row>
  value: string
  onChange: (next: string) => void
  name: string | undefined
}

function NumericValue<Row>({field, value, onChange, name}: NumericValueProps<Row>) {
  const shared = {
    className: FIELD_CLASS,
    'aria-label': name ?? field.label,
    value: value === '' ? null : Number(value),
    onChange: (next: number | null) => onChange(next === null ? '' : String(next)),
  }
  switch (field.type) {
    case 'currency':
      return <CurrencyField {...shared} currency={field.currency} decimals={field.decimals} />
    case 'percent':
      return <PercentField {...shared} basis={field.basis} decimals={field.decimals} />
    case 'duration':
      return <DurationField {...shared} display={field.display} />
    case 'number':
      return <NumberField {...shared} decimals={field.decimals} unit={field.unit} />
  }
}

const CHECK_ROW = 'flex cursor-pointer items-center gap-2.5 rounded-sm px-1 py-1.5 body-sm text-foreground hover:bg-accent/40'

interface ChecklistRowProps {
  checked: boolean
  onToggle: () => void
  leading?: ReactNode
  /** The value cannot be chosen now: the field's limit of values is reached. */
  disabled?: boolean
  children: ReactNode
}

function ChecklistRow({checked, onToggle, leading, disabled = false, children}: ChecklistRowProps) {
  return (
    <label className={cn(CHECK_ROW, disabled && 'cursor-not-allowed text-muted-foreground hover:bg-transparent')}>
      <Checkbox checked={checked} disabled={disabled} onCheckedChange={onToggle} />
      {leading}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </label>
  )
}

interface OptionChecklistProps<Row> {
  field: SelectFieldDefinition<Row>
  values: string[]
  onToggle: (value: string) => void
  /** The limit of values is reached: the values that are not chosen are disabled. */
  full: boolean
}

/**
 * The options of a choice field. A field with `optionsFor` offers the options for what the filter it depends on
 * selects (R-04); a value that is set and no longer among them stays listed, so it can be cleared.
 */
function OptionChecklist<Row>({field, values, onToggle, full}: OptionChecklistProps<Row>) {
  const collection = useCollectionContext<Row>()
  const {filters} = collection.state
  const {baseFilters} = collection
  const options = useMemo(() => filterOptionsOf(field, [...baseFilters, ...filters], values), [field, baseFilters, filters, values])
  return (
    <div role="group" aria-label={field.label} className="-mx-1 flex max-h-64 flex-col overflow-y-auto">
      {options.map(option => (
        <ChecklistRow
          key={option.value}
          checked={values.includes(option.value)}
          disabled={full && !values.includes(option.value)}
          onToggle={() => onToggle(option.value)}
          leading={option.tone ? <BadgeDot className={TONE_DOT[option.tone]} /> : undefined}
        >
          {option.label}
        </ChecklistRow>
      ))}
    </div>
  )
}

interface ReferenceChecklistProps<Row> {
  field: ReferenceFieldDefinition<Row>
  values: string[]
  onToggle: (value: string) => void
  labels: FilterMenuLabels
  /** The limit of values is reached: the values that are not chosen are disabled. */
  full: boolean
}

/**
 * The references of a field: from `loadOptions`, else its `options`, else the ones the rows carry. A `person` field of a collection that
 * knows the current user offers "Me" first; it writes the token and no user id, so a saved view fits every user.
 */
function ReferenceChecklist<Row>({field, values, onToggle, labels, full}: ReferenceChecklistProps<Row>) {
  const collection = useCollectionContext<Row>()
  const operatorLabels = useLabels('filterOperators', defaultFilterOperatorLabels)
  const [query, setQuery] = useState('')
  const {loadOptions, dependsOn} = field
  const {filters} = collection.state
  const {baseFilters} = collection
  const allowed = allowedFilterValues(field)

  // What the filter this field depends on selects narrows the list (R-04); without a selection every record stays possible.
  const context = useMemo(() => filterDependencyContext(dependsOn, [...baseFilters, ...filters]) ?? {}, [dependsOn, baseFilters, filters])
  const inRows = useMemo(
    () => (loadOptions ? NO_REFERENCES : (field.options ?? referencesInRows(field, collection.allRows))),
    [loadOptions, field, collection.allRows],
  )
  const loader = useMemo(
    () => (loadOptions ? (text: string) => loadOptions(text, context) : undefined),
    [loadOptions, context],
  )
  const loaded = useAsyncItems<FieldReference>({loadItems: loader, active: true, query, initialItems: NO_REFERENCES})

  const needle = query.trim().toLowerCase()
  const found = loader ? loaded.items : inRows.filter(reference => reference.label.toLowerCase().includes(needle))
  const items = allowed === null ? found : found.filter(reference => allowed.has(reference.id))
  useEffect(() => {
    rememberReferences(collection.id, field.id, items)
  }, [collection.id, field.id, items])

  const searchable = loader !== undefined || inRows.length >= SEARCHABLE_FROM
  const waiting = loader !== undefined && loaded.status === 'loading' && items.length === 0
  const offersMe =
    field.type === 'person' &&
    collection.currentUser !== undefined &&
    (allowed === null || allowed.has(ME_TOKEN)) &&
    operatorLabels.me.toLowerCase().includes(needle)
  return (
    <div className="flex flex-col gap-2">
      {searchable && (
        <TextField className={FIELD_CLASS} aria-label={labels.searchValues} placeholder={labels.searchValues} value={query} onChange={event => setQuery(event.target.value)} />
      )}
      <div role="group" aria-label={field.label} aria-busy={waiting || undefined} className="-mx-1 flex max-h-64 flex-col overflow-y-auto">
        {offersMe && (
          <ChecklistRow checked={values.includes(ME_TOKEN)} disabled={full && !values.includes(ME_TOKEN)} onToggle={() => onToggle(ME_TOKEN)}>
            {operatorLabels.me}
          </ChecklistRow>
        )}
        {items.map(reference => (
          <ChecklistRow
            key={reference.id}
            checked={values.includes(reference.id)}
            disabled={full && !values.includes(reference.id)}
            onToggle={() => onToggle(reference.id)}
          >
            {reference.label}
          </ChecklistRow>
        ))}
      </div>
      {loaded.status === 'error' ? (
        <div role="alert" className="flex items-center justify-between gap-2 body-sm text-muted-foreground">
          {labels.loadError}
          <Button variant="ghost" size="xs" onClick={loaded.retry}>
            {labels.retry}
          </Button>
        </div>
      ) : waiting ? (
        <p className="body-sm text-muted-foreground">{labels.loading}</p>
      ) : (
        items.length === 0 && !offersMe && <p className="body-sm text-muted-foreground">{labels.noValues}</p>
      )}
    </div>
  )
}

interface TextValueProps {
  value: string
  onChange: (next: string) => void
  /** Reports the text that is typed and not written yet, with the function that writes it; `null` once it is written. */
  onDraft: (text: string | null, write: (text: string) => void) => void
  labels: FilterMenuLabels
  name: string
}

/** Commits the text a moment after the last keystroke, and at once on Enter and when the field loses the focus. */
function TextValue({value, onChange, onDraft, labels, name}: TextValueProps) {
  const [text, setText] = useState(value)
  const [previous, setPrevious] = useState(value)
  if (value !== previous) {
    setPrevious(value)
    setText(value)
  }
  const latest = useRef({onChange, onDraft})
  useEffect(() => {
    latest.current = {onChange, onDraft}
  })
  const write = useRef((next: string) => {
    latest.current.onDraft(null, write.current)
    latest.current.onChange(next)
  })
  useEffect(() => {
    latest.current.onDraft(text === value ? null : text, write.current)
    if (text === value) return
    const timer = setTimeout(() => write.current(text), TEXT_COMMIT_DELAY)
    return () => clearTimeout(timer)
  }, [text, value])
  return (
    <TextField
      className={FIELD_CLASS}
      aria-label={name}
      placeholder={labels.textPlaceholder}
      value={text}
      onChange={event => setText(event.target.value)}
      onBlur={() => {
        if (text !== value) write.current(text)
      }}
      onKeyDown={event => {
        if (event.key === 'Enter' && text !== value) write.current(text)
      }}
    />
  )
}

/**
 * Names a picker trigger by a hidden label and its own text: the trigger shows
 * its value, and the accessible name must contain what is shown.
 */
function useNamedTrigger(): {nameId: string; trigger: {id: string; 'aria-labelledby': string}} {
  const id = useId()
  const nameId = `${id}-name`
  const triggerId = `${id}-trigger`
  return {nameId, trigger: {id: triggerId, 'aria-labelledby': `${nameId} ${triggerId}`}}
}

function MonthValue({name, value, onChange}: {name: string; value: string; onChange: (next: string) => void}) {
  const picker = useNamedTrigger()
  return (
    <>
      <span id={picker.nameId} className="sr-only">
        {name}
      </span>
      <MonthPicker size="sm" className="w-full" {...picker.trigger} value={value === '' ? null : value} onChange={next => onChange(next ?? '')} />
    </>
  )
}

interface DateValueProps {
  operator: FilterOperator
  values: string[]
  onChange: (next: string[]) => void
  labels: FilterMenuLabels
  name: string
}

/** The date presets as toggles, and a picker for a fixed day or range. */
function DateValue({operator, values, onChange, labels, name}: DateValueProps) {
  const presetLabels = useLabels('dateRangePicker', defaultDatePresetLabels)
  const picker = useNamedTrigger()
  const activePreset = values.length === 1 ? datePresetId(values[0]) : null
  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label={labels.presets} className="flex flex-wrap gap-1.5">
        {DATE_RANGE_PRESET_IDS.map(id => (
          <Chip key={id} active={activePreset === id} onClick={() => onChange(activePreset === id ? [] : [`@${id}`])}>
            {presetLabels[id]}
          </Chip>
        ))}
      </div>
      <span id={picker.nameId} className="sr-only">
        {name}
      </span>
      {operator === 'between' ? (
        <DateRangePicker
          size="sm"
          className="w-full"
          {...picker.trigger}
          presets={[]}
          value={activePreset === null ? {from: values[0] || null, to: values[1] || null} : {from: null, to: null}}
          onChange={next => onChange(next.from === null && next.to === null ? [] : [next.from ?? '', next.to ?? ''])}
        />
      ) : (
        <DatePicker
          size="sm"
          className="w-full"
          {...picker.trigger}
          allowClear
          showShortcuts={false}
          value={activePreset === null ? values[0] || null : null}
          onChange={next => onChange(next === null ? [] : [next])}
        />
      )}
    </div>
  )
}

interface BooleanValueProps<Row> {
  field: BooleanFieldDefinition<Row>
  value: string
  onChange: (next: string) => void
}

function BooleanValue<Row>({field, value, onChange}: BooleanValueProps<Row>) {
  const operatorLabels = useLabels('filterOperators', defaultFilterOperatorLabels)
  const allowed = allowedFilterValues(field)
  const choices = [
    {value: 'true', label: field.labels?.true ?? operatorLabels.true},
    {value: 'false', label: field.labels?.false ?? operatorLabels.false},
  ].filter(choice => allowed === null || allowed.has(choice.value))
  return <RadioChoice name={field.label} value={value} choices={choices} onChange={onChange} />
}

interface RadioChoiceProps {
  name: string
  /** The chosen value; `''` while none is chosen. */
  value: string
  choices: {value: string; label: string}[]
  onChange: (next: string) => void
}

/** One of a few fixed choices as radio buttons. */
function RadioChoice({name, value, choices, onChange}: RadioChoiceProps) {
  const id = useId()
  return (
    <RadioGroup aria-label={name} value={value} onValueChange={onChange} className="gap-0">
      {choices.map(choice => (
        <div key={choice.value} className="flex items-center gap-2.5 px-1 py-1.5">
          <RadioGroupItem id={`${id}-${choice.value}`} value={choice.value} />
          <label htmlFor={`${id}-${choice.value}`} className="cursor-pointer body-sm text-foreground">
            {choice.label}
          </label>
        </div>
      ))}
    </RadioGroup>
  )
}
