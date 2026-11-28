import type {DateFieldDefinition, FieldDefinition, FieldOption, FieldReference} from '../../lib/fields'
import {isNumericField} from '../../lib/fields'
import {formatDateValue, formatMonthValue, formatTimeValue} from '../../lib/datetime'
import {EMPTY_VALUE, formatCurrency, formatDuration, formatNumber, formatPercent, type DurationDisplay} from '../../lib/format'
import type {DataTableLabels} from './labels'

export interface CellFormatOptions {
  locale: string
  durationDisplay?: DurationDisplay
  labels: Pick<DataTableLabels, 'yes' | 'no'>
}

/** The option of a select value, if the field has it. */
export function findOption<Row>(field: FieldDefinition<Row>, value: unknown): FieldOption | undefined {
  if (field.type !== 'select' && field.type !== 'multiSelect') return undefined
  return field.options.find(option => option.value === value)
}

/** `true` when a cell has nothing to show for the value. */
export function isMissingValue(value: unknown): boolean {
  if (value == null || value === '') return true
  if (typeof value === 'number') return Number.isNaN(value)
  if (Array.isArray(value)) return value.length === 0
  return false
}

export function initialsOf(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  const first = words[0]!
  const last = words.length > 1 ? words[words.length - 1]! : ''
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
}

function formatNumeric<Row>(field: FieldDefinition<Row>, value: number | null | undefined, options: CellFormatOptions): string {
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
export function formatFieldText<Row>(field: FieldDefinition<Row>, value: unknown, options: CellFormatOptions): string {
  if (isMissingValue(value)) return EMPTY_VALUE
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
      return findOption(field, value)?.label ?? String(value)
    case 'multiSelect':
      return (value as unknown[]).map(entry => findOption(field, entry)?.label ?? String(entry)).join(', ')
    case 'reference':
    case 'person':
      return (value as FieldReference).label
    case 'boolean':
      return value === true ? (field.labels?.true ?? options.labels.yes) : (field.labels?.false ?? options.labels.no)
  }
  return String(value)
}

/** An aggregate as the table shows it: formatted like the field, a count as an integer. */
export function formatAggregate<Row>(field: FieldDefinition<Row>, value: number | null | undefined, options: CellFormatOptions): string {
  if (value == null) return EMPTY_VALUE
  if (isNumericField(field) && field.aggregate === 'count') return formatNumber(value, {locale: options.locale})
  return formatNumeric(field, value, options)
}
