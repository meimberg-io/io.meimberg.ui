// When a pinned filter is offered (`filterWhen` of the field) and how many rows
// stand behind each of its chips. The toolbar leaves a filter out that keeps no
// row, the chips leave out a chip without rows; a field that carries a
// condition always shows its filter, so the condition can be removed.

import type {Collection} from '../../hooks/use-collection'
import {applyFilters} from '../../lib/collection'
import type {FilterCondition} from '../../lib/collection'
import {allowedFilterValues} from '../../lib/collection-state'
import {getFieldValue} from '../../lib/fields'
import type {FieldDefinition} from '../../lib/fields'
import {filterChipSet, type FilterChipLabels, type FilterChipSet} from './filter-chips'

/** The words of the chips do not decide whether a chip keeps a row. */
const NO_LABELS: FilterChipLabels = {overdue: '', noDate: '', yes: '', no: '', presets: {}}

type CountingCollection<Row> = Pick<
  Collection<Row>,
  'fields' | 'state' | 'baseFilters' | 'mode' | 'allRows' | 'rowsIgnoringFilter' | 'filterCounts' | 'today' | 'weekStartsOn' | 'currentUser'
>

/** The number of rows behind each chip, counted over the rows that match everything but the field's own filter. */
export function countChips<Row>(set: FilterChipSet, fieldId: string, collection: CountingCollection<Row>): Record<string, number> {
  const rows = collection.rowsIgnoringFilter(fieldId)
  const options = {today: collection.today, weekStartsOn: collection.weekStartsOn, me: collection.currentUser?.id}
  return Object.fromEntries(set.chips.map(chip => [chip.key, applyFilters(rows, collection.fields, [chip.condition], options).length]))
}

/**
 * The number of rows behind each value of a choice field's quick filter, where the collection knows them: the
 * numbers of the app from `filterCounts`, or, with `filterCounts: true` in client mode, the rows that match everything
 * but the field's own filter and carry the value. `undefined` without numbers.
 */
export function countValues<Row>(
  fieldId: string,
  values: readonly string[],
  collection: CountingCollection<Row>,
): Record<string, number> | undefined {
  const {filterCounts} = collection
  if (typeof filterCounts === 'object') return filterCounts[fieldId]
  if (filterCounts !== true || collection.mode === 'server') return undefined
  const rows = collection.rowsIgnoringFilter(fieldId)
  const options = {today: collection.today, weekStartsOn: collection.weekStartsOn, me: collection.currentUser?.id}
  return Object.fromEntries(
    values.map(value => [value, applyFilters(rows, collection.fields, [{field: fieldId, operator: 'in', values: [value]}], options).length]),
  )
}

/** The conditions a pill offers, one per value it can name; `null` when a pill of the type offers no such list. */
function pillConditions<Row>(field: FieldDefinition<Row>): FilterCondition[] | null {
  if (field.type !== 'boolean') return null
  const allowed = allowedFilterValues(field)
  return (['true', 'false'] as const).filter(value => allowed === null || allowed.has(value)).map(value => ({field: field.id, operator: 'is', values: [value]}))
}

function isBlank(value: unknown): boolean {
  return value == null || value === '' || (Array.isArray(value) && value.length === 0)
}

/**
 * Whether the active view fixes a yes/no field with its `baseFilters`, e.g. "Done" is false in the view "Current".
 * A switch or a pair of chips for that field would be pointless or would contradict the view, so none is offered.
 */
export function isFixedByView<Row>(field: FieldDefinition<Row>, collection: Pick<Collection<Row>, 'baseFilters'>): boolean {
  return field.type === 'boolean' && collection.baseFilters.some(condition => condition.field === field.id)
}

/**
 * Whether the toolbar offers the pinned filter of the field. A yes/no field the active view fixes is never offered. Without `filterWhen`, and while the field carries a
 * condition, always. A function decides from the rows the filter would narrow and the filters. `matches` asks for
 * a row behind one of its chips: in client mode counted over the rows, in server mode read from the numbers of
 * `filterCounts`; without numbers the filter stays. A pill without chips counts the rows that carry a value of the
 * field, a yes/no field the rows of its values.
 */
export function isFilterOffered<Row>(field: FieldDefinition<Row>, collection: CountingCollection<Row>): boolean {
  const {filterWhen} = field
  const {filters} = collection.state
  if (isFixedByView(field, collection)) return false
  if (filterWhen === undefined || filters.some(condition => condition.field === field.id)) return true
  if (typeof filterWhen === 'function') return filterWhen({rows: collection.rowsIgnoringFilter(field.id), filters})
  const set = filterChipSet(field, {filters, rows: collection.allRows, locale: 'en', labels: NO_LABELS})
  if (collection.mode === 'server') {
    const counts = typeof collection.filterCounts === 'object' ? collection.filterCounts[field.id] : undefined
    if (counts === undefined) return true
    const keys = set === null ? Object.keys(counts) : set.chips.map(chip => chip.key)
    return keys.some(key => (counts[key] ?? 1) > 0)
  }
  if (set !== null) return Object.values(countChips(set, field.id, collection)).some(count => count > 0)
  const rows = collection.rowsIgnoringFilter(field.id)
  const conditions = pillConditions(field)
  if (conditions !== null) return conditions.some(condition => applyFilters(rows, collection.fields, [condition]).length > 0)
  return rows.some(row => !isBlank(getFieldValue(field, row)))
}
