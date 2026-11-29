// What a content component reads from the collection around it: the rows in
// the order of the state, the groups with labels and sums (R-10), the
// selection, the row actions of the list page and the states. Row list and
// tiles share it, so both show a collection the way the table does.
//
// The empty state tells "nothing there" from "nothing matches": `emptyAll`
// stands while the collection holds no row at all, else `empty`, by default
// "No matches" while filters or the search narrow the rows.

import {createElement, useCallback, useMemo, type ReactNode} from 'react'
import {useCollectionContext} from '../../hooks/collection-context'
import type {Collection} from '../../hooks/use-collection'
import {useLinkComponent} from '../../hooks/link-context'
import {useListPageContext} from '../../hooks/list-page-context'
import {useLabels, useUiLocale, useUiTimeZone} from '../../i18n/context'
import type {Action, RowActions} from '../../lib/actions'
import type {CollectionDensity} from '../../lib/collection'
import type {GroupKeyOptions} from '../../lib/collection-rows'
import {getAggregateTone, hasAggregate, isColumnField, isFieldEditable, type FieldDefinition} from '../../lib/fields'
import type {DurationDisplay} from '../../lib/format'
import type {ActionLinkComponent} from '../../atoms/ActionButton'
import {EmptyState} from '../../molecules/EmptyState'
import {SearchX} from '../../particles/icons'
import {formatAggregate, type CellFormatOptions} from '../data-table/cell-format'
import {defaultGroupLabel} from '../data-table/group-label'
import {groupMarkOf, groupPressureOf} from '../collection/group-mark'
import {defaultLabels as tableLabels} from '../data-table/labels'
import {groupKeyValue} from '../data-table/group-key'
import {
  aggregateFields,
  buildClientGroups,
  buildServerGroups,
  getGroupKey,
  markAlwaysGroups,
  openRowsOf,
  withAlwaysGroups,
  withGroupSummaries,
  withPartialLastGroup,
  type AlwaysGroups,
  type GroupModel,
} from '../data-table/list-model'
import {sortRows} from '../data-table/sort'
import type {DataTableGroupLabelContext, DataTableServerGroup} from '../data-table/types'
import type {RecordListGroupMove} from './RecordList'
import type {RowListError, RowListGroup, RowListGroupLabelContext} from './types'

/** The duration format a view sets through the display option `duration`, if it names one. */
export function durationDisplayOf(display: Record<string, string>): DurationDisplay | undefined {
  const value = display.duration
  return value === 'hm' || value === 'decimal' ? value : undefined
}

/** The fields a view shows, in its order: `columns`, or every field; a field that is never a column is left out. */
export function visibleFields<Row>(fields: FieldDefinition<Row>[], columns: string[] | null): FieldDefinition<Row>[] {
  if (columns === null) return fields.filter(isColumnField)
  const byId = new Map(fields.map(field => [field.id, field]))
  return columns.map(id => byId.get(id)).filter((field): field is FieldDefinition<Row> => field !== undefined && isColumnField(field))
}

/** Rows in arrival order, split into groups by the value of `field`; sums come from the rows that arrived. */
function groupsInArrivalOrder<Row>(
  rows: readonly Row[],
  field: FieldDefinition<Row>,
  aggregateFieldsOf: readonly FieldDefinition<Row>[],
  options: GroupKeyOptions,
): GroupModel<Row>[] {
  const buckets = new Map<string, Row[]>()
  for (const row of rows) {
    const key = getGroupKey(field, row, options)
    const bucket = buckets.get(key)
    if (bucket) bucket.push(row)
    else buckets.set(key, [row])
  }
  return [...buckets].map(([key, groupRows]) => ({key, rows: groupRows, count: groupRows.length, aggregates: aggregateFields(aggregateFieldsOf, groupRows)}))
}

