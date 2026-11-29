// The headless part of the table: TanStack Table v9 owns the column model,
// the sort state of the columns and the column sizes and pinning offsets.
// The rows are ordered by `sortRows` of `lib/collection-rows`, so a field
// without a column sorts as well. Markup, selection, grouping and focus are
// the table's own.

import {useMemo} from 'react'
import {
  columnPinningFeature,
  columnSizingFeature,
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
import {fromSortingState, toSortingState} from './sort'
import type {DataTableSort} from './types'

export const SELECT_COLUMN_ID = '__select'
export const ACTIONS_COLUMN_ID = '__actions'

// The control columns hold a checkbox, or one direct action and the menu, with 6 px on either side of the two
// buttons. With a coarse pointer a control is a tap target of 44 px, and the columns make room for it.
const SELECT_COLUMN_SIZE = 40
const SELECT_COLUMN_SIZE_COARSE = 44
const ACTIONS_COLUMN_SIZE = 80
const ACTIONS_COLUMN_SIZE_COARSE = 104
const DEFAULT_COLUMN_SIZE = 176
const DEFAULT_NUMERIC_SIZE = 128
const DEFAULT_PRIMARY_SIZE = 280
/** Room for the editor of a `datetime` cell: the day with its month spelled out beside the time. */
const DEFAULT_DATETIME_SIZE = 224
export const DEFAULT_MIN_COLUMN_SIZE = 64
/** The widest a column grows by resizing, in px. */
export const MAX_COLUMN_SIZE = 1200

const features = tableFeatures({
  rowSortingFeature,
  columnSizingFeature,
  columnPinningFeature,
})

type Features = typeof features
export type TableInstance<Row extends object> = ReactTable<Features, Row>

function defaultSize<Row>(field: FieldDefinition<Row>): number {
  if (field.width !== undefined) return field.width
  if (field.type === 'text' && field.primary) return DEFAULT_PRIMARY_SIZE
  if (field.type === 'datetime') return DEFAULT_DATETIME_SIZE
  return isNumericField(field) ? DEFAULT_NUMERIC_SIZE : DEFAULT_COLUMN_SIZE
}

/** The narrowest the column of `field` gets; `floor` is a width its content needs, such as that of its sums. */
export function minSizeOf<Row>(field: FieldDefinition<Row>, floor = 0): number {
  return Math.max(field.minWidth ?? DEFAULT_MIN_COLUMN_SIZE, floor)
}

export function maxSizeOf<Row>(field: FieldDefinition<Row>, floor = 0): number {
  return Math.max(MAX_COLUMN_SIZE, defaultSize(field), minSizeOf(field, floor))
}

/** Column definitions of the visible fields. A column needs an accessor to be sortable; cells read the value from the field. */
export function buildColumnDefs<Row extends object>(
  fields: readonly FieldDefinition<Row>[],
  {
    selectable,
    hasActions,
    coarsePointer = false,
    minWidths = {},
  }: {selectable: boolean; hasActions: boolean; coarsePointer?: boolean; minWidths?: Readonly<Record<string, number>>},
): ColumnDef<Features, Row>[] {
  const columns: ColumnDef<Features, Row>[] = []
  const selectSize = coarsePointer ? SELECT_COLUMN_SIZE_COARSE : SELECT_COLUMN_SIZE
  const actionsSize = coarsePointer ? ACTIONS_COLUMN_SIZE_COARSE : ACTIONS_COLUMN_SIZE
  if (selectable) {
    columns.push({id: SELECT_COLUMN_ID, header: '', size: selectSize, minSize: selectSize, maxSize: selectSize})
  }
  for (const field of fields) {
    columns.push({
      id: field.id,
      header: field.label,
      accessorFn: row => getFieldValue(field, row),
      enableSorting: field.sortable ?? true,
      sortDescFirst: false,
      size: defaultSize(field),
      minSize: minSizeOf(field, minWidths[field.id]),
      maxSize: maxSizeOf(field, minWidths[field.id]),
    })
  }
  if (hasActions) {
    columns.push({id: ACTIONS_COLUMN_ID, header: '', size: actionsSize, minSize: actionsSize, maxSize: actionsSize})
  }
  return columns
}

export interface TableModelOptions<Row extends object> {
  fields: readonly FieldDefinition<Row>[]
  rows: Row[]
  getRowId: (row: Row) => string
  sort: DataTableSort[]
  onSortChange: (sort: DataTableSort[]) => void
  sizes: Record<string, number>
  onSizesChange: (sizes: Record<string, number>) => void
  pinned: readonly string[]
  selectable: boolean
  hasActions: boolean
  /** The pointer is coarse (touch): the control columns are as wide as a tap target needs. */
  coarsePointer: boolean
  /** Widths in px the content of a column needs, by column id, e.g. that of its sums; a column is never narrower. */
  minWidths?: Readonly<Record<string, number>>
}

export function useTableModel<Row extends object>({
  fields,
  rows,
  getRowId,
  sort,
  onSortChange,
  sizes,
  onSizesChange,
  pinned,
  selectable,
  hasActions,
  coarsePointer,
  minWidths,
}: TableModelOptions<Row>): TableInstance<Row> {
  const columns = useMemo(
    () => buildColumnDefs(fields, {selectable, hasActions, coarsePointer, minWidths}),
    [fields, selectable, hasActions, coarsePointer, minWidths],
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
    manualSorting: true,
    enableSortingRemoval: true,
    state: {sorting, columnSizing: sizes, columnPinning},
    onSortingChange: (updater: Updater<SortingState>) => onSortChange(fromSortingState(functionalUpdate(updater, sorting))),
    onColumnSizingChange: (updater: Updater<ColumnSizingState>) => onSizesChange(functionalUpdate(updater, sizes)),
    onColumnPinningChange: () => {},
  })
}
