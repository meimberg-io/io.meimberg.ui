'use client'

// A breakdown of the collection for the side panel (R-21): how the rows spread
// over the values of one groupable field, as a list with counts and bars. A
// value is a toggle for the field's filter, so the breakdown sets a filter of
// the toolbar and keeps none of its own (R-02).
//
// It counts the rows that match the search and every filter except the one on
// its own field. A click on a value therefore leaves the other values and
// their counts in place and marks the chosen ones. In server mode the loaded
// rows are one page of the answer, so the counts come from the app (`counts`).
//
// A filter value that is a token marks the value it stands for: `@me` the
// current user, a date preset of one day that day. A token is never a row of
// the breakdown.

import {useMemo} from 'react'
import {useCollectionContext} from '../hooks/collection-context'
import {useLabels, useUiLocale, useUiTimeZone} from '../i18n/context'
import {filterWriter, referencesInRows} from '../internal/collection/filters'
import {defaultCollectionBreakdownLabels, type CollectionBreakdownLabels} from '../internal/collection/labels'
import {cn} from '../lib/cn'
import {ME_TOKEN, filterOperators, resolveFilterTokens} from '../lib/collection'
import {allowedFilterValues, maxFilterValues} from '../lib/collection-state'
import type {ApplyFiltersOptions, FilterCondition, FilterOperator} from '../lib/collection'
import {formatDateValue, formatMonthValue, formatTimeValue, zonedDayOf} from '../lib/datetime'
import {getFieldReference, getFieldValue, type FieldDefinition} from '../lib/fields'
import {formatNumber} from '../lib/format'
import type {Tone} from '../lib/variants'

export type {CollectionBreakdownLabels}

export interface CollectionBreakdownProps {
  /** Id of the field the rows are broken down by. */
  field: string
  /**
   * Server mode: the number of rows per value of the field, counted over the rows that match the search and every
   * filter except the one on this field. Keys are filter values (option value, reference id, `true`/`false`, ISO
   * date); the key `''` counts the rows without a value. Without it the loaded rows are counted.
   */
  counts?: Record<string, number>
  className?: string
  labels?: Partial<CollectionBreakdownLabels>
}

interface Bucket {
  value: string
  label: string
  count: number
  tone?: Tone
}

const BAR_TONE: Record<Tone, string> = {
  neutral: 'bg-muted-foreground/40',
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  info: 'bg-info',
  destructive: 'bg-destructive',
}

/** The operators a click on a value can toggle, by field type: membership for choices and references, else equality. */
const TOGGLE_OPERATORS: Partial<Record<FieldDefinition<never>['type'], readonly FilterOperator[]>> = {
  select: ['in'],
  multiSelect: ['in', 'all'],
  reference: ['in'],
  person: ['in'],
  boolean: ['is'],
  date: ['eq'],
  datetime: ['eq'],
  month: ['eq'],
  time: ['eq'],
  text: ['eq'],
}

/** Operators whose condition names a set of values: a click adds the value to it or takes it out. */
const SET_OPERATORS = new Set<FilterOperator>(['in', 'all'])

/**
 * The operator a click on a value toggles: the first of the field's operators (`filterOperators`, which keeps to
 * `operators` at the field) that toggles a value, e.g. `all` for a field that offers only "contains all"; `null` when
 * the field offers none.
 */
function toggleOperator<Row>(field: FieldDefinition<Row>): FilterOperator | null {
  const toggles = TOGGLE_OPERATORS[field.type] ?? []
  return filterOperators(field).find(operator => toggles.includes(operator)) ?? null
}

/** The values one row counts under, with the label each is shown with. */
function rowValues<Row>(
  field: FieldDefinition<Row>,
  row: Row,
  locale: string,
  labels: CollectionBreakdownLabels,
  timeZone: string | undefined,
): {value: string; label: string; tone?: Tone}[] {
  const raw = getFieldValue(field, row)
  switch (field.type) {
    case 'datetime': {
      const day = zonedDayOf(raw, field.timeZone ?? timeZone)
      return day === null ? [] : [{value: day, label: formatDateValue(day, locale)}]
    }
    case 'reference':
    case 'person': {
      const reference = getFieldReference(raw)
      return reference === null ? [] : [{value: reference.id, label: reference.label}]
    }
    case 'select':
    case 'multiSelect':
      return (Array.isArray(raw) ? raw : [raw])
        .filter(entry => entry != null && entry !== '')
        .map(entry => {
          const option = field.options.find(candidate => candidate.value === String(entry))
          return {value: String(entry), label: option?.label ?? String(entry), tone: option?.tone}
        })
    case 'boolean':
      return raw === true
        ? [{value: 'true', label: field.labels?.true ?? labels.yes}]
        : [{value: 'false', label: field.labels?.false ?? labels.no}]
    default: {
      if (raw == null || raw === '') return []
      const text = String(raw)
      if (field.type === 'date') return [{value: text.slice(0, 10), label: formatDateValue(text.slice(0, 10), locale)}]
      if (field.type === 'month') return [{value: text, label: formatMonthValue(text, locale)}]
      if (field.type === 'time') return [{value: text.slice(0, 5), label: formatTimeValue(text.slice(0, 5), locale)}]
      return [{value: text, label: text}]
    }
  }
}

