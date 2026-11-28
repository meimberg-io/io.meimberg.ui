// Filtering and searching rows in the client. A server that answers a
// snapshot itself implements the same semantics in its query.

import type {FilterCondition} from './collection'
import {datePresetId, isFilterValid} from './collection-state'
import {resolveDateRangePreset, type WeekStart} from './date-presets'
import {getFieldValue} from './fields'
import type {FieldDefinition, FieldReference, FieldType} from './fields'

export interface ApplyFiltersOptions {
  /** The day preset tokens such as `@thisWeek` are resolved against. Default: now. */
  today?: Date
  /** First day of the week for the week presets (0 Sunday … 6 Saturday). Default Monday. */
  weekStartsOn?: WeekStart
}

type ValueTest = (value: unknown) => boolean

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Empty: `null`, `undefined`, `''`, `NaN`, an empty array, a date range with neither end. */
function isEmptyValue(value: unknown): boolean {
  if (value == null || value === '') return true
  if (typeof value === 'number') return Number.isNaN(value)
  if (Array.isArray(value)) return value.length === 0
  if (isRecord(value) && 'from' in value && 'to' in value) return value.from == null && value.to == null
  return false
}

/** The references a `reference` or `person` value holds; a list of references is read as well. */
export function fieldReferences(value: unknown): FieldReference[] {
  const candidates = Array.isArray(value) ? value : [value]
  return candidates.filter((entry): entry is FieldReference => isRecord(entry) && typeof entry.id === 'string')
}

function compare<T extends number | string>(operator: FilterCondition['operator'], value: T, bounds: T[]): boolean {
  switch (operator) {
    case 'eq':
      return value === bounds[0]
    case 'neq':
      return value !== bounds[0]
    case 'lt':
      return value < bounds[0]
    case 'lte':
      return value <= bounds[0]
    case 'gt':
      return value > bounds[0]
    case 'gte':
      return value >= bounds[0]
    case 'between':
      return value >= bounds[0] && value <= bounds[1]
    default:
      return false
  }
}

function dateTest(condition: FilterCondition, options: ApplyFiltersOptions): ValueTest | null {
  const today = options.today ?? new Date()
  const ranges = condition.values.map(value => {
    const preset = datePresetId(value)
    if (preset === null) return {from: value, to: value}
    const range = resolveDateRangePreset(preset, today, options.weekStartsOn)
    return range?.from != null && range.to != null ? {from: range.from, to: range.to} : null
  })
  if (ranges.some(range => range === null)) return null
  const first = ranges[0]!
  const last = ranges[ranges.length - 1]!
  const day = (value: unknown) => (typeof value === 'string' && value !== '' ? value.slice(0, 10) : null)
  switch (condition.operator) {
    case 'lt':
      return value => {
        const date = day(value)
        return date !== null && date < first.from
      }
    case 'gt':
      return value => {
        const date = day(value)
        return date !== null && date > first.to
      }
    case 'eq':
    case 'between':
      return value => {
        const date = day(value)
        return date !== null && date >= first.from && date <= last.to
      }
    default:
      return null
  }
}

function membershipTest(type: FieldType, condition: FilterCondition): ValueTest {
  const wanted = new Set(condition.values)
  const carried = (value: unknown): string[] => {
    if (type === 'reference' || type === 'person') return fieldReferences(value).map(reference => reference.id)
    if (Array.isArray(value)) return value.filter(entry => entry != null).map(String)
    return value == null ? [] : [String(value)]
  }
  const matches: ValueTest = value => carried(value).some(entry => wanted.has(entry))
  return condition.operator === 'in' ? matches : value => !matches(value)
}

