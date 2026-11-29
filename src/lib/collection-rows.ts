// Sorting, grouping, aggregating and paging the rows of a collection. Pure
// functions: the table and the collection hook order rows with them in the
// client, and a server that answers a snapshot itself uses the same ones, so
// order, group keys, labels and sums agree on both sides. `orderRows` is the
// whole way from a state to the order a list shows, e.g. for the paging of a
// record page on the server.

import {addDays, addWeeks, endOfWeek, format, startOfWeek} from 'date-fns'
import type {CollectionSort, CollectionState} from './collection'
import {applyFilters, applySearch} from './collection-filter'
import type {WeekStart} from './date-presets'
import {formatDateValue, formatMonthValue, parseInstant, zonedDayOf} from './datetime'
import {displayTimeZoneOf, fieldFilesOf, formatFieldText, richTextValueText, type FieldFormatLabels, type FieldFormatOptions} from './field-format'
import {aggregateField, dateGroupByOf, getFieldReference, getFieldValue, hasAggregate} from './fields'
import type {FieldDateRange, FieldDefinition} from './fields'

/** What a row is ordered by in one field; `undefined` for a missing value, which sorts last. */
export type SortValue = number | string | undefined

const collators = new Map<string, Intl.Collator>()

function collatorOf(locale: string): Intl.Collator {
  let collator = collators.get(locale)
  if (collator === undefined) {
    collator = new Intl.Collator(locale)
    collators.set(locale, collator)
  }
  return collator
}

function dateMillis(value: string): number | undefined {
  const millis = Date.parse(value)
  return Number.isNaN(millis) ? undefined : millis
}

function timeMinutes(value: string): number | undefined {
  const match = /^(\d{2}):(\d{2})/.exec(value)
  return match ? Number(match[1]) * 60 + Number(match[2]) : undefined
}

function optionIndex<Row>(field: FieldDefinition<Row>, value: unknown): number | undefined {
  if (field.type !== 'select' && field.type !== 'multiSelect') return undefined
  const index = field.options.findIndex(option => option.value === value)
  return index === -1 ? undefined : index
}

/**
 * The value a field is ordered by: numbers numerically, text by label, rich text by its plain text, dates
 * chronologically, select by option order, a record by its label, files by their number. A date may carry a time
 * part; it then orders within its day. A `datetime` orders by its instant, whatever offset it is written with.
 */
export function getSortValue<Row>(field: FieldDefinition<Row>, value: unknown): SortValue {
  if (value == null) return undefined
  switch (field.type) {
    case 'text':
      return value === '' ? undefined : String(value)
    case 'richText': {
      const text = richTextValueText(value)
      return text === '' ? undefined : text
    }
    case 'files': {
      const count = fieldFilesOf(value).length
      return count === 0 ? undefined : count
    }
    case 'number':
    case 'currency':
    case 'percent':
    case 'duration':
      return typeof value === 'number' && !Number.isNaN(value) ? value : undefined
    case 'date':
      return typeof value === 'string' ? dateMillis(value) : undefined
    case 'datetime':
      return parseInstant(value)?.getTime()
    case 'month':
      return typeof value === 'string' ? dateMillis(`${value}-01`) : undefined
    case 'time':
      return typeof value === 'string' ? timeMinutes(value) : undefined
    case 'dateRange': {
      const from = (value as FieldDateRange).from
      return from ? dateMillis(from) : undefined
    }
    case 'select':
      return optionIndex(field, value)
    case 'multiSelect': {
      const indexes = (Array.isArray(value) ? value : [])
        .map(entry => optionIndex(field, entry))
        .filter((index): index is number => index !== undefined)
      return indexes.length === 0 ? undefined : Math.min(...indexes)
    }
    case 'reference':
    case 'person':
      return getFieldReference(value)?.label
    case 'boolean':
      return value === true ? 1 : value === false ? 0 : undefined
  }
}

/** Ascending comparison of two sort values; a missing value comes after every other. */
export function compareSortValues(a: SortValue, b: SortValue, collator: Intl.Collator): number {
  if (a === undefined && b === undefined) return 0
  if (a === undefined) return 1
  if (b === undefined) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return collator.compare(String(a), String(b))
}

