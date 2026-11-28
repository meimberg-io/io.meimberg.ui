// Filtering and searching rows in the client. A server that answers a
// snapshot itself implements the same semantics in its query.

import {ME_TOKEN} from './collection'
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
  /** Id of the current user: what `ME_TOKEN` stands for on `person` and `reference` fields. Without it the token names nobody. */
  me?: string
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

/** `values` with `ME_TOKEN` replaced by the id of the current user; without a user the token is left out. */
function withMe(values: string[], me: string | undefined): string[] {
  return values.flatMap(value => (value !== ME_TOKEN ? [value] : me === undefined ? [] : [me]))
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

interface DayRange {
  from: string
  to: string
}

/** The days each value of a date condition stands for, or `null` when one of them names an unknown preset. */
function dateRanges(condition: FilterCondition, options: ApplyFiltersOptions): DayRange[] | null {
  const today = options.today ?? new Date()
  const ranges: DayRange[] = []
  for (const value of condition.values) {
    const preset = datePresetId(value)
    if (preset === null) {
      ranges.push({from: value, to: value})
      continue
    }
    const range = resolveDateRangePreset(preset, today, options.weekStartsOn)
    if (range?.from == null || range.to == null) return null
    ranges.push({from: range.from, to: range.to})
  }
  return ranges
}

function dateTest(condition: FilterCondition, options: ApplyFiltersOptions): ValueTest | null {
  const ranges = dateRanges(condition, options)
  if (ranges === null || ranges.length === 0) return null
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

function membershipTest(type: FieldType, condition: FilterCondition, options: ApplyFiltersOptions): ValueTest {
  const references = type === 'reference' || type === 'person'
  const wanted = new Set(references ? withMe(condition.values, options.me) : condition.values)
  const carried = (value: unknown): string[] => {
    if (references) return fieldReferences(value).map(reference => reference.id)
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
      return membershipTest(type, condition, options)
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
 *   On `reference` and `person` the value `ME_TOKEN` stands for the id in the
 *   option `me`; without that option it names nobody.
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

export interface ResolveFilterTokensOptions extends ApplyFiltersOptions {
  /**
   * The collection's fields, of any row type. With them `ME_TOKEN` is resolved
   * on `person` and `reference` fields only and presets on `date` fields
   * only; without them the operator decides (`in`, `notIn` for the user, the
   * comparisons for presets).
   */
  fields?: readonly FieldDefinition<never>[]
}

const PRESET_OPERATORS = new Set<FilterCondition['operator']>(['eq', 'between', 'lt', 'gt'])

/**
 * The conditions with their tokens replaced by plain values, for a server
 * that queries a database: `ME_TOKEN` becomes the id in `me`, a date preset
 * such as `@thisWeek` becomes its days relative to `today`. The result means
 * what `applyFilters` does with the same options: `eq` and `between` on a
 * preset become `between` its first and last day (`eq` for a single day),
 * `lt` the day it starts, `gt` the day it ends. A condition is returned as it
 * is when it holds no token, when `me` is missing or the preset is unknown.
 */
export function resolveFilterTokens(filters: FilterCondition[], options: ResolveFilterTokensOptions = {}): FilterCondition[] {
  const types = options.fields ? new Map(options.fields.map(field => [field.id, field.type])) : null
  return filters.map((condition): FilterCondition => {
    const type = types?.get(condition.field)
    const {operator, values} = condition
    if (operator === 'in' || operator === 'notIn') {
      const references = types === null || type === 'reference' || type === 'person'
      if (!references || options.me === undefined || !values.includes(ME_TOKEN)) return condition
      return {...condition, values: [...new Set(withMe(values, options.me))]}
    }
    const dates = types === null || type === 'date'
    if (!dates || !PRESET_OPERATORS.has(operator) || !values.some(value => datePresetId(value) !== null)) return condition
    const ranges = dateRanges(condition, options)
    if (ranges === null) return condition
    const first = ranges[0]!
    const last = ranges[ranges.length - 1]!
    if (operator === 'lt') return {...condition, values: [first.from]}
    if (operator === 'gt') return {...condition, values: [first.to]}
    return first.from === last.to
      ? {...condition, operator: 'eq', values: [first.from]}
      : {...condition, operator: 'between', values: [first.from, last.to]}
  })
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