/** The label and tone of a value no counted row carries: a filter value, or a key of `counts`. */
function describeValue<Row>(
  field: FieldDefinition<Row>,
  value: string,
  locale: string,
  labels: CollectionBreakdownLabels,
  referenceLabel: (id: string) => string | undefined,
): {label: string; tone?: Tone} {
  switch (field.type) {
    case 'select':
    case 'multiSelect': {
      const option = field.options.find(candidate => candidate.value === value)
      return {label: option?.label ?? value, tone: option?.tone}
    }
    case 'reference':
    case 'person':
      return {label: referenceLabel(value) ?? value}
    case 'boolean':
      return {label: value === 'true' ? (field.labels?.true ?? labels.yes) : (field.labels?.false ?? labels.no)}
    case 'date':
    case 'datetime':
      return {label: formatDateValue(value, locale)}
    case 'month':
      return {label: formatMonthValue(value, locale)}
    case 'time':
      return {label: formatTimeValue(value, locale)}
    default:
      return {label: value}
  }
}

/** The key of `counts` for the rows without a value. */
const NO_VALUE_KEY = ''

/**
 * The values of the breakdown the condition names: the id of the current user for `ME_TOKEN`, the day of a date
 * preset that is one day, every plain value as it is. A token that stands for no single value names none.
 */
function namedValues<Row>(field: FieldDefinition<Row>, condition: FilterCondition | undefined, options: ApplyFiltersOptions): string[] {
  if (condition === undefined) return []
  if (field.type === 'reference' || field.type === 'person') {
    const values = condition.values.flatMap(value => (value !== ME_TOKEN ? [value] : options.me === undefined ? [] : [options.me]))
    return [...new Set(values)]
  }
  if (field.type === 'date' || field.type === 'datetime') {
    const [resolved] = resolveFilterTokens([condition], options)
    return resolved.operator === 'eq' ? resolved.values.filter(value => !value.startsWith('@')) : []
  }
  return condition.values
}

