import {sortRows as sortRowsByLocale} from '../../lib/collection-rows'
import type {FieldDefinition} from '../../lib/fields'
import type {DataTableSort} from './types'

export {compareSortValues, getSortValue, type SortValue} from '../../lib/collection-rows'

export function toSortingState(sort: readonly DataTableSort[]): {id: string; desc: boolean}[] {
  return sort.map(entry => ({id: entry.field, desc: entry.direction === 'desc'}))
}

export function fromSortingState(sorting: readonly {id: string; desc: boolean}[]): DataTableSort[] {
  return sorting.map(entry => ({field: entry.id, direction: entry.desc ? 'desc' : 'asc'}))
}

/** `sortRows` of `lib/collection-rows` for a caller that holds a collator: text is collated in the collator's locale. */
export function sortRows<Row>(
  rows: readonly Row[],
  fields: readonly FieldDefinition<Row>[],
  sort: readonly DataTableSort[],
  collator: Intl.Collator,
): Row[] {
  return sortRowsByLocale(rows, fields, sort, {locale: collator.resolvedOptions().locale})
}
