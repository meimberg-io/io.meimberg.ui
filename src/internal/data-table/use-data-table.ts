// The state and derived data of a table, shared by the table view and the
// card view: which fields are visible, the sorted rows, the groups, the flat
// list of group headers and rows, the selection and the column geometry.

import {useMemo, useState} from 'react'
import {sortRows} from '../../lib/collection-rows'
import {hasAggregate, isColumnField, isNumericField, type FieldDefinition} from '../../lib/fields'
import {useDateLocale, useLabels, useUiLocale, useUiTimeZone} from '../../i18n/context'
import {
  aggregateFields,
  buildClientGroups,
  buildServerGroups,
  flattenItems,
  markAlwaysGroups,
  openRowsOf,
  rowItems,
  withAlwaysGroups,
  withGroupSummaries,
  withPartialLastGroup,
  type GroupModel,
  type ListItem,
} from './list-model'
import {defaultLabels, type DataTableLabels} from './labels'
import type {CheckState} from './selection'
import {ACTIONS_COLUMN_ID, SELECT_COLUMN_ID, maxSizeOf, minSizeOf, useTableModel, type TableInstance} from './table-model'
import type {DataTableProps, DataTableServerGroup, DataTableSort} from './types'
import {useCoarsePointer} from './use-coarse-pointer'
import {useControllable} from './useControllable'
import {useRowSelection} from './use-row-selection'

const NO_SERVER_GROUPS: DataTableServerGroup[] = []

export const FILLER_COLUMN_ID = '__filler'

export interface ColumnView<Row> {
  id: string
  /**
   * `filler` is the column that takes the width the other columns leave when the table is narrower than its
   * container; it sits before the end-pinned columns and holds no content.
   */
  kind: 'select' | 'field' | 'actions' | 'filler'
  field?: FieldDefinition<Row>
  size: number
  minSize: number
  maxSize: number
  /** Pinned side, or `false`. */
  pin: false | 'start' | 'end'
  /** Distance to the left edge (pinned start) or right edge (pinned end) in px. */
  offset: number
  /** Last start-pinned or first end-pinned column: carries the shadow edge. */
  edge: boolean
  numeric: boolean
  sortable: boolean
  sortDirection: false | 'asc' | 'desc'
  /** Position in the sort order, or -1. */
  sortIndex: number
}

export interface DataTableTotalsModel {
  count: number
  aggregates: Record<string, number | null>
}

export interface DataTableModel<Row extends object> {
  labels: DataTableLabels
  locale: string
  /** The day `due` groups are formed against; `undefined` for now. */
  today: Date | undefined
  table: TableInstance<Row>
  /** The fields that are columns, in order. */
  fields: FieldDefinition<Row>[]
  columnViews: ColumnView<Row>[]
  totalSize: number
  sort: DataTableSort[]
  toggleSort: (columnId: string, additive: boolean) => void
  resizable: boolean
  /** Sets a column width and reports it at once. */
  resize: (columnId: string, size: number) => void
  /** Sets a column width for the duration of a drag, without reporting it. */
  previewResize: (columnId: string, size: number) => void
  /** Reports the widths of the drag that ends; without a drag it does nothing. */
  commitResize: () => void
  groupField: FieldDefinition<Row> | null
  groups: GroupModel<Row>[] | null
  items: ListItem<Row>[]
  /** Number of rows in the table, ignoring collapsed groups. */
  rowCount: number
  aggregateFields: FieldDefinition<Row>[]
  totals: DataTableTotalsModel
  showFooter: boolean
  toggleGroup: (key: string) => void
  selectable: boolean
  isSelected: (id: string) => boolean
  selectedCount: number
  allState: CheckState
  toggleAll: () => void
  toggleRow: (id: string, range: boolean) => void
  groupState: (group: GroupModel<Row>, getRowId: (row: Row) => string) => CheckState
  toggleGroupSelection: (group: GroupModel<Row>, getRowId: (row: Row) => string) => void
  /** The table has an actions column: for the actions of its rows, or of its groups. */
  hasActions: boolean
}