export function CollectionBreakdown<Row>({field: fieldId, counts, className, labels}: CollectionBreakdownProps) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('collectionBreakdown', defaultCollectionBreakdownLabels, labels)
  const locale = useUiLocale()
  const timeZone = useUiTimeZone()
  const field = collection.fields.find(candidate => candidate.id === fieldId)
  const {rowsIgnoringFilter, allRows, today, weekStartsOn} = collection
  const me = collection.currentUser?.id
  const rows = useMemo(() => rowsIgnoringFilter(fieldId), [rowsIgnoringFilter, fieldId])
  const lookup = collection.referenceLabel

  // The label of a reference no counted row carries: from the collection, else from a loaded row.
  const referenceLabel = useMemo(() => {
    let inRows: Map<string, string> | undefined
    return (id: string): string | undefined => {
      const known = lookup(fieldId, id)
      if (known !== undefined || field === undefined) return known
      inRows ??= new Map(referencesInRows(field, allRows).map(reference => [reference.id, reference.label]))
      return inRows.get(id)
    }
  }, [lookup, fieldId, field, allRows])

  const {buckets, withoutValue} = useMemo(() => {
    const found = new Map<string, Bucket>()
    let empty = 0
    if (field === undefined) return {buckets: [], withoutValue: 0}
    if (counts !== undefined) {
      for (const [value, count] of Object.entries(counts)) {
        if (value === NO_VALUE_KEY) empty = count
        else found.set(value, {value, count, ...describeValue(field, value, locale, l, referenceLabel)})
      }
    } else {
      for (const row of rows) {
        const values = rowValues(field, row, locale, l, timeZone)
        if (values.length === 0) empty += 1
        for (const entry of values) {
          const bucket = found.get(entry.value)
          if (bucket) bucket.count += 1
          else found.set(entry.value, {...entry, count: 1})
        }
      }
    }
    // Choices keep the order of their definition; everything else lists the most frequent value first.
    const ordered =
      field.type === 'select' || field.type === 'multiSelect'
        ? [
            ...field.options.flatMap(option => found.get(option.value) ?? []),
            ...[...found.values()].filter(bucket => !field.options.some(option => option.value === bucket.value)),
          ]
        : [...found.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, locale))
    return {buckets: ordered, withoutValue: empty}
  }, [field, rows, counts, locale, l, referenceLabel, timeZone])

  if (field === undefined) return null
  const operator = toggleOperator(field)
  const condition = operator === null ? undefined : collection.state.filters.find(entry => entry.field === fieldId && entry.operator === operator)
  const active = namedValues(field, condition, {today, weekStartsOn, me})

  // A value the filter names stays in the list with a count of zero, so it can be switched off again.
  const listed = [...buckets]
  for (const value of active) {
    if (listed.some(bucket => bucket.value === value)) continue
    listed.push({value, count: 0, ...describeValue(field, value, locale, l, referenceLabel)})
  }

  const largest = Math.max(1, withoutValue, ...listed.map(bucket => bucket.count))
  const writer = filterWriter(collection)
  // The values a condition on the field may name and how many: a value outside them is no toggle, and with a limit of
  // one a value takes the place of the other, as a chip does.
  const allowed = allowedFilterValues(field)
  const max = operator !== null && SET_OPERATORS.has(operator) ? maxFilterValues(field) : undefined
  const full = max !== undefined && max > 1 && active.length >= max
  const references = field.type === 'reference' || field.type === 'person'
  // The current user is named through the token when the filter names the user by it, or names only the token.
  const writtenValue = (value: string) => {
    if (!references || value !== me) return value
    const named = condition !== undefined && condition.values.includes(ME_TOKEN) && !condition.values.includes(value)
    return named || (allowed !== null && !allowed.has(value) && allowed.has(ME_TOKEN)) ? ME_TOKEN : value
  }
  const canToggle = (value: string) => operator !== null && (allowed === null || allowed.has(writtenValue(value))) && (!full || active.includes(value))
  const toggle = (value: string) => {
    if (operator === null || !canToggle(value)) return
    if (SET_OPERATORS.has(operator)) {
      if (max === 1 && !active.includes(value)) writer.put({field: fieldId, operator, values: [writtenValue(value)]}, condition)
      else writer.toggle(fieldId, writtenValue(value), operator)
      return
    }
    if (condition !== undefined && active.includes(value)) writer.remove(condition)
    else writer.put({field: fieldId, operator, values: [value]})
  }

  if (listed.length === 0 && withoutValue === 0) {
    return <p className={cn('body-sm text-muted-foreground', className)}>{l.empty}</p>
  }

  return (
    <ul aria-label={field.label} data-slot="collection-breakdown" className={cn('flex flex-col', collection.state.density === 'compact' ? 'gap-0' : 'gap-1', className)}>
      {listed.map(bucket => {
        const pressed = active.includes(bucket.value)
        return (
          <li key={bucket.value}>
            <button
              type="button"
              aria-pressed={pressed}
              disabled={!canToggle(bucket.value)}
              onClick={() => toggle(bucket.value)}
              className="group flex w-full cursor-pointer flex-col gap-1 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-accent/60 disabled:cursor-default"
            >
              <span className="flex items-baseline justify-between gap-3 body-sm">
                <span className="min-w-0 truncate text-foreground group-aria-pressed:font-medium">{bucket.label}</span>
                <span className="tabular-nums text-muted-foreground">{formatNumber(bucket.count, {locale})}</span>
              </span>
              <Bar share={bucket.count / largest} tone={bucket.tone} />
            </button>
          </li>
        )
      })}
      {withoutValue > 0 && (
        <li data-slot="no-value" className="flex flex-col gap-1 px-2 py-1.5">
          <span className="flex items-baseline justify-between gap-3 body-sm">
            <span className="min-w-0 truncate text-muted-foreground">{l.noValue}</span>
            <span className="tabular-nums text-muted-foreground">{formatNumber(withoutValue, {locale})}</span>
          </span>
          <Bar share={withoutValue / largest} />
        </li>
      )}
    </ul>
  )
}

function Bar({share, tone = 'neutral'}: {share: number; tone?: Tone}) {
  return (
    <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-surface-2">
      {/* The share is data and has no class of its own. */}
      <span className={cn('block h-full rounded-full', BAR_TONE[tone])} style={{width: `${Math.round(share * 100)}%`}} />
    </span>
  )
}
