// Filtering and searching rows in the client. A server that answers a
// snapshot itself implements the same semantics in its query.

import {ME_TOKEN} from './collection'
import type {FilterCondition} from './collection'
import {datePresetId, isFilterValid} from './collection-state'
import {resolveDateRangePreset, type WeekStart} from './date-presets'
import {zonedDayOf} from './datetime'
import {displayTimeZoneOf, fieldFilesOf, formatFieldText, richTextValueText} from './field-format'
import {getFieldReference, getFieldValue, isSearchableField} from './fields'
import type {FieldDefinition, FieldType} from './fields'

export interface ApplyFiltersOptions {
  /** The day preset tokens such as `@thisWeek` are resolved against. Default: now. */
  today?: Date
  /** First day of the week for the week presets (0 Sunday … 6 Saturday). Default Monday. */
  weekStartsOn?: WeekStart
  /** Id of the current user: what `ME_TOKEN` stands for on `person` and `reference` fields. Without it the token names nobody. */
  me?: string
  /** The user's time zone: whose days a `datetime` field without a `timeZone` of its own is filtered by. Default: the runtime's. */
  timeZone?: string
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

/** Where a type reads emptiness from what it shows: rich text without plain text, a list without a file. */
const EMPTY_TESTS: Partial<Record<FieldType, ValueTest>> = {
  richText: value => richTextValueText(value) === '',
  files: value => fieldFilesOf(value).length === 0,
}

/** `values` with `ME_TOKEN` replaced by the id of the current user; without a user the token is left out. */
function withMe(values: readonly string[], me: string | undefined): string[] {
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

/** The day of a `date` value: its first ten characters, so a time part does not count. */
const dateDay = (value: unknown) => (typeof value === 'string' && value !== '' ? value.slice(0, 10) : null)

function dateTest(condition: FilterCondition, options: ApplyFiltersOptions, day: (value: unknown) => string | null = dateDay): ValueTest | null {
  const ranges = dateRanges(condition, options)
  if (ranges === null || ranges.length === 0) return null
  const first = ranges[0]!
  const last = ranges[ranges.length - 1]!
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
    case 'lte':
      return value => {
        const date = day(value)
        return date !== null && date <= first.to
      }
    case 'gte':
      return value => {
        const date = day(value)
        return date !== null && date >= first.from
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
    if (references) {
      const reference = getFieldReference(value)
      return reference === null ? [] : [reference.id]
    }
    if (Array.isArray(value)) return value.filter(entry => entry != null).map(String)
    return value == null ? [] : [String(value)]
  }
  if (condition.operator === 'all') {
    return value => {
      const held = new Set(carried(value))
      return [...wanted].every(entry => held.has(entry))
    }
  }
  const matches: ValueTest = value => carried(value).some(entry => wanted.has(entry))
  return condition.operator === 'in' ? matches : value => !matches(value)
}

/** The test one condition puts on a field's value, or `null` when it cannot be evaluated. */
function valueTest(type: FieldType, condition: FilterCondition, options: ApplyFiltersOptions): ValueTest | null {
  const {operator, values} = condition
  const empty = EMPTY_TESTS[type] ?? isEmptyValue
  if (operator === 'empty') return empty
  if (operator === 'notEmpty') return value => !empty(value)
  switch (type) {
    case 'text':
    case 'richText': {
      const needle = values[0].toLowerCase()
      const plain = type === 'richText' ? richTextValueText : (value: unknown) => (value == null ? '' : String(value))
      const text = (value: unknown) => plain(value).toLowerCase()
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
    case 'datetime':
      return dateTest(condition, options, value => zonedDayOf(value, options.timeZone))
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
    case 'files':
    case 'color':
      return null
  }
}

/**
 * The rows that meet every condition. Per field type:
 *
 * - `text`: `contains`, `notContains` and `eq` ignore case. `richText`: the
 *   same on its plain text (`richTextPlainText`), not on the Markdown.
 * - numeric types compare numbers; `between` includes both bounds. A row
 *   without a number meets `neq` only.
 * - `date`, `month`, `time` compare the ISO strings; `between` includes both
 *   bounds. A date value `@<presetId>` stands for the range of that default
 *   preset: `eq` and `between` take the days within it, `lt` the days before
 *   its start, `gt` the days after its end, `lte` the days up to its end and
 *   `gte` the days from its start on. `lte` and `gte` include the day or the
 *   period they name, `lt` and `gt` leave it out.
 * - `datetime`: as `date`, on the day the instant falls on in the field's
 *   display zone (`timeZone` of the field, else of the options).
 * - `select`, `reference`, `person`: `in` and `notIn` on the option value or
 *   the id of the one record the value holds. `multiSelect`: `in` needs at
 *   least one of the values, `all` every one of them, `notIn` none. On `reference` and `person` the value `ME_TOKEN`
 *   stands for the id in the option `me`; without that option it names nobody.
 * - `boolean`: `is` with `true` or `false`; a missing value counts as false.
 * - `empty`, `notEmpty`: `null`, `undefined`, `''`, an empty array, a date
 *   range with neither end; rich text without plain text, a `files` value
 *   without a file.
 *
 * A condition that `isFilterValid` rejects is ignored. Without a condition
 * that applies, the result is the list as given.
 */
export function applyFilters<Row>(
  rows: readonly Row[],
  fields: readonly FieldDefinition<Row>[],
  filters: readonly FilterCondition[],
  options: ApplyFiltersOptions = {},
): Row[] {
  const tests: ((row: Row) => boolean)[] = []
  for (const condition of filters) {
    const field = fields.find(candidate => candidate.id === condition.field)
    if (field === undefined || !isFilterValid(condition, field)) continue
    const test = valueTest(field.type, condition, {...options, timeZone: displayTimeZoneOf(field, options.timeZone)})
    if (test !== null) tests.push(row => test(getFieldValue(field, row)))
  }
  if (tests.length === 0) return rows as Row[]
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

const PRESET_OPERATORS = new Set<FilterCondition['operator']>(['eq', 'between', 'lt', 'lte', 'gt', 'gte'])

/**
 * The conditions with their tokens replaced by plain values, for a server
 * that queries a database: `ME_TOKEN` becomes the id in `me`, a date preset
 * such as `@thisWeek` becomes its days relative to `today`. The result means
 * what `applyFilters` does with the same options: `eq` and `between` on a
 * preset become `between` its first and last day (`eq` for a single day),
 * `lt` and `gte` the day it starts, `gt` and `lte` the day it ends. A condition is returned as it
 * is when it holds no token, when `me` is missing or the preset is unknown. On a `datetime` field the days stay days:
 * each stands for the whole day in the field's display zone, and `dayStartInstant` gives the instant it begins.
 */
export function resolveFilterTokens(filters: readonly FilterCondition[], options: ResolveFilterTokensOptions = {}): FilterCondition[] {
  const types = options.fields ? new Map(options.fields.map(field => [field.id, field.type])) : null
  return filters.map((condition): FilterCondition => {
    const type = types?.get(condition.field)
    const {operator, values} = condition
    if (operator === 'in' || operator === 'notIn') {
      const references = types === null || type === 'reference' || type === 'person'
      if (!references || options.me === undefined || !values.includes(ME_TOKEN)) return condition
      return {...condition, values: [...new Set(withMe(values, options.me))]}
    }
    const dates = types === null || type === 'date' || type === 'datetime'
    if (!dates || !PRESET_OPERATORS.has(operator) || !values.some(value => datePresetId(value) !== null)) return condition
    const ranges = dateRanges(condition, options)
    if (ranges === null) return condition
    const first = ranges[0]!
    const last = ranges[ranges.length - 1]!
    if (operator === 'lt' || operator === 'gte') return {...condition, values: [first.from]}
    if (operator === 'gt' || operator === 'lte') return {...condition, values: [first.to]}
    return first.from === last.to
      ? {...condition, operator: 'eq', values: [first.from]}
      : {...condition, operator: 'between', values: [first.from, last.to]}
  })
}

/** The value in its plain form, as a filter value and the address write it. */
function plainTexts<Row>(field: FieldDefinition<Row>, value: unknown): string[] {
  switch (field.type) {
    case 'text':
    case 'color':
    case 'date':
    case 'month':
    case 'time':
      return [String(value)]
    case 'datetime':
      return value instanceof Date ? [value.toISOString()] : [String(value)]
    case 'richText': {
      const text = richTextValueText(value)
      return text === '' ? [] : [text]
    }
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
    case 'person': {
      const reference = getFieldReference(value)
      return reference === null ? [] : [reference.label]
    }
    case 'boolean':
      return []
    case 'files':
      return fieldFilesOf(value).map(file => file.name)
  }
}

/** The fields whose text differs between the plain value and what a cell shows. */
const FORMATTED_TYPES = new Set<FieldType>(['number', 'currency', 'percent', 'duration', 'date', 'datetime', 'month', 'time', 'dateRange'])

/**
 * The texts a search term is looked up in: the value in its plain form
 * (`1234.5`, `2026-05-06`) and, for numbers and dates, the text a cell shows
 * in the locale (`1.234,50 €`, `06.05.2026`).
 */
function searchTexts<Row>(field: FieldDefinition<Row>, value: unknown, options: ApplySearchOptions): string[] {
  if (value == null || value === '') return []
  const texts = plainTexts(field, value)
  if (texts.length > 0 && FORMATTED_TYPES.has(field.type)) texts.push(formatFieldText(field, value, options))
  return texts
}

export interface ApplySearchOptions {
  /** BCP-47 locale for folding case and for the text a number or a date is shown with. */
  locale: string
  /** The user's time zone, in which a `datetime` field without a `timeZone` of its own is shown. Default: the runtime's. */
  timeZone?: string
}

/**
 * The rows in which every whitespace-separated term of `search` occurs,
 * ignoring case, in the text of at least one searchable field: the label of
 * an option or a record, text as it is, the plain text of rich text, the names
 * of files, a number or a date in its plain form and as the table shows it in
 * `locale`. A field is searchable when
 * `isSearchableField` says so; boolean fields have no text. For an empty
 * search the result is the list as given.
 */
export function applySearch<Row>(rows: readonly Row[], fields: readonly FieldDefinition<Row>[], search: string, options: ApplySearchOptions): Row[] {
  const fold = (text: string) => text.toLocaleLowerCase(options.locale)
  const terms = fold(search).split(/\s+/).filter(term => term !== '')
  if (terms.length === 0) return rows as Row[]
  const searchable = fields.filter(isSearchableField)
  return rows.filter(row => {
    // Terms hold no whitespace, so a line break keeps a term from matching across two fields.
    const haystack = fold(searchable.flatMap(field => searchTexts(field, getFieldValue(field, row), options)).join('\n'))
    return terms.every(term => haystack.includes(term))
  })
}
