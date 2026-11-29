// A filter condition in words: the three parts of a chip in the filter row,
// e.g. "Status" · "is one of" · "Open, In progress".

import {ME_TOKEN} from './collection'
import type {FilterCondition} from './collection'
import {datePresetId} from './collection-state'
import {formatDateValue, formatMonthValue, formatTimeValue} from './datetime'
import type {FieldDefinition} from './fields'
import {formatCurrency, formatDuration, formatNumber, formatPercent} from './format'

/** One text per operator, and the variants a sentence needs. */
export interface FilterOperatorLabels {
  /** `in` with one value. */
  in: string
  /** `in` with several values. */
  inMany: string
  /** `notIn` with one value. */
  notIn: string
  /** `notIn` with several values. */
  notInMany: string
  /** `in` on a multi-select field, one value. */
  has: string
  /** `in` on a multi-select field, several values. */
  hasAny: string
  /** `notIn` on a multi-select field, one value. */
  hasNot: string
  /** `notIn` on a multi-select field, several values. */
  hasNone: string
  /** `all`, a condition of a multi-select field with several values: the value holds every one of them. */
  all: string
  contains: string
  notContains: string
  eq: string
  neq: string
  lt: string
  lte: string
  gt: string
  gte: string
  /** `lt` on a date, month or time. */
  before: string
  /** `gt` on a date, month or time. */
  after: string
  /** `lte` on a date, month or time: up to and including the day or the end of the period. */
  onOrBefore: string
  /** `gte` on a date, month or time: from the day or the start of the period on. */
  onOrAfter: string
  between: string
  is: string
  empty: string
  notEmpty: string
  /** Value of a boolean field without labels of its own. */
  true: string
  false: string
  /** The value `ME_TOKEN` of a person or reference field: the current user. */
  me: string
}

export const defaultFilterOperatorLabels: FilterOperatorLabels = {
  in: 'is',
  inMany: 'is one of',
  notIn: 'is not',
  notInMany: 'is none of',
  has: 'has',
  hasAny: 'has any of',
  hasNot: 'does not have',
  hasNone: 'has none of',
  all: 'has all of',
  contains: 'contains',
  notContains: 'does not contain',
  eq: 'is',
  neq: 'is not',
  lt: 'less than',
  lte: 'at most',
  gt: 'greater than',
  gte: 'at least',
  before: 'before',
  after: 'after',
  onOrBefore: 'on or before',
  onOrAfter: 'on or after',
  between: 'between',
  is: 'is',
  empty: 'is empty',
  notEmpty: 'is not empty',
  true: 'Yes',
  false: 'No',
  me: 'Me',
}

export interface DescribeFilterOptions {
  /** BCP-47 locale for numbers and dates. */
  locale: string
  labels: FilterOperatorLabels
  /** Labels of the date presets by id, e.g. `{thisWeek: 'This week'}`. Without one the id is shown. */
  presetLabels?: Record<string, string>
  /** The label of a value the field definition does not hold, e.g. of a reference id. Without one the value is shown. */
  valueLabel?: (value: string) => string | undefined
}

export interface FilterDescription {
  field: string
  operator: string
  value: string
}

const RANGE_SEPARATOR = ' – '
const LIST_SEPARATOR = ', '

function operatorLabel<Row>(condition: FilterCondition, field: FieldDefinition<Row>, labels: FilterOperatorLabels): string {
  const {operator, values} = condition
  const many = values.length > 1
  const temporal = field.type === 'date' || field.type === 'datetime' || field.type === 'month' || field.type === 'time'
  switch (operator) {
    case 'in':
      if (field.type === 'multiSelect') return many ? labels.hasAny : labels.has
      return many ? labels.inMany : labels.in
    case 'notIn':
      if (field.type === 'multiSelect') return many ? labels.hasNone : labels.hasNot
      return many ? labels.notInMany : labels.notIn
    case 'all':
      return many ? labels.all : labels.has
    case 'lt':
      return temporal ? labels.before : labels.lt
    case 'gt':
      return temporal ? labels.after : labels.gt
    case 'lte':
      return temporal ? labels.onOrBefore : labels.lte
    case 'gte':
      return temporal ? labels.onOrAfter : labels.gte
    case 'between':
      // "between This week" is no sentence: a single preset reads like `eq`.
      return values.length === 1 ? labels.eq : labels.between
    default:
      return labels[operator]
  }
}

function valueText<Row>(value: string, field: FieldDefinition<Row>, options: DescribeFilterOptions): string {
  const {locale} = options
  switch (field.type) {
    case 'number': {
      const text = formatNumber(Number(value), {locale, decimals: field.decimals})
      return field.unit ? `${text} ${field.unit}` : text
    }
    case 'currency':
      return formatCurrency(Number(value), {locale, currency: field.currency, decimals: field.decimals})
    case 'percent':
      return formatPercent(Number(value), {locale, decimals: field.decimals, basis: field.basis})
    case 'duration':
      return formatDuration(Number(value), {locale, display: field.display})
    case 'date':
    case 'datetime': {
      const preset = datePresetId(value)
      return preset === null ? formatDateValue(value, locale) : (options.presetLabels?.[preset] ?? preset)
    }
    case 'month':
      return formatMonthValue(value, locale)
    case 'time':
      return formatTimeValue(value, locale)
    case 'select':
    case 'multiSelect':
      return field.options.find(option => option.value === value)?.label ?? options.valueLabel?.(value) ?? value
    case 'boolean':
      return value === 'true' ? (field.labels?.true ?? options.labels.true) : (field.labels?.false ?? options.labels.false)
    case 'reference':
    case 'person':
      return value === ME_TOKEN ? options.labels.me : (options.valueLabel?.(value) ?? value)
    case 'text':
    case 'richText':
    case 'dateRange':
    case 'files':
    case 'color':
      return value
  }
}

/**
 * The parts of a chip for one condition: the field's label, the operator in
 * words and the values as the field shows them (option labels, formatted
 * numbers and dates, preset labels, the word for the current user). `value` is empty for `empty` and `notEmpty`.
 */
export function describeFilter<Row>(
  condition: FilterCondition,
  field: FieldDefinition<Row>,
  options: DescribeFilterOptions,
): FilterDescription {
  const texts = condition.values.map(value => valueText(value, field, options))
  return {
    field: field.label,
    operator: operatorLabel(condition, field, options.labels),
    value: texts.join(condition.operator === 'between' ? RANGE_SEPARATOR : LIST_SEPARATOR),
  }
}
