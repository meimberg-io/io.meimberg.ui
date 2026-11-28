// The state and derived data of a table, shared by the table view and the
// card view: which fields are visible, the sorted rows, the groups, the flat
// list of group headers and rows, the selection and the column geometry.

import {useMemo, useRef} from 'react'
import {isNumericField, type FieldDefinition} from '../../lib/fields'
import {useLabels, useUiLocale} from '../../i18n/context'
import {aggregateFields, buildClientGroups, buildServerGroups, flattenItems, rowItems, type GroupModel, type ListItem} from './list-model'
import {defaultLabels, type DataTableLabels} from './labels'
import {checkStateOf, rangeBetween, setSelected, type CheckState} from './selection'
import {ACTIONS_COLUMN_ID, SELECT_COLUMN_ID, maxSizeOf, minSizeOf, useTableModel, type TableInstance} from './table-model'
import type {DataTableProps, DataTableServerGroup, DataTableSort} from './types'
import {useControllable} from './useControllable'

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
  table: TableInstance<Row>
  fields: FieldDefinition<Row>[]
  columnViews: ColumnView<Row>[]
  totalSize: number
  sort: DataTableSort[]
  toggleSort: (columnId: string, additive: boolean) => void
  resizable: boolean
  resize: (columnId: string, size: number) => void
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
  hasActions: boolean
}

function buildColumnViews<Row extends object>(table: TableInstance<Row>, fieldsById: Map<string, FieldDefinition<Row>>): ColumnView<Row>[] {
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
      minSize: field ? minSizeOf(field) : column.getSize(),
      maxSize: field ? maxSizeOf(field) : column.getSize(),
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

export function useDataTable<Row extends object>(props: DataTableProps<Row>): DataTableModel<Row> {
  const {fields: allFields, rows, getRowId, columns, pinned, mode = 'client', grouping = null, rowActions, showFooter} = props
  const locale = useUiLocale()
  const labels = useLabels('dataTable', defaultLabels, props.labels)
  const collator = useMemo(() => new Intl.Collator(locale), [locale])

  const columnsKey = columns?.join('\u0000')
  const fields = useMemo(() => {
    if (columns === undefined) return allFields
    const byId = new Map(allFields.map(field => [field.id, field]))
    return columns.map(id => byId.get(id)).filter((field): field is FieldDefinition<Row> => field !== undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `columnsKey` stands for the content of `columns`
  }, [allFields, columnsKey])
  const fieldsById = useMemo(() => new Map(fields.map(field => [field.id, field])), [fields])
  const pinnedFields = useMemo(() => (pinned ?? []).filter(id => fieldsById.has(id)), [pinned, fieldsById])

  const [sort, setSort] = useControllable<DataTableSort[]>(props.sort, props.onSortChange, [])
  const [sizes, setSizes] = useControllable<Record<string, number>>(props.columnSizes, props.onColumnSizeChange, {})
  const [collapsed, setCollapsed] = useControllable<string[]>(props.collapsedGroups, props.onCollapsedGroupsChange, [])
  const [selection, setSelection] = useControllable<string[]>(props.selection, props.onSelectionChange, [])
  const selectable = props.selection !== undefined || props.onSelectionChange !== undefined
  const hasActions = rowActions !== undefined

  const table = useTableModel<Row>({
    fields,
    rows,
    getRowId,
    mode,
    locale,
    sort,
    onSortChange: setSort,
    sizes,
    onSizesChange: setSizes,
    pinned: pinnedFields,
    selectable,
    hasActions,
  })

  const modelRows = table.getRowModel().rows
  const sortedRows = useMemo(() => modelRows.map(row => row.original), [modelRows])

  const groupField = grouping === null ? null : (allFields.find(field => field.id === grouping) ?? null)
  const aggregateFieldList = useMemo(() => fields.filter(field => isNumericField(field) && field.aggregate !== undefined), [fields])
  const groupDirection = sort.find(entry => entry.field === grouping)?.direction ?? 'asc'
  const groups = useMemo(() => {
    if (groupField === null) return null
    if (mode === 'server') return buildServerGroups(sortedRows, groupField, props.groups ?? NO_SERVER_GROUPS)
    return buildClientGroups(sortedRows, groupField, aggregateFieldList, {collator, direction: groupDirection})
  }, [groupField, mode, sortedRows, props.groups, aggregateFieldList, collator, groupDirection])

  const collapsedSet = useMemo(() => new Set(collapsed), [collapsed])
  const items = useMemo(() => flattenItems(sortedRows, groups, getRowId, collapsedSet), [sortedRows, groups, getRowId, collapsedSet])

  const totals = useMemo<DataTableTotalsModel>(() => {
    if (mode === 'server') return {count: props.totals?.count ?? rows.length, aggregates: props.totals?.aggregates ?? {}}
    return {count: rows.length, aggregates: aggregateFields(aggregateFieldList, rows)}
  }, [mode, props.totals, rows, aggregateFieldList])

  const selectedSet = useMemo(() => new Set(selection), [selection])
  // Select all and the header state cover every row of the table, collapsed groups included.
  const allIds = useMemo(() => sortedRows.map(getRowId), [sortedRows, getRowId])
  // A range runs over the rows that are shown.
  const shownIds = useMemo(() => rowItems(items).map(item => item.id), [items])
  const allState = checkStateOf(allIds, selectedSet)
  const anchor = useRef<string | null>(null)

  const columnViews = buildColumnViews(table, fieldsById)

  return {
    labels,
    locale,
    table,
    fields,
    columnViews,
    totalSize: table.getTotalSize(),
    sort,
    toggleSort: (columnId, additive) => table.getColumn(columnId)?.toggleSorting(undefined, additive),
    resizable: props.onColumnSizeChange !== undefined,
    resize: (columnId, size) => {
      const field = fieldsById.get(columnId)
      const next = field ? Math.min(maxSizeOf(field), Math.max(minSizeOf(field), Math.round(size))) : Math.max(0, Math.round(size))
      if (sizes[columnId] !== next) setSizes({...sizes, [columnId]: next})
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
    isSelected: id => selectedSet.has(id),
    selectedCount: selection.length,
    allState,
    toggleAll: () => setSelection(setSelected(selection, allIds, allState !== true)),
    toggleRow: (id, range) => {
      const on = !selectedSet.has(id)
      const ids = range && anchor.current !== null ? rangeBetween(shownIds, anchor.current, id) : [id]
      anchor.current = id
      setSelection(setSelected(selection, ids, on))
    },
    groupState: (group, getId) => checkStateOf(group.rows.map(getId), selectedSet),
    toggleGroupSelection: (group, getId) => {
      const ids = group.rows.map(getId)
      setSelection(setSelected(selection, ids, checkStateOf(ids, selectedSet) !== true))
    },
    hasActions,
  }
}