function buildColumnViews<Row extends object>(
  table: TableInstance<Row>,
  fieldsById: Map<string, FieldDefinition<Row>>,
  minWidths: Readonly<Record<string, number>>,
): ColumnView<Row>[] {
  const start = table.getStartLeafColumns()
  const center = table.getCenterLeafColumns()
  const end = table.getEndLeafColumns()
  const views = [...start, ...center, ...end].map((column): ColumnView<Row> => {
    const field = fieldsById.get(column.id)
    const pin = column.getIsPinned()
    const isStartEdge = pin === 'start' && column.id === start[start.length - 1]?.id
    const isEndEdge = pin === 'end' && column.id === end[0]?.id
    return {
      id: column.id,
      kind: column.id === SELECT_COLUMN_ID ? 'select' : column.id === ACTIONS_COLUMN_ID ? 'actions' : 'field',
      field,
      size: column.getSize(),
      minSize: field ? minSizeOf(field, minWidths[column.id]) : column.getSize(),
      maxSize: field ? maxSizeOf(field, minWidths[column.id]) : column.getSize(),
      pin,
      offset: pin === 'start' ? column.getStart('start') : pin === 'end' ? column.getAfter('end') : 0,
      edge: isStartEdge || isEndEdge,
      numeric: field !== undefined && isNumericField(field),
      sortable: field !== undefined && column.getCanSort(),
      sortDirection: column.getIsSorted(),
      sortIndex: column.getSortIndex(),
    }
  })
  const firstEnd = views.findIndex(view => view.pin === 'end')
  const filler: ColumnView<Row> = {
    id: FILLER_COLUMN_ID,
    kind: 'filler',
    size: 0,
    minSize: 0,
    maxSize: 0,
    pin: false,
    offset: 0,
    edge: false,
    numeric: false,
    sortable: false,
    sortDirection: false,
    sortIndex: -1,
  }
  return firstEnd === -1 ? [...views, filler] : [...views.slice(0, firstEnd), filler, ...views.slice(firstEnd)]
}

const NO_MIN_WIDTHS: Readonly<Record<string, number>> = {}

