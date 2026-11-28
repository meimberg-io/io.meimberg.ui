// Field definitions: a collection describes each of its fields once. The same
// definition drives the table column, the filter, the property field and the
// form field.
//
// This module holds data and types only, no React: an app imports its field
// definitions on the server (to read the list state from the address) and on
// the client (to render). What a field looks like in one place is set there,
// e.g. through the `cells` prop of `DataTable`.

import type {DurationDisplay} from './format'
import type {Tone} from './variants'

export type FieldType =
  | 'text'
  | 'number'
  | 'currency'
  | 'percent'
  | 'duration'
  | 'date'
  | 'time'
  | 'month'
  | 'dateRange'
  | 'select'
  | 'multiSelect'
  | 'reference'
  | 'person'
  | 'boolean'

export interface FieldOption {
  value: string
  label: string
  tone?: Tone
}

/** The value of a `reference` or `person` field: another record, shown by its label. */
export interface FieldReference {
  id: string
  label: string
  /** Image of a person; initials are derived from `label` without it. */
  imageUrl?: string
}

/** The value of a `dateRange` field, ISO dates (`YYYY-MM-DD`). */
export interface FieldDateRange {
  from: string | null
  to: string | null
}

/** Colours a numeric value by range. The first threshold that matches wins. */
export interface FieldThreshold {
  /** Inclusive lower bound; unbounded when omitted. */
  from?: number
  /** Exclusive upper bound; unbounded when omitted. */
  to?: number
  tone: Tone
}

export type FieldAggregate = 'sum' | 'average' | 'min' | 'max' | 'count'

/**
 * An aggregate of an app's own: receives the rows of a group or of the whole
 * list and returns one number in the unit of the field, e.g. a ratio of two
 * sums; `null` when there is nothing to show.
 */
export type FieldAggregateFunction<Row> = (rows: Row[]) => number | null

/** What a grouping by a date field collects: a day, a week, a month, or how far the date is from today. */
export type DateGroupBy = 'day' | 'week' | 'month' | 'due'

interface FieldBase<Row> {
  /** Stable key: column id, filter key, name in the address, form field name. */
  id: string
  label: string
  /** Shown in the column header instead of `label`. Filter menu, display menu and chips keep `label`. */
  shortLabel?: string
  /** Explains the field; the column header shows it with the full label as a tooltip. */
  description?: string
  /** Reads the value from a row. Default: `row[id]`. */
  value?: (row: Row) => unknown
  /** Default true. */
  sortable?: boolean
  /** Default true. */
  filterable?: boolean
  /** Default: true for `select`, `reference`, `person`, `boolean`, `date`, `month`; false otherwise. */
  groupable?: boolean
  /** Whether the value may be changed in place. Default false. */
  editable?: boolean | ((row: Row) => boolean)
  /** Id of the field this one depends on: locked until that field has a value. */
  dependsOn?: string
  /** Column width in px. */
  width?: number
  minWidth?: number
  /** `false`: the field never becomes a column. It stays available for filters, grouping and sorting. */
  column?: false
}

export interface TextFieldDefinition<Row> extends FieldBase<Row> {
  type: 'text'
  /** Renders the value as the row's title: emphasised, opens the row. */
  primary?: boolean
}

interface NumericBase<Row> extends FieldBase<Row> {
  decimals?: number
  /** Shown in group headers and the footer. Default: none. */
  aggregate?: FieldAggregate | FieldAggregateFunction<Row>
  /** Colour cells and aggregates by range. */
  thresholds?: FieldThreshold[]
  /**
   * The tone of a value. `row` is `undefined` for an aggregate. A tone it
   * returns wins over `thresholds`; when it returns `undefined`, they apply.
   */
  tone?: (value: number, row: Row | undefined) => Tone | undefined
}

export interface NumberFieldDefinition<Row> extends NumericBase<Row> {
  type: 'number'
  /** Appended to the value, e.g. `pcs`. */
  unit?: string
}

export interface CurrencyFieldDefinition<Row> extends NumericBase<Row> {
  type: 'currency'
  /** ISO 4217 code, e.g. `EUR`. */
  currency: string
}

export interface PercentFieldDefinition<Row> extends NumericBase<Row> {
  type: 'percent'
  /** `fraction`: 0.25 is 25 %. `percent`: 25 is 25 %. Default `fraction`. */
  basis?: 'fraction' | 'percent'
}

/** The value is a number of minutes. */
export interface DurationFieldDefinition<Row> extends NumericBase<Row> {
  type: 'duration'
  /** Default `hm`. A view may override it through its display options. */
  display?: DurationDisplay
}

/** `date`: ISO date. `time`: `HH:mm`. `month`: `YYYY-MM`. `dateRange`: `FieldDateRange`. */
export interface DateFieldDefinition<Row> extends FieldBase<Row> {
  type: 'date' | 'time' | 'month' | 'dateRange'
  /** `date` and `month`: the tone of a value, shown as its text colour. `row` is `undefined` where a value stands without its row. */
  tone?: (value: string, row: Row | undefined) => Tone | undefined
  /**
   * `date`: what a grouping by this field collects. `day` (default), `week`
   * and `month` group by the calendar; `due` groups relative to today into
   * overdue, today, this week, next week, later and no date.
   */
  groupBy?: DateGroupBy
}

export interface SelectFieldDefinition<Row> extends FieldBase<Row> {
  type: 'select' | 'multiSelect'
  options: FieldOption[]
}

