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

interface FieldBase<Row> {
  /** Stable key: column id, filter key, name in the address, form field name. */
  id: string
  label: string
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
}

export interface TextFieldDefinition<Row> extends FieldBase<Row> {
  type: 'text'
  /** Renders the value as the row's title: emphasised, opens the row. */
  primary?: boolean
}

interface NumericBase<Row> extends FieldBase<Row> {
  decimals?: number
  /** Shown in group headers and the footer. Default: none. */
  aggregate?: FieldAggregate
  thresholds?: FieldThreshold[]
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

/** Aggregates the numeric values of `rows` for one field; `null` when there is nothing to aggregate. */
export function aggregateField<Row>(field: NumericFieldDefinition<Row>, rows: Row[]): number | null {
  if (field.aggregate === undefined) return null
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