export interface SortRowsOptions {
  /** BCP-47 locale text is collated with. */
  locale: string
}

/**
 * `rows` in the order of `sort`, as the table orders them: stable, missing
 * values last in both directions. Entries for unknown fields and for fields
 * that are not sortable are skipped.
 */
export function sortRows<Row>(
  rows: readonly Row[],
  fields: readonly FieldDefinition<Row>[],
  sort: readonly CollectionSort[],
  options: SortRowsOptions,
): Row[] {
  const collator = collatorOf(options.locale)
  const byId = new Map(fields.map(field => [field.id, field]))
  const keys = sort
    .map(entry => ({field: byId.get(entry.field), sign: entry.direction === 'desc' ? -1 : 1}))
    .filter((key): key is {field: FieldDefinition<Row>; sign: number} => key.field !== undefined && key.field.sortable !== false)
  if (keys.length === 0) return [...rows]
  const decorated = rows.map((row, index) => ({
    row,
    index,
    values: keys.map(key => getSortValue(key.field, getFieldValue(key.field, row))),
  }))
  decorated.sort((a, b) => {
    for (let position = 0; position < keys.length; position += 1) {
      const first = a.values[position]
      const second = b.values[position]
      if (first === undefined || second === undefined) {
        if (first === second) continue
        return first === undefined ? 1 : -1
      }
      const result = compareSortValues(first, second, collator)
      if (result !== 0) return keys[position]!.sign * result
    }
    return a.index - b.index
  })
  return decorated.map(entry => entry.row)
}

/** Group key of rows without a value in the grouping field. */
export const NO_GROUP_KEY = ''

/** The group keys of a date field with `groupBy: 'due'`, in the order of time. */
export const DUE_GROUP_KEYS = ['overdue', 'today', 'thisWeek', 'nextWeek', 'later'] as const

export type DueGroupKey = (typeof DUE_GROUP_KEYS)[number]

/**
 * The group keys of a date field with `groupBy: 'age'`, in the order of time: before this week, earlier this week,
 * yesterday, today. A date after today counts as today.
 */
export const AGE_GROUP_KEYS = ['older', 'thisWeek', 'yesterday', 'today'] as const

export type AgeGroupKey = (typeof AGE_GROUP_KEYS)[number]

export interface GroupKeyOptions {
  /** The day `due` and `age` groups are formed against. Default: now. */
  today?: Date
  /** First day of the week for `week`, `due` and `age` groups (0 Sunday … 6 Saturday). Default Monday. */
  weekStartsOn?: WeekStart
  /** The user's time zone: whose days a `datetime` field without a `timeZone` of its own groups by. Default: the runtime's. */
  timeZone?: string
}

const ISO_DAY = 'yyyy-MM-dd'
const ISO_DAY_PREFIX = /^\d{4}-\d{2}-\d{2}/

