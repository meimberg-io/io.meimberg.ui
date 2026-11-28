// The headless part of the table: TanStack Table v9 owns the column model,
// the sort order (client mode) and the column sizes and pinning offsets.
// Markup, selection, grouping and focus are the table's own.

import {useMemo} from 'react'
import {
  columnPinningFeature,
  columnSizingFeature,
  createSortedRowModel,
  functionalUpdate,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type ColumnPinningState,
  type ColumnSizingState,
  type ReactTable,
  type SortingState,
  type Updater,
} from '@tanstack/react-table'
import {getFieldValue, isNumericField, type FieldDefinition} from '../../lib/fields'
import {compareSortValues, fromSortingState, getSortValue, toSortingState} from './sort'
import type {DataTableSort} from './types'

export const SELECT_COLUMN_ID = '__select'
export const ACTIONS_COLUMN_ID = '__actions'

const SELECT_COLUMN_SIZE = 48
const ACTIONS_COLUMN_SIZE = 104
const DEFAULT_COLUMN_SIZE = 176
const DEFAULT_NUMERIC_SIZE = 128
const DEFAULT_PRIMARY_SIZE = 280
export const DEFAULT_MIN_COLUMN_SIZE = 64
/** The widest a column grows by resizing, in px. */
export const MAX_COLUMN_SIZE = 1200

const features = tableFeatures({
  rowSortingFeature,
  columnSizingFeature,
  columnPinningFeature,
  sortedRowModel: createSortedRowModel(),
})

type Features = typeof features
export type TableInstance<Row extends object> = ReactTable<Features, Row>

function defaultSize<Row>(field: FieldDefinition<Row>): number {
  if (field.width !== undefined) return field.width
  if (field.type === 'text' && field.primary) return DEFAULT_PRIMARY_SIZE
  return isNumericField(field) ? DEFAULT_NUMERIC_SIZE : DEFAULT_COLUMN_SIZE
}

export function minSizeOf<Row>(field: FieldDefinition<Row>): number {
  return field.minWidth ?? DEFAULT_MIN_COLUMN_SIZE
}

export function maxSizeOf<Row>(field: FieldDefinition<Row>): number {
  return Math.max(MAX_COLUMN_SIZE, defaultSize(field), field.minWidth ?? 0)
}

/**
 * Column definitions of the visible fields. A column's value is its sort
 * value (see `getSortValue`); cells read the raw value from the field.
 */
export function buildColumnDefs<Row extends object>(
  fields: readonly FieldDefinition<Row>[],
  collator: Intl.Collator,
  {selectable, hasActions}: {selectable: boolean; hasActions: boolean},
): ColumnDef<Features, Row>[] {
  const columns: ColumnDef<Features, Row>[] = []
  if (selectable) {
    columns.push({id: SELECT_COLUMN_ID, header: '', size: SELECT_COLUMN_SIZE, minSize: SELECT_COLUMN_SIZE, maxSize: SELECT_COLUMN_SIZE})
  }
  for (const field of fields) {
    columns.push({
      id: field.id,
      header: field.label,
      accessorFn: row => getSortValue(field, getFieldValue(field, row)),
      enableSorting: field.sortable ?? true,
      sortDescFirst: false,
      sortUndefined: 'last',
      sortFn: (a, b, id) => compareSortValues(a.getValue(id), b.getValue(id), collator),
      size: defaultSize(field),
      minSize: minSizeOf(field),
      maxSize: maxSizeOf(field),
    })
  }
  if (hasActions) {
    columns.push({id: ACTIONS_COLUMN_ID, header: '', size: ACTIONS_COLUMN_SIZE, minSize: ACTIONS_COLUMN_SIZE, maxSize: ACTIONS_COLUMN_SIZE})
  }
  return columns
}

export interface TableModelOptions<Row extends object> {
  fields: readonly FieldDefinition<Row>[]
  rows: Row[]
  getRowId: (row: Row) => string
  mode: 'client' | 'server'
  locale: string
  sort: DataTableSort[]
  onSortChange: (sort: DataTableSort[]) => void
  sizes: Record<string, number>
  onSizesChange: (sizes: Record<string, number>) => void
  pinned: readonly string[]
  selectable: boolean
  hasActions: boolean
}

export function useTableModel<Row extends object>({
  fields,
  rows,
  getRowId,
  mode,
  locale,
  sort,
  onSortChange,
  sizes,
  onSizesChange,
  pinned,
  selectable,
  hasActions,
}: TableModelOptions<Row>): TableInstance<Row> {
  const collator = useMemo(() => new Intl.Collator(locale), [locale])
  const columns = useMemo(
    () => buildColumnDefs(fields, collator, {selectable, hasActions}),
    [fields, collator, selectable, hasActions],
  )
  const sorting = useMemo(() => toSortingState(sort), [sort])
  const pinnedKey = pinned.join('\u0000')
  const columnPinning = useMemo<ColumnPinningState>(
    () => ({
      start: [...(selectable ? [SELECT_COLUMN_ID] : []), ...pinned],
      end: hasActions ? [ACTIONS_COLUMN_ID] : [],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `pinnedKey` stands for the content of `pinned`
    [pinnedKey, selectable, hasActions],
  )

  return useTable({
    features,
    columns,
    data: rows,
    getRowId,
    manualSorting: mode === 'server',
    enableSortingRemoval: true,
    state: {sorting, columnSizing: sizes, columnPinning},
    onSortingChange: (updater: Updater<SortingState>) => onSortChange(fromSortingState(functionalUpdate(updater, sorting))),
    onColumnSizingChange: (updater: Updater<ColumnSizingState>) => onSizesChange(functionalUpdate(updater, sizes)),
    onColumnPinningChange: () => {},
  })
}
