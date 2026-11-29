// What a content component reads from the collection around it: the rows in
// the order of the state, the groups with labels and sums (R-10), the
// selection, the row actions of the list page and the states. Row list and
// tiles share it, so both show a collection the way the table does.

import {useCallback, useMemo, type ReactNode} from 'react'
import {useCollectionContext} from '../../hooks/collection-context'
import {useLinkComponent} from '../../hooks/link-context'
import {useListPageContext} from '../../hooks/list-page-context'
import {useLabels, useUiLocale, useUiTimeZone} from '../../i18n/context'
import type {Action, RowActions} from '../../lib/actions'
import type {CollectionDensity} from '../../lib/collection'
import type {GroupKeyOptions} from '../../lib/collection-rows'
import {getAggregateTone, hasAggregate, isColumnField, type FieldDefinition} from '../../lib/fields'
import type {DurationDisplay} from '../../lib/format'
import type {ActionLinkComponent} from '../../molecules/ActionButton'
import {formatAggregate, type CellFormatOptions} from '../data-table/cell-format'
import {defaultGroupLabel} from '../data-table/group-label'
import {defaultLabels as tableLabels} from '../data-table/labels'
import {aggregateFields, buildClientGroups, buildServerGroups, getGroupKey, withGroupSummaries, type GroupModel} from '../data-table/list-model'
import {sortRows} from '../data-table/sort'
import type {DataTableGroupLabelContext, DataTableServerGroup} from '../data-table/types'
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
}

export interface CollectionRecords<Row> {
  rows: Row[]
  getRowId: (row: Row) => string
  groups: RowListGroup<Row>[] | undefined
  groupLabel: ((context: RowListGroupLabelContext<Row>) => ReactNode) | undefined
  groupDescription: ((context: RowListGroupLabelContext<Row>) => string | undefined) | undefined
  groupSummary: ((context: RowListGroupLabelContext<Row>) => ReactNode) | undefined
  groupActions: ((group: RowListGroup<Row>) => Action[]) | undefined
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
  const {fields, rows, mode, state, setSelection, today, weekStartsOn} = collection
  const serverGroups = options.groups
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
    let models: GroupModel<Row>[]
    if (mode !== 'server') {
      const direction = state.sort.find(entry => entry.field === groupField.id)?.direction ?? 'asc'
      const own = buildClientGroups(sorted, groupField, withAggregate, {collator, direction, today, weekStartsOn, timeZone})
      models = summaryGroups === undefined ? own : withGroupSummaries(own, summaryGroups)
    } else if (serverGroups !== undefined) {
      models = buildServerGroups(sorted, groupField, serverGroups, {today, weekStartsOn, timeZone})
    } else {
      models = groupsInArrivalOrder(sorted, groupField, withAggregate, {today, weekStartsOn, timeZone})
    }
    return models.map(model => ({
      key: model.key,
      label: defaultGroupLabel(groupField, model, format, labels.noValue),
      rows: model.rows,
      count: model.count,
      aggregates: withAggregate
        .filter(field => Object.hasOwn(model.aggregates, field.id))
        .map(field => ({
          label: field.label,
          value: formatAggregate(field, model.aggregates[field.id], format),
          tone: getAggregateTone(field, model.aggregates[field.id]),
        })),
    }))
  }, [groupField, state.columns, state.sort, fields, mode, sorted, serverGroups, summaryGroups, collator, locale, durationDisplay, labels, today, weekStartsOn, timeZone])

  // The callers' renderers are called per header at render; the groups above do not depend on them.
  const {groupLabel, groupDescription, groupSummary, groupActions} = options
  const labelsByKey = useMemo(() => new Map((groups ?? []).map(group => [group.key, String(group.label)])), [groups])
  const contextOf = (field: FieldDefinition<Row>, key: string, rows: Row[]): DataTableGroupLabelContext<Row> => ({field, key, rows, label: labelsByKey.get(key) ?? key})

  const linkComponent = useLinkComponent(page.linkComponent)
  const selectable = options.selectable ?? page.bulkActions !== undefined
  const onSelectionChange = useCallback((ids: string[]) => setSelection(ids), [setSelection])

  const records: CollectionRecords<Row> = {
    rows: sorted,
    getRowId: collection.getRowId,
    groups,
    groupLabel: groupLabel && groupField ? context => groupLabel(contextOf(groupField, context.key, context.rows)) : undefined,
    groupDescription: groupDescription && groupField ? context => groupDescription(contextOf(groupField, context.key, context.rows)) : undefined,
    groupSummary: groupSummary && groupField ? context => groupSummary(contextOf(groupField, context.key, context.rows)) : undefined,
    groupActions: groupActions && groupField ? group => groupActions(contextOf(groupField, group.key, group.rows)) : undefined,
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