function parseDay(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * Reads the group key of a row for one grouping field. The bounds of the
 * `due` groups are worked out once, so the reader is cheap per row.
 */
export function groupKeyReader<Row>(field: FieldDefinition<Row>, options: GroupKeyOptions = {}): (row: Row) => string {
  const groupBy = dateGroupByOf(field)
  const weekStartsOn = options.weekStartsOn ?? 1
  let dateKey: ((day: string, date: Date) => string) | null = null
  if (groupBy === 'week') dateKey = (_, date) => format(startOfWeek(date, {weekStartsOn}), ISO_DAY)
  else if (groupBy === 'month') dateKey = day => day.slice(0, 7)
  else if (groupBy === 'due') {
    const now = options.today ?? new Date()
    const today = format(now, ISO_DAY)
    const endOfThisWeek = format(endOfWeek(now, {weekStartsOn}), ISO_DAY)
    const endOfNextWeek = format(endOfWeek(addWeeks(now, 1), {weekStartsOn}), ISO_DAY)
    dateKey = day => {
      if (day < today) return 'overdue'
      if (day === today) return 'today'
      if (day <= endOfThisWeek) return 'thisWeek'
      return day <= endOfNextWeek ? 'nextWeek' : 'later'
    }
  } else if (groupBy === 'age') {
    const now = options.today ?? new Date()
    const today = format(now, ISO_DAY)
    const yesterday = format(addDays(now, -1), ISO_DAY)
    const startOfThisWeek = format(startOfWeek(now, {weekStartsOn}), ISO_DAY)
    dateKey = day => {
      if (day >= today) return 'today'
      if (day === yesterday) return 'yesterday'
      return day >= startOfThisWeek ? 'thisWeek' : 'older'
    }
  }
  const timeZone = displayTimeZoneOf(field, options.timeZone)
  return row => {
    const value = getFieldValue(field, row)
    if (value == null || value === '' || (typeof value === 'number' && Number.isNaN(value))) return NO_GROUP_KEY
    if (field.type === 'reference' || field.type === 'person') return getFieldReference(value)?.id ?? NO_GROUP_KEY
    if (field.type === 'datetime') {
      const day = zonedDayOf(value, timeZone)
      if (day === null) return NO_GROUP_KEY
      return dateKey === null ? day : dateKey(day, parseDay(day)!)
    }
    if (field.type === 'dateRange') return (value as {from: string | null}).from ?? NO_GROUP_KEY
    // Rich text groups by what it reads: two values that differ only in their marks share a group.
    if (field.type === 'richText') return richTextValueText(value) || NO_GROUP_KEY
    const text = String(value)
    // A date may carry a time part, as the filter reads it: its group is its day.
    if (groupBy === 'day') return ISO_DAY_PREFIX.test(text) ? text.slice(0, 10) : text
    if (dateKey !== null) {
      const date = parseDay(text)
      if (date !== null) return dateKey(format(date, ISO_DAY), date)
    }
    return text
  }
}

/**
 * The group key of a row: the option value, the reference id, `true` or
 * `false`, the plain text of rich text, the value as text; `NO_GROUP_KEY` when the value is missing. A
 * `date` field gives the day (`YYYY-MM-DD`), with `groupBy` the first day of
 * the week (`YYYY-MM-DD`), the month (`YYYY-MM`), one of `DUE_GROUP_KEYS` or one of `AGE_GROUP_KEYS`. A
 * `datetime` field gives the same keys for the day its instant falls on in the
 * display zone; a value that is no instant has none.
 */
export function getGroupKey<Row>(field: FieldDefinition<Row>, row: Row, options?: GroupKeyOptions): string {
  return groupKeyReader(field, options)(row)
}

/** The words a group header needs beyond the values of the field. */
export interface GroupRowsLabels {
  /** Group of the rows without a value. */
  noValue: string
  dueOverdue: string
  dueToday: string
  dueThisWeek: string
  dueNextWeek: string
  dueLater: string
  /** Group of the rows without a date in a `due` or an `age` grouping. */
  dueNone: string
  /** Groups of a date field grouped by `age`. */
  ageToday: string
  ageYesterday: string
  /** Earlier this week, before yesterday. */
  ageThisWeek: string
  /** Before this week. */
  ageOlder: string
}

export const defaultGroupRowsLabels: GroupRowsLabels = {
  noValue: 'No value',
  dueOverdue: 'Overdue',
  dueToday: 'Today',
  dueThisWeek: 'This week',
  dueNextWeek: 'Next week',
  dueLater: 'Later',
  dueNone: 'No date',
  ageToday: 'Today',
  ageYesterday: 'Yesterday',
  ageThisWeek: 'This week',
  ageOlder: 'Older',
}

const DUE_LABEL_KEYS: Record<DueGroupKey, keyof GroupRowsLabels> = {
  overdue: 'dueOverdue',
  today: 'dueToday',
  thisWeek: 'dueThisWeek',
  nextWeek: 'dueNextWeek',
  later: 'dueLater',
}

const AGE_LABEL_KEYS: Record<AgeGroupKey, keyof GroupRowsLabels> = {
  older: 'ageOlder',
  thisWeek: 'ageThisWeek',
  yesterday: 'ageYesterday',
  today: 'ageToday',
}

export interface GroupLabelOptions extends FieldFormatOptions {
  /** Default: English. */
  labels?: Partial<GroupRowsLabels & FieldFormatLabels>
}

/**
 * The label of the group `key`: the label of a `due` or `age` group, a week as its
 * first and last day, a month by name, else the text of the value the first
 * of `rows` holds. Without a value, and for a group without rows, the label
 * for "no value".
 */
export function formatGroupLabel<Row>(field: FieldDefinition<Row>, key: string, rows: readonly Row[], options: GroupLabelOptions): string {
  const label = (name: keyof GroupRowsLabels) => options.labels?.[name] ?? defaultGroupRowsLabels[name]
  const groupBy = dateGroupByOf(field)
  if (key === NO_GROUP_KEY) return label(groupBy === 'due' || groupBy === 'age' ? 'dueNone' : 'noValue')
  if (groupBy === 'due' && Object.hasOwn(DUE_LABEL_KEYS, key)) return label(DUE_LABEL_KEYS[key as DueGroupKey])
  if (groupBy === 'age' && Object.hasOwn(AGE_LABEL_KEYS, key)) return label(AGE_LABEL_KEYS[key as AgeGroupKey])
  if (groupBy === 'week') {
    const first = parseDay(key)
    if (first !== null) return `${formatDateValue(key, options.locale)} – ${formatDateValue(format(addDays(first, 6), ISO_DAY), options.locale)}`
  }
  if (groupBy === 'month' && /^\d{4}-\d{2}$/.test(key)) return formatMonthValue(key, options.locale)
  if (field.type === 'datetime' && ISO_DAY_PREFIX.test(key)) return formatDateValue(key, options.locale)
  if (rows.length === 0) return label('noValue')
  return formatFieldText(field, getFieldValue(field, rows[0]!), options)
}

/** The aggregate of every field that has one, by field id. */
export function aggregateRows<Row>(rows: readonly Row[], fields: readonly FieldDefinition<Row>[]): Record<string, number | null> {
  const result: Record<string, number | null> = {}
  for (const field of fields) {
    if (hasAggregate(field)) result[field.id] = aggregateField(field, rows as Row[])
  }
  return result
}

export interface GroupRowsOptions extends GroupKeyOptions, GroupLabelOptions {
  /** Order of the groups; pass the direction the grouping field is sorted by. Default `asc`. */
  direction?: 'asc' | 'desc'
}

export interface RowGroup<Row> {
  key: string
  label: string
  rows: Row[]
  count: number
  /** The aggregate of every field of `fields` that has one, by field id. */
  aggregates: Record<string, number | null>
}

/**
 * Splits `rows` into the groups of the field `grouping`, keeping the order of
 * the rows inside each group. Groups follow the order of the field's values:
 * option order, text by label, numbers and dates ascending, the `due` groups
 * from overdue to later, the `age` groups from older to today. Rows without a value form the last group in both
 * directions, the first with `noValueGroup: 'first'` at the field. An unknown
 * field and `null` give no groups.
 */
export function groupRows<Row>(
  rows: readonly Row[],
  fields: readonly FieldDefinition<Row>[],
  grouping: string | null,
  options: GroupRowsOptions,
): RowGroup<Row>[] {
  const field = grouping === null ? undefined : fields.find(candidate => candidate.id === grouping)
  if (field === undefined) return []
  const readKey = groupKeyReader(field, options)
  const buckets = new Map<string, Row[]>()
  for (const row of rows) {
    const key = readKey(row)
    const bucket = buckets.get(key)
    if (bucket) bucket.push(row)
    else buckets.set(key, [row])
  }
  const collator = collatorOf(options.locale)
  const sign = options.direction === 'desc' ? -1 : 1
  const groupBy = dateGroupByOf(field)
  const dueIndex = (key: string) => DUE_GROUP_KEYS.indexOf(key as DueGroupKey)
  const ageIndex = (key: string) => AGE_GROUP_KEYS.indexOf(key as AgeGroupKey)
  const sortValue = (key: string) => getSortValue(field, getFieldValue(field, buckets.get(key)![0]!))
  const noValueSign = field.noValueGroup === 'first' ? -1 : 1
  const keys = [...buckets.keys()].sort((a, b) => {
    if (a === NO_GROUP_KEY || b === NO_GROUP_KEY) return a === b ? 0 : a === NO_GROUP_KEY ? noValueSign : -noValueSign
    if (groupBy === 'due') return sign * (dueIndex(a) - dueIndex(b))
    if (groupBy === 'age') return sign * (ageIndex(a) - ageIndex(b))
    // Week and month keys, and the day keys of a `datetime`, are ISO strings: their text order is the order of time.
    if (groupBy === 'week' || groupBy === 'month' || field.type === 'datetime') return sign * (a < b ? -1 : a > b ? 1 : 0)
    return sign * compareSortValues(sortValue(a), sortValue(b), collator)
  })
  return keys.map(key => {
    const groupRowsOf = buckets.get(key)!
    return {
      key,
      label: formatGroupLabel(field, key, groupRowsOf, options),
      rows: groupRowsOf,
      count: groupRowsOf.length,
      aggregates: aggregateRows(groupRowsOf, fields),
    }
  })
}

/** The number of pages `total` rows fill; at least 1. A page size below 1 gives one page. */
export function pageCountOf(total: number, pageSize: number | undefined): number {
  if (pageSize === undefined || !Number.isFinite(pageSize) || pageSize < 1) return 1
  return Math.max(1, Math.ceil(total / Math.floor(pageSize)))
}

/**
 * The rows of the 1-based `page`. A page beyond the last gives the last page,
 * a page before the first the first. A page size below 1 gives all rows.
 */
export function pageRows<Row>(rows: readonly Row[], page: number, pageSize: number | undefined): Row[] {
  if (pageSize === undefined || !Number.isFinite(pageSize) || pageSize < 1) return [...rows]
  const size = Math.floor(pageSize)
  const current = Math.min(Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1), pageCountOf(rows.length, size))
  return rows.slice((current - 1) * size, current * size)
}