/** What a move of a row into another group changes: the grouping field of the row and its new value. */
export interface RowGroupChange<Row> {
  row: Row
  /** The field the collection is grouped by. */
  field: FieldDefinition<Row>
  /** The value of the field the row takes in its new group; `null` for the group without a value. */
  value: unknown
  /** Key of the group the row comes from. */
  from: string
  /** Key of the group the row goes into. */
  to: string
}

/** The words of the empty state while filters or the search leave none of the rows there are. */
interface NoMatchesLabels {
  noMatchesTitle: string
  noMatchesDescription: string
}

/** Whether filters or the search of the state narrow the rows. */
function narrowed(collection: Pick<Collection<unknown>, 'state'>): boolean {
  return collection.state.filters.length > 0 || collection.state.search.trim() !== ''
}

/**
 * The empty state of a content component: `emptyAll` while the collection holds no row at all, `empty` while
 * filters or the search leave none, by default "No matches" then; `undefined` for the content's own default.
 * Without the number of rows there are (`unfilteredTotal`, server mode) nothing is there unless filters or the
 * search narrow the rows.
 */
export function collectionEmptyState(
  collection: Pick<Collection<unknown>, 'state' | 'unfilteredTotal'>,
  empty: ReactNode | undefined,
  emptyAll: ReactNode | undefined,
  labels: NoMatchesLabels,
): ReactNode | undefined {
  const nothingThere = collection.unfilteredTotal === undefined ? !narrowed(collection) : collection.unfilteredTotal === 0
  if (nothingThere) return emptyAll ?? empty
  if (empty !== undefined) return empty
  return createElement(EmptyState, {className: 'py-10', icon: SearchX, titleAs: 'p', title: labels.noMatchesTitle, description: labels.noMatchesDescription})
}

export interface CollectionRecordsOptions<Row> {
  /** Server mode: the groups of the answer with their counts and sums. */
  groups?: DataTableServerGroup[]
  /** Renders the label of a group header, with the field the collection is grouped by. */
  groupLabel?: (context: DataTableGroupLabelContext<Row>) => ReactNode
  /** A sentence about one group, with the field the collection is grouped by. */
  groupDescription?: (context: DataTableGroupLabelContext<Row>) => string | undefined
  /** Passive content of one group header. */
  groupSummary?: (context: DataTableGroupLabelContext<Row>) => ReactNode
  /** The actions of one group. */
  groupActions?: (group: DataTableGroupLabelContext<Row>) => Action[]
  /** Overrides the row actions of the list page. */
  rowActions?: (row: Row) => RowActions
  /** Overrides how the list page opens a row. */
  onRowOpen?: (row: Row) => void
  /** Overrides the address of a row the list page gives. */
  rowHref?: (row: Row) => string
  /** Offers selection also without bulk actions on the list page. */
  selectable?: boolean
  /** Groups that stand also without rows: keys of the grouping field, `true` for every group it can form, or by field id. */
  alwaysGroups?: AlwaysGroups
  /** What an expanded group without rows shows under its header. */
  groupEmpty?: (context: DataTableGroupLabelContext<Row>) => ReactNode
  /**
   * Moves a row into another group: the row, the grouping field and its new value. Offered while the collection is
   * grouped by a field that is `editable` for the row and whose groups are values of it.
   */
  onRowGroupChange?: (change: RowGroupChange<Row>) => void | Promise<void>
  /** The empty state while filters or the search leave no row. */
  empty?: ReactNode
  /** The empty state while the collection holds no row at all. */
  emptyAll?: ReactNode
  /** The words of the default "No matches". */
  labels?: NoMatchesLabels
}