export interface ReferenceFieldDefinition<Row> extends FieldBase<Row> {
  type: 'reference' | 'person'
  /** Searches the candidates on the server. `context` holds the values of the fields this one depends on. */
  loadOptions?: (query: string, context: Record<string, unknown>) => Promise<FieldReference[]>
}

export interface BooleanFieldDefinition<Row> extends FieldBase<Row> {
  type: 'boolean'
  /** Labels for true and false in filters and group headers. */
  labels?: {true: string; false: string}
}

export type FieldDefinition<Row> =
  | TextFieldDefinition<Row>
  | NumberFieldDefinition<Row>
  | CurrencyFieldDefinition<Row>
  | PercentFieldDefinition<Row>
  | DurationFieldDefinition<Row>
  | DateFieldDefinition<Row>
  | SelectFieldDefinition<Row>
  | ReferenceFieldDefinition<Row>
  | BooleanFieldDefinition<Row>

export type NumericFieldDefinition<Row> =
  | NumberFieldDefinition<Row>
  | CurrencyFieldDefinition<Row>
  | PercentFieldDefinition<Row>
  | DurationFieldDefinition<Row>

const NUMERIC_TYPES = new Set<FieldType>(['number', 'currency', 'percent', 'duration'])
const GROUPABLE_TYPES = new Set<FieldType>(['select', 'reference', 'person', 'boolean', 'date', 'month'])

/** Identity helper that fixes the row type and checks for duplicate ids. */
export function defineFields<Row>(fields: FieldDefinition<Row>[]): FieldDefinition<Row>[] {
  const seen = new Set<string>()
  for (const field of fields) {
    if (seen.has(field.id)) throw new Error(`Duplicate field id "${field.id}"`)
    seen.add(field.id)
  }
  return fields
}

export function isNumericField<Row>(field: FieldDefinition<Row>): field is NumericFieldDefinition<Row> {
  return NUMERIC_TYPES.has(field.type)
}

export function isGroupableField<Row>(field: FieldDefinition<Row>): boolean {
  return field.groupable ?? GROUPABLE_TYPES.has(field.type)
}

/** Whether the field may be a column; `false` only with `column: false`. */
export function isColumnField<Row>(field: FieldDefinition<Row>): boolean {
  return field.column !== false
}

/** Whether group headers and the footer show a value for the field. */
export function hasAggregate<Row>(field: FieldDefinition<Row>): field is NumericFieldDefinition<Row> {
  return isNumericField(field) && field.aggregate !== undefined
}

/** What a grouping by the field collects: `groupBy` of a `date` field, `null` for every other field. */
export function dateGroupByOf<Row>(field: FieldDefinition<Row>): DateGroupBy | null {
  return field.type === 'date' ? (field.groupBy ?? 'day') : null
}

export function isFieldEditable<Row>(field: FieldDefinition<Row>, row: Row): boolean {
  return typeof field.editable === 'function' ? field.editable(row) : field.editable === true
}

export function getFieldValue<Row>(field: FieldDefinition<Row>, row: Row): unknown {
  return field.value ? field.value(row) : (row as Record<string, unknown>)[field.id]
}

/** The tone of the first threshold that contains `value`, if any. */
export function getThresholdTone(thresholds: FieldThreshold[] | undefined, value: number | null | undefined): Tone | undefined {
  if (thresholds === undefined || value == null || Number.isNaN(value)) return undefined
  return thresholds.find(t => (t.from === undefined || value >= t.from) && (t.to === undefined || value < t.to))?.tone
}

/**
 * The tone of a value of the field: what the field's `tone` function returns,
 * else the tone of the matching threshold. `row` is `undefined` for a value
 * that stands without its row, e.g. an aggregate. Numeric fields take a
 * number, `date` and `month` fields their ISO string; every other value has no tone.
 */
export function getFieldTone<Row>(field: FieldDefinition<Row>, value: unknown, row: Row | undefined): Tone | undefined {
  if (isNumericField(field)) {
    if (typeof value !== 'number' || Number.isNaN(value)) return undefined
    return field.tone?.(value, row) ?? getThresholdTone(field.thresholds, value)
  }
  if (field.type === 'date' || field.type === 'month') {
    return typeof value === 'string' && value !== '' ? field.tone?.(value, row) : undefined
  }
  return undefined
}

/** The tone of an aggregate of the field. A `count` is not in the unit of the field and has none. */
export function getAggregateTone<Row>(field: FieldDefinition<Row>, value: number | null | undefined): Tone | undefined {
  if (!isNumericField(field) || field.aggregate === 'count') return undefined
  return getFieldTone(field, value, undefined)
}

/** Aggregates `rows` for one field; `null` when there is nothing to aggregate. */
export function aggregateField<Row>(field: NumericFieldDefinition<Row>, rows: Row[]): number | null {
  if (field.aggregate === undefined) return null
  if (typeof field.aggregate === 'function') {
    const result = field.aggregate(rows)
    return typeof result === 'number' && !Number.isNaN(result) ? result : null
  }
  if (field.aggregate === 'count') return rows.length
  const values = rows.map(row => getFieldValue(field, row)).filter((v): v is number => typeof v === 'number' && !Number.isNaN(v))
  if (values.length === 0) return null
  switch (field.aggregate) {
    case 'sum':
      return values.reduce((total, value) => total + value, 0)
    case 'average':
      return values.reduce((total, value) => total + value, 0) / values.length
    case 'min':
      return Math.min(...values)
    case 'max':
      return Math.max(...values)
  }
}