/** The test one condition puts on a field's value, or `null` when it cannot be evaluated. */
function valueTest(type: FieldType, condition: FilterCondition, options: ApplyFiltersOptions): ValueTest | null {
  const {operator, values} = condition
  if (operator === 'empty') return isEmptyValue
  if (operator === 'notEmpty') return value => !isEmptyValue(value)
  switch (type) {
    case 'text': {
      const needle = values[0].toLowerCase()
      const text = (value: unknown) => (value == null ? '' : String(value)).toLowerCase()
      if (operator === 'contains') return value => text(value).includes(needle)
      if (operator === 'notContains') return value => !text(value).includes(needle)
      return value => text(value) === needle
    }
    case 'number':
    case 'currency':
    case 'percent':
    case 'duration': {
      const bounds = values.map(Number)
      return value => (typeof value === 'number' && !Number.isNaN(value) ? compare(operator, value, bounds) : operator === 'neq')
    }
    case 'date':
      return dateTest(condition, options)
    case 'month':
      return value => typeof value === 'string' && value !== '' && compare(operator, value, values)
    case 'time':
      return value => typeof value === 'string' && value !== '' && compare(operator, value.slice(0, 5), values)
    case 'select':
    case 'multiSelect':
    case 'reference':
    case 'person':
      return membershipTest(type, condition)
    case 'boolean': {
      const wanted = values[0] === 'true'
      return value => (value === true) === wanted
    }
    case 'dateRange':
      return null
  }
}

/**
 * The rows that meet every condition. Per field type:
 *
 * - `text`: `contains`, `notContains` and `eq` ignore case.
 * - numeric types compare numbers; `between` includes both bounds. A row
 *   without a number meets `neq` only.
 * - `date`, `month`, `time` compare the ISO strings; `between` includes both
 *   bounds. A date value `@<presetId>` stands for the range of that default
 *   preset: `eq` and `between` take the days within it, `lt` the days before
 *   its start, `gt` the days after its end.
 * - `select`, `reference`, `person`: `in` and `notIn` on the option value or
 *   the reference id. `multiSelect`: `in` needs at least one of the values.
 * - `boolean`: `is` with `true` or `false`; a missing value counts as false.
 * - `empty`, `notEmpty`: `null`, `undefined`, `''`, an empty array, a date
 *   range with neither end.
 *
 * A condition that `isFilterValid` rejects or that names an unknown preset is ignored.
 */
export function applyFilters<Row>(
  rows: Row[],
  fields: FieldDefinition<Row>[],
  filters: FilterCondition[],
  options: ApplyFiltersOptions = {},
): Row[] {
  const tests: ((row: Row) => boolean)[] = []
  for (const condition of filters) {
    const field = fields.find(candidate => candidate.id === condition.field)
    if (field === undefined || !isFilterValid(condition, field)) continue
    const test = valueTest(field.type, condition, options)
    if (test !== null) tests.push(row => test(getFieldValue(field, row)))
  }
  if (tests.length === 0) return rows
  return rows.filter(row => tests.every(test => test(row)))
}

/** The texts a search term is looked up in: what the field shows, numbers and dates in their plain value form. */
function searchTexts<Row>(field: FieldDefinition<Row>, value: unknown): string[] {
  if (value == null || value === '') return []
  switch (field.type) {
    case 'text':
    case 'date':
    case 'month':
    case 'time':
      return [String(value)]
    case 'number':
    case 'currency':
    case 'percent':
    case 'duration':
      return typeof value === 'number' && !Number.isNaN(value) ? [String(value)] : []
    case 'dateRange':
      return isRecord(value) ? [value.from, value.to].filter((end): end is string => typeof end === 'string') : []
    case 'select':
    case 'multiSelect':
      return (Array.isArray(value) ? value : [value])
        .filter(entry => entry != null)
        .map(entry => field.options.find(option => option.value === String(entry))?.label ?? String(entry))
    case 'reference':
    case 'person':
      return fieldReferences(value).map(reference => reference.label)
    case 'boolean':
      return []
  }
}

export interface ApplySearchOptions {
  /** BCP-47 locale for folding case. */
  locale: string
}

/**
 * The rows in which every whitespace-separated term of `search` occurs,
 * ignoring case, in the text of at least one searchable field. A field is
 * searchable unless `filterable` is `false`; boolean fields have no text.
 */
export function applySearch<Row>(rows: Row[], fields: FieldDefinition<Row>[], search: string, options: ApplySearchOptions): Row[] {
  const fold = (text: string) => text.toLocaleLowerCase(options.locale)
  const terms = fold(search).split(/\s+/).filter(term => term !== '')
  if (terms.length === 0) return rows
  const searchable = fields.filter(field => field.filterable !== false)
  return rows.filter(row => {
    // Terms hold no whitespace, so a line break keeps a term from matching across two fields.
    const haystack = fold(searchable.flatMap(field => searchTexts(field, getFieldValue(field, row))).join('\n'))
    return terms.every(term => haystack.includes(term))
  })
}
