// The text of a field's value as a table cell shows it. Pure functions with
// the locale as an argument, so a server, an export and a custom cell format
// a value the way the table does.

import {formatDateValue, formatMonthValue, formatTimeValue} from './datetime'
import {getFieldReference, isNumericField} from './fields'
import type {DateFieldDefinition, FieldDefinition, FieldOption} from './fields'
import {EMPTY_VALUE, formatCurrency, formatDuration, formatNumber, formatPercent, type DurationDisplay} from './format'

/** The words of a boolean field without labels of its own. */
export interface FieldFormatLabels {
  yes: string
  no: string
}

export const defaultFieldFormatLabels: FieldFormatLabels = {yes: 'Yes', no: 'No'}

export interface FieldFormatOptions {
  /** BCP-47 locale for numbers and dates. */
  locale: string
  /** Overrides the display of duration fields; a view option. */
  durationDisplay?: DurationDisplay
  /** Default: English. */
  labels?: Partial<FieldFormatLabels>
}

/** The option of a select value, if the field has it. */
export function findFieldOption<Row>(field: FieldDefinition<Row>, value: unknown): FieldOption | undefined {
  if (field.type !== 'select' && field.type !== 'multiSelect') return undefined
  return field.options.find(option => option.value === value)
}

/** `true` when a cell has nothing to show for the value: `null`, `undefined`, `''`, `NaN`, an empty array. */
export function isMissingFieldValue(value: unknown): boolean {
  if (value == null || value === '') return true
  if (typeof value === 'number') return Number.isNaN(value)
  if (Array.isArray(value)) return value.length === 0
  return false
}

function formatNumeric<Row>(field: FieldDefinition<Row>, value: number | null | undefined, options: FieldFormatOptions): string {
  const {locale} = options
  switch (field.type) {
    case 'number':
      return `${formatNumber(value, {locale, decimals: field.decimals})}${value != null && field.unit ? ` ${field.unit}` : ''}`
    case 'currency':
      return formatCurrency(value, {locale, currency: field.currency, decimals: field.decimals})
    case 'percent':
      return formatPercent(value, {locale, decimals: field.decimals, basis: field.basis})
    case 'duration':
      return formatDuration(value, {locale, display: options.durationDisplay ?? field.display})
    default:
      return EMPTY_VALUE
  }
}

function formatDateLike(field: DateFieldDefinition<unknown>, value: unknown, locale: string): string {
  if (field.type === 'dateRange') {
    const range = value as {from: string | null; to: string | null}
    const from = range.from ? formatDateValue(range.from, locale) : ''
    const to = range.to ? formatDateValue(range.to, locale) : ''
    return from || to ? `${from} – ${to}`.trim() : EMPTY_VALUE
  }
  const text = String(value)
  if (field.type === 'month') return formatMonthValue(text, locale)
  if (field.type === 'time') return formatTimeValue(text, locale)
  return formatDateValue(text, locale)
}

/** The plain text of a value as the table shows it. Missing values give `EMPTY_VALUE`. */
export function formatFieldText<Row>(field: FieldDefinition<Row>, value: unknown, options: FieldFormatOptions): string {
  if (isMissingFieldValue(value)) return EMPTY_VALUE
  if (isNumericField(field)) return formatNumeric(field, typeof value === 'number' ? value : null, options)
  switch (field.type) {
    case 'text':
      return String(value)
    case 'date':
    case 'month':
    case 'time':
    case 'dateRange':
      return formatDateLike(field as DateFieldDefinition<unknown>, value, options.locale)
    case 'select':
      return findFieldOption(field, value)?.label ?? String(value)
    case 'multiSelect':
      return (value as unknown[]).map(entry => findFieldOption(field, entry)?.label ?? String(entry)).join(', ')
    case 'reference':
    case 'person':
      return getFieldReference(value)?.label ?? EMPTY_VALUE
    case 'boolean':
      return value === true
        ? (field.labels?.true ?? options.labels?.yes ?? defaultFieldFormatLabels.yes)
        : (field.labels?.false ?? options.labels?.no ?? defaultFieldFormatLabels.no)
  }
  return String(value)
}

/** An aggregate as the table shows it: formatted like the field, a count as an integer. */
export function formatFieldAggregate<Row>(field: FieldDefinition<Row>, value: number | null | undefined, options: FieldFormatOptions): string {
  if (value == null) return EMPTY_VALUE
  if (isNumericField(field) && field.aggregate === 'count') return formatNumber(value, {locale: options.locale})
  return formatNumeric(field, value, options)
}