export interface CollectionRecords<Row> {
  rows: Row[]
  getRowId: (row: Row) => string
  groups: RowListGroup<Row>[] | undefined
  groupLabel: ((context: RowListGroupLabelContext<Row>) => ReactNode) | undefined
  groupDescription: ((context: RowListGroupLabelContext<Row>) => string | undefined) | undefined
  groupSummary: ((context: RowListGroupLabelContext<Row>) => ReactNode) | undefined
  groupActions: ((group: RowListGroup<Row>) => Action[]) | undefined
  groupEmpty: ((context: RowListGroupLabelContext<Row>) => ReactNode) | undefined
  groupMove: RecordListGroupMove<Row> | undefined
  empty: ReactNode | undefined
  selection: string[] | undefined
  onSelectionChange: ((ids: string[]) => void) | undefined
  rowActions: ((row: Row) => RowActions) | undefined
  onRowOpen: ((row: Row) => void) | undefined
  rowHref: ((row: Row) => string) | undefined
  linkComponent: ActionLinkComponent
  currentRowId: string | null | undefined
  loading: boolean
  error: RowListError | null
}

export interface CollectionRecordsResult<Row> {
  /** The props of the list, to spread onto it. */
  records: CollectionRecords<Row>
  density: CollectionDensity
  /** The context the renderers of a group receive, with the field the collection is grouped by; `undefined` without grouping. */
  groupContext: ((group: RowListGroup<Row>) => DataTableGroupLabelContext<Row>) | undefined
}