/** `minWidths`: widths in px the content of a column needs, by column id, such as that of its sums. */
export function useDataTable<Row extends object>(props: DataTableProps<Row>, minWidths: Readonly<Record<string, number>> = NO_MIN_WIDTHS): DataTableModel<Row> {
  const {fields: allFields, rows, getRowId, columns, pinned, mode = 'client', grouping = null, rowActions, showFooter} = props
  const {hideGroupedColumn = true} = props
  const locale = useUiLocale()
  const weekStartsOn = useDateLocale().options?.weekStartsOn ?? 0
  const timeZone = useUiTimeZone()
  const labels = useLabels('dataTable', defaultLabels, props.labels)
  const collator = useMemo(() => new Intl.Collator(locale), [locale])
  const todayTime = props.today?.getTime()
  const today = useMemo(() => (todayTime === undefined ? undefined : new Date(todayTime)), [todayTime])

  const groupField = grouping === null ? null : (allFields.find(field => field.id === grouping) ?? null)
  const hiddenId = hideGroupedColumn && groupField !== null ? groupField.id : null
  const columnsKey = columns?.join('\u0000')
  const fields = useMemo(() => {
    const byId = new Map(allFields.map(field => [field.id, field]))
    const listed = columns === undefined ? allFields : columns.map(id => byId.get(id)).filter((field): field is FieldDefinition<Row> => field !== undefined)
    return listed.filter(field => isColumnField(field) && field.id !== hiddenId)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `columnsKey` stands for the content of `columns`
  }, [allFields, columnsKey, hiddenId])
  const fieldsById = useMemo(() => new Map(fields.map(field => [field.id, field])), [fields])
  const pinnedFields = useMemo(() => (pinned ?? []).filter(id => fieldsById.has(id)), [pinned, fieldsById])

  const [sort, setSort] = useControllable<DataTableSort[]>(props.sort, props.onSortChange, [])
  const [committedSizes, setSizes] = useControllable<Record<string, number>>(props.columnSizes, props.onColumnSizeChange, {})
  // The widths of a drag in progress. They are reported once, when the drag
  // ends, so a collection that keeps its state in the address writes one entry.
  const [draftSizes, setDraftSizes] = useState<Record<string, number> | null>(null)
  const sizes = draftSizes ?? committedSizes
  const [collapsed, setCollapsed] = useControllable<string[]>(props.collapsedGroups, props.onCollapsedGroupsChange, [])
  const [selection, setSelection] = useControllable<string[]>(props.selection, props.onSelectionChange, [])
  const selectable = props.selection !== undefined || props.onSelectionChange !== undefined
  // A grouped table with group actions holds them in the actions column of its group headers.
  const hasActions = rowActions !== undefined || (props.groupActions !== undefined && groupField !== null)
  const coarsePointer = useCoarsePointer()

  const clampSize = (columnId: string, size: number) => {
    const field = fieldsById.get(columnId)
    return field ? Math.min(maxSizeOf(field, minWidths[columnId]), Math.max(minSizeOf(field, minWidths[columnId]), Math.round(size))) : Math.max(0, Math.round(size))
  }

  const table = useTableModel<Row>({
    fields,
    rows,
    getRowId,
    sort,
    onSortChange: setSort,
    sizes,
    onSizesChange: setSizes,
    pinned: pinnedFields,
    selectable,
    hasActions,
    coarsePointer,
    minWidths,
  })

  // Every field sorts, also one that is no column: a hidden grouping field keeps the order of its groups.
  const sortedRows = useMemo(() => (mode === 'server' ? rows : sortRows(rows, allFields, sort, {locale})), [mode, rows, allFields, sort, locale])

  const aggregateFieldList = useMemo(() => fields.filter(hasAggregate), [fields])
  const groupDirection = sort.find(entry => entry.field === grouping)?.direction ?? 'asc'
  const {alwaysGroups} = props
  const groups = useMemo(() => {
    if (groupField === null) return null
    if (mode === 'server') {
      const server = markAlwaysGroups(props.groups ?? NO_SERVER_GROUPS, alwaysGroups, groupField.id)
      const built = buildServerGroups(sortedRows, groupField, server, {today, weekStartsOn, timeZone})
      // Groups the server sent keep its order; without them the groups of the rows stand in the order of the field.
      const order = props.groups === undefined ? 'sorted' : 'append'
      const arrived = props.groups === undefined && props.moreRows === true ? withPartialLastGroup(built, sortedRows) : built
      return withAlwaysGroups(arrived, groupField, alwaysGroups, aggregateFieldList, {collator, direction: groupDirection, order})
    }
    const own = buildClientGroups(sortedRows, groupField, aggregateFieldList, {collator, direction: groupDirection, today, weekStartsOn, timeZone, counted: openRowsOf(allFields)})
    const always = withAlwaysGroups(own, groupField, alwaysGroups, aggregateFieldList, {collator, direction: groupDirection, order: 'sorted'})
    return props.groups === undefined ? always : withGroupSummaries(always, props.groups)
  }, [groupField, mode, sortedRows, props.groups, props.moreRows, alwaysGroups, aggregateFieldList, collator, groupDirection, today, weekStartsOn, timeZone, allFields])

  const collapsedSet = useMemo(() => new Set(collapsed), [collapsed])
  const hints = props.groupEmpty !== undefined
  const items = useMemo(() => flattenItems(sortedRows, groups, getRowId, collapsedSet, hints), [sortedRows, groups, getRowId, collapsedSet, hints])

  const totals = useMemo<DataTableTotalsModel>(() => {
    if (mode === 'server') return {count: props.totals?.count ?? rows.length, aggregates: props.totals?.aggregates ?? {}}
    if (props.totals !== undefined) return {count: props.totals.count, aggregates: props.totals.aggregates ?? aggregateFields(aggregateFieldList, rows)}
    return {count: rows.length, aggregates: aggregateFields(aggregateFieldList, rows)}
  }, [mode, props.totals, rows, aggregateFieldList])

  // Select all and the header state cover every row of the table, collapsed groups included.
  const allIds = useMemo(() => sortedRows.map(getRowId), [sortedRows, getRowId])
  // A range runs over the rows that are shown.
  const shownIds = useMemo(() => rowItems(items).map(item => item.id), [items])
  const rowSelection = useRowSelection({selection, onChange: setSelection, allIds, shownIds})

  const columnViews = buildColumnViews(table, fieldsById, minWidths)

  return {
    labels,
    locale,
    today,
    table,
    fields,
    columnViews,
    totalSize: table.getTotalSize(),
    sort,
    toggleSort: (columnId, additive) => table.getColumn(columnId)?.toggleSorting(undefined, additive),
    resizable: props.onColumnSizeChange !== undefined,
    resize: (columnId, size) => {
      const next = clampSize(columnId, size)
      if (sizes[columnId] !== next) setSizes({...sizes, [columnId]: next})
    },
    previewResize: (columnId, size) => {
      const next = clampSize(columnId, size)
      if (sizes[columnId] !== next) setDraftSizes({...sizes, [columnId]: next})
    },
    commitResize: () => {
      if (draftSizes === null) return
      setSizes(draftSizes)
      setDraftSizes(null)
    },
    groupField,
    groups,
    items,
    rowCount: rows.length,
    aggregateFields: aggregateFieldList,
    totals,
    showFooter: showFooter ?? aggregateFieldList.length > 0,
    toggleGroup: key => setCollapsed(collapsedSet.has(key) ? collapsed.filter(entry => entry !== key) : [...collapsed, key]),
    selectable,
    isSelected: rowSelection.isSelected,
    selectedCount: rowSelection.selectedCount,
    allState: rowSelection.allState,
    toggleAll: rowSelection.toggleAll,
    toggleRow: rowSelection.toggleRow,
    groupState: (group, getId) => rowSelection.stateOf(group.rows.map(getId)),
    toggleGroupSelection: (group, getId) => rowSelection.toggleMany(group.rows.map(getId)),
    hasActions,
  }
}
