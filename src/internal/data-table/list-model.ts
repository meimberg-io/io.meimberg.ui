// The rows of a table as one flat list: group headers and rows in display
// order. Rows of a collapsed group are left out. The virtualiser and the
// keyboard navigation work on this list.

import {aggregateRows, groupKeyReader, groupRows, type GroupKeyOptions} from '../../lib/collection-rows'
import type {FieldDefinition} from '../../lib/fields'
import type {DataTableServerGroup} from './types'

export {NO_GROUP_KEY, getGroupKey} from '../../lib/collection-rows'

export interface GroupModel<Row> {
  key: string
  /** Set by the server; client groups derive their label from the field. */
  label?: string
  rows: Row[]
  count: number
  aggregates: Record<string, number | null>
}

export interface RowItem<Row> {
  kind: 'row'
  key: string
  id: string
  row: Row
  /** Key of the group the row belongs to; `null` in an ungrouped table. */
  groupKey: string | null
}

export interface GroupItem<Row> {
  kind: 'group'
  key: string
  groupKey: string
  group: GroupModel<Row>
  collapsed: boolean
}

export type ListItem<Row> = RowItem<Row> | GroupItem<Row>

export const rowItemKey = (id: string) => `row:${id}`
export const groupItemKey = (groupKey: string) => `group:${groupKey}`

/** Aggregates of the fields that have one, by field id. */
export function aggregateFields<Row>(fields: readonly FieldDefinition<Row>[], rows: readonly Row[]): Record<string, number | null> {
  return aggregateRows(rows, fields)
}

export interface ClientGroupOptions extends GroupKeyOptions {
  collator: Intl.Collator
  direction: 'asc' | 'desc'
}

/**
 * Splits `rows` into groups with `groupRows` of `lib/collection-rows`: the
 * order of the rows inside a group is kept, groups follow the sort order of
 * the grouping field, rows without a value form the last group. A group
 * carries the aggregates of `aggregateFieldsOf` and no label; the header
 * derives it from the field.
 */
export function buildClientGroups<Row>(
  rows: readonly Row[],
  field: FieldDefinition<Row>,
  aggregateFieldsOf: readonly FieldDefinition<Row>[],
  {collator, direction, today, weekStartsOn, timeZone}: ClientGroupOptions,
): GroupModel<Row>[] {
  const fields = [field, ...aggregateFieldsOf.filter(candidate => candidate.id !== field.id)]
  const groups = groupRows(rows, fields, field.id, {locale: collator.resolvedOptions().locale, direction, today, weekStartsOn, timeZone})
  const own = aggregateFieldsOf.some(candidate => candidate.id === field.id)
  return groups.map(group => ({
    key: group.key,
    rows: group.rows,
    count: group.count,
    aggregates: own ? group.aggregates : Object.fromEntries(Object.entries(group.aggregates).filter(([id]) => id !== field.id)),
  }))
}

/**
 * Counts and aggregates of client groups from `summaries`, by key: for a
 * table that shows one page of a longer list, where the header of a group
 * speaks for the whole group. A group no summary names keeps its own numbers.
 */
export function withGroupSummaries<Row>(groups: GroupModel<Row>[], summaries: readonly DataTableServerGroup[]): GroupModel<Row>[] {
  const byKey = new Map(summaries.map(summary => [summary.key, summary]))
  return groups.map(group => {
    const summary = byKey.get(group.key)
    return summary === undefined ? group : {...group, count: summary.count, aggregates: summary.aggregates ?? group.aggregates}
  })
}

/**
 * Assigns `rows` to the groups the server sent, in the server's order. A
 * group without rows among `rows` is left out unless it is marked `always`:
 * `rows` is one page, and a page shows the headers of its own rows. Rows
 * whose key no group names form a group of their own after the others.
 */
export function buildServerGroups<Row>(
  rows: readonly Row[],
  field: FieldDefinition<Row>,
  groups: readonly DataTableServerGroup[],
  options: GroupKeyOptions = {},
): GroupModel<Row>[] {
  const readKey = groupKeyReader(field, options)
  const buckets = new Map<string, Row[]>(groups.map(group => [group.key, []]))
  const unmatched = new Map<string, Row[]>()
  for (const row of rows) {
    const key = readKey(row)
    const bucket = buckets.get(key)
    if (bucket) bucket.push(row)
    else if (unmatched.has(key)) unmatched.get(key)!.push(row)
    else unmatched.set(key, [row])
  }
  const result: GroupModel<Row>[] = groups
    .filter(group => group.always === true || buckets.get(group.key)!.length > 0)
    .map(group => ({
      key: group.key,
      label: group.label,
      rows: buckets.get(group.key)!,
      count: group.count,
      aggregates: group.aggregates ?? {},
    }))
  for (const [key, groupRowsOf] of unmatched) {
    result.push({key, label: key, rows: groupRowsOf, count: groupRowsOf.length, aggregates: {}})
  }
  return result
}

/** Group headers and the rows of expanded groups, or the plain rows when there are no groups. */
export function flattenItems<Row>(
  rows: readonly Row[],
  groups: readonly GroupModel<Row>[] | null,
  getRowId: (row: Row) => string,
  collapsed: ReadonlySet<string>,
): ListItem<Row>[] {
  if (groups === null) {
    return rows.map(row => {
      const id = getRowId(row)
      return {kind: 'row', key: rowItemKey(id), id, row, groupKey: null}
    })
  }
  const items: ListItem<Row>[] = []
  for (const group of groups) {
    const isCollapsed = collapsed.has(group.key)
    items.push({kind: 'group', key: groupItemKey(group.key), groupKey: group.key, group, collapsed: isCollapsed})
    if (isCollapsed) continue
    for (const row of group.rows) {
      const id = getRowId(row)
      items.push({kind: 'row', key: rowItemKey(id), id, row, groupKey: group.key})
    }
  }
  return items
}

export function indexItemsByKey<Row>(items: readonly ListItem<Row>[]): Map<string, number> {
  return new Map(items.map((item, index) => [item.key, index]))
}

export function rowItems<Row>(items: readonly ListItem<Row>[]): RowItem<Row>[] {
  return items.filter((item): item is RowItem<Row> => item.kind === 'row')
}