export function useCollectionRecords<Row>(options: CollectionRecordsOptions<Row> = {}): CollectionRecordsResult<Row> {
  const collection = useCollectionContext<Row>()
  const page = useListPageContext<Row>()
  const locale = useUiLocale()
  const timeZone = useUiTimeZone()
  const labels = useLabels('dataTable', tableLabels)
  const collator = useMemo(() => new Intl.Collator(locale), [locale])
  const {fields, rows, mode, state, setSelection, today, weekStartsOn, nextCursor} = collection
  const serverGroups = options.groups
  const {alwaysGroups} = options
  // A collection that pages in the client hands out one page: its summary speaks for the whole groups.
  const summaryGroups = collection.summary?.groups

  const sorted = useMemo(() => (mode === 'server' ? rows : sortRows(rows, fields, state.sort, collator)), [mode, rows, fields, state.sort, collator])

  const durationDisplay = durationDisplayOf(state.display)
  const groupField = useMemo(
    () => (state.grouping === null ? undefined : fields.find(field => field.id === state.grouping)),
    [state.grouping, fields],
  )
  const groups = useMemo<RowListGroup<Row>[] | undefined>(() => {
    if (groupField === undefined) return undefined
    const withAggregate = visibleFields(fields, state.columns).filter(hasAggregate)
    const format: CellFormatOptions = {locale, durationDisplay, labels}
    const direction = state.sort.find(entry => entry.field === groupField.id)?.direction ?? 'asc'
    // A missing group takes its place in the order of the field, unless the server sent the groups in an order of its own.
    const always = {collator, direction, order: 'sorted'} as const
    let models: GroupModel<Row>[]
    if (mode !== 'server') {
      const own = withAlwaysGroups(
        buildClientGroups(sorted, groupField, withAggregate, {collator, direction, today, weekStartsOn, timeZone, counted: openRowsOf(fields)}),
        groupField,
        alwaysGroups,
        withAggregate,
        always,
      )
      models = summaryGroups === undefined ? own : withGroupSummaries(own, summaryGroups)
    } else if (serverGroups !== undefined) {
      const marked = markAlwaysGroups(serverGroups, alwaysGroups, groupField.id)
      models = withAlwaysGroups(buildServerGroups(sorted, groupField, marked, {today, weekStartsOn, timeZone}), groupField, alwaysGroups, withAggregate, {...always, order: 'append'})
    } else {
      const arrived = groupsInArrivalOrder(sorted, groupField, withAggregate, {today, weekStartsOn, timeZone})
      // Before the next cursor the group of the last row may go on: its count is the rows loaded so far.
      const continues = typeof nextCursor === 'string' && nextCursor !== ''
      models = withAlwaysGroups(continues ? withPartialLastGroup(arrived, sorted) : arrived, groupField, alwaysGroups, withAggregate, always)
    }
    return models.map(model => ({
      key: model.key,
      label: defaultGroupLabel(groupField, model, format, labels.noValue),
      mark: groupMarkOf(groupField, model.key, model.rows),
      pressure: groupPressureOf(groupField, model.key),
      rows: model.rows,
      count: model.count,
      ...(model.partial === true ? {partial: true} : {}),
      aggregates: withAggregate
        .filter(field => Object.hasOwn(model.aggregates, field.id))
        .map(field => ({
          label: field.label,
          value: formatAggregate(field, model.aggregates[field.id], format),
          tone: getAggregateTone(field, model.aggregates[field.id]),
        })),
    }))
  }, [groupField, state.columns, state.sort, fields, mode, sorted, serverGroups, summaryGroups, alwaysGroups, nextCursor, collator, locale, durationDisplay, labels, today, weekStartsOn, timeZone])

  // The callers' renderers are called per header at render; the groups above do not depend on them.
  const {groupLabel, groupDescription, groupSummary, groupActions, groupEmpty, onRowGroupChange} = options
  const labelsByKey = useMemo(() => new Map((groups ?? []).map(group => [group.key, String(group.label)])), [groups])
  const contextOf = (field: FieldDefinition<Row>, key: string, rows: Row[]): DataTableGroupLabelContext<Row> => ({field, key, rows, label: labelsByKey.get(key) ?? key})

  const linkComponent = useLinkComponent(page.linkComponent)
  const selectable = options.selectable ?? page.bulkActions !== undefined
  const onSelectionChange = useCallback((ids: string[]) => setSelection(ids), [setSelection])

  // A row changes its group when the grouping field is editable for it and a group stands for one value of the field.
  const rowsByGroup = useMemo(() => new Map((groups ?? []).map(group => [group.key, group.rows])), [groups])
  const groupMove: RecordListGroupMove<Row> | undefined =
    onRowGroupChange && groupField
      ? {
          canMove: row => isFieldEditable(groupField, row),
          accepts: (_, key) => groupKeyValue(groupField, key, rowsByGroup.get(key)) !== null,
          label: key => labelsByKey.get(key) ?? key,
          move: (row, key) => {
            const target = groupKeyValue(groupField, key, rowsByGroup.get(key))
            if (target === null) return
            const from = getGroupKey(groupField, row, {today, weekStartsOn, timeZone})
            return onRowGroupChange({row, field: groupField, value: target.value, from, to: key})
          },
        }
      : undefined

  const records: CollectionRecords<Row> = {
    rows: sorted,
    getRowId: collection.getRowId,
    groups,
    groupLabel: groupLabel && groupField ? context => groupLabel(contextOf(groupField, context.key, context.rows)) : undefined,
    groupDescription: groupDescription && groupField ? context => groupDescription(contextOf(groupField, context.key, context.rows)) : undefined,
    groupSummary: groupSummary && groupField ? context => groupSummary(contextOf(groupField, context.key, context.rows)) : undefined,
    groupActions: groupActions && groupField ? group => groupActions(contextOf(groupField, group.key, group.rows)) : undefined,
    groupEmpty: groupEmpty && groupField ? context => groupEmpty(contextOf(groupField, context.key, context.rows)) : undefined,
    groupMove,
    empty: collectionEmptyState(collection, options.empty, options.emptyAll, options.labels ?? labels),
    selection: selectable ? collection.selection : undefined,
    onSelectionChange: selectable ? onSelectionChange : undefined,
    rowActions: options.rowActions ?? page.rowActions,
    onRowOpen: options.onRowOpen ?? page.onRowOpen,
    rowHref: options.rowHref ?? page.rowHref,
    linkComponent,
    currentRowId: page.openRowId,
    loading: collection.loading,
    error: collection.error,
  }
  return {records, density: state.density, groupContext: groupField ? group => contextOf(groupField, group.key, group.rows) : undefined}
}