export interface OrderRowsOptions extends GroupKeyOptions {
  /** BCP-47 locale text is searched and collated in. */
  locale: string
  /** Id of the current user: what `@me` stands for on `person` and `reference` fields. */
  me?: string
  /** The words of the group labels; see `groupRows`. */
  labels?: GroupRowsOptions['labels']
}

/**
 * The rows that match the filters and the search of `state`, in the order of `rows`: date tokens such as
 * `@thisWeek` against `today` and `weekStartsOn`, `@me` against `me`. What a collection counts and pages over.
 */
export function matchRows<Row>(
  rows: readonly Row[],
  fields: readonly FieldDefinition<Row>[],
  state: Pick<CollectionState, 'filters' | 'search'>,
  options: OrderRowsOptions,
): Row[] {
  const {today, weekStartsOn, me, locale, timeZone} = options
  return applySearch(applyFilters(rows, fields, state.filters, {today, weekStartsOn, me, timeZone}), fields, state.search, {locale, timeZone})
}

/**
 * `rows` sorted by `state.sort` and, with `state.grouping`, group after group: groups in the direction the grouping
 * field is sorted by, the group without a value where the field's `noValueGroup` puts it. `groups` is empty without a
 * grouping.
 */
export function arrangeRows<Row>(
  rows: readonly Row[],
  fields: readonly FieldDefinition<Row>[],
  state: Pick<CollectionState, 'sort' | 'grouping'>,
  options: OrderRowsOptions,
): {rows: Row[]; groups: RowGroup<Row>[]} {
  const {locale, today, weekStartsOn, labels, timeZone} = options
  const sorted = sortRows(rows, fields, state.sort, {locale})
  const direction = state.sort.find(entry => entry.field === state.grouping)?.direction
  const groups = groupRows(sorted, fields, state.grouping, {locale, today, weekStartsOn, direction, labels, timeZone})
  return {rows: groups.length === 0 ? sorted : groups.flatMap(group => group.rows), groups}
}

/**
 * The rows a list shows for `state`, in the order it shows them: filtered (with `@me` and date tokens), searched,
 * sorted, and group after group. The collection orders its rows with the same functions, so a server that pages a
 * record page through the list it was opened from (`recordPaging`) gets the list's own order:
 *
 *   const ids = orderRows(rows, fields, snapshot.state, {locale, today, weekStartsOn, me}).map(row => row.id)
 */
export function orderRows<Row>(
  rows: readonly Row[],
  fields: readonly FieldDefinition<Row>[],
  state: Pick<CollectionState, 'filters' | 'search' | 'sort' | 'grouping'>,
  options: OrderRowsOptions,
): Row[] {
  return arrangeRows(matchRows(rows, fields, state, options), fields, state, options).rows
}
