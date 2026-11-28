import type {FieldDateRange, FieldDefinition, FieldReference} from '../../lib/fields'
import type {DataTableSort} from './types'

/** What a row is ordered by in one column; `undefined` for a missing value, which sorts last. */
export type SortValue = number | string | undefined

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

/** The value a field's column is ordered by: numbers numerically, text by label, dates chronologically, select by option order. */
export function getSortValue<Row>(field: FieldDefinition<Row>, value: unknown): SortValue {
  if (value == null) return undefined
  switch (field.type) {
    case 'text':
      return value === '' ? undefined : String(value)
    case 'number':
    case 'currency':
    case 'percent':
    case 'duration':
      return typeof value === 'number' && !Number.isNaN(value) ? value : undefined
    case 'date':
      return typeof value === 'string' ? dateMillis(value) : undefined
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
      return (value as FieldReference).label
    case 'boolean':
      return value === true ? 1 : value === false ? 0 : undefined
  }
}

/** Ascending comparison of two sort values; missing values are the caller's concern. */
export function compareSortValues(a: SortValue, b: SortValue, collator: Intl.Collator): number {
  if (a === undefined && b === undefined) return 0
  if (a === undefined) return 1
  if (b === undefined) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return collator.compare(String(a), String(b))
}

export function toSortingState(sort: readonly DataTableSort[]): {id: string; desc: boolean}[] {
  return sort.map(entry => ({id: entry.field, desc: entry.direction === 'desc'}))
}

export function fromSortingState(sorting: readonly {id: string; desc: boolean}[]): DataTableSort[] {
  return sorting.map(entry => ({field: entry.id, direction: entry.desc ? 'desc' : 'asc'}))
}
