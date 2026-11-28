// The rows of a table as one flat list: group headers and rows in display
// order. Rows of a collapsed group are left out. The virtualiser and the
// keyboard navigation work on this list.

import {aggregateField, getFieldValue, isNumericField, type FieldDefinition, type FieldReference} from '../../lib/fields'
import {compareSortValues, getSortValue} from './sort'
import type {DataTableServerGroup} from './types'

/** Group key of rows without a value in the grouping field. */
export const NO_GROUP_KEY = ''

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

/** The group key of a row: the value of the grouping field as text, `NO_GROUP_KEY` when missing. */
export function getGroupKey<Row>(field: FieldDefinition<Row>, row: Row): string {
  const value = getFieldValue(field, row)
  if (value == null || value === '' || (typeof value === 'number' && Number.isNaN(value))) return NO_GROUP_KEY
  if (field.type === 'reference' || field.type === 'person') return (value as FieldReference).id
  if (field.type === 'dateRange') return (value as {from: string | null}).from ?? NO_GROUP_KEY
  return String(value)
}

/** Aggregates of the fields that have one, by field id. */
export function aggregateFields<Row>(fields: readonly FieldDefinition<Row>[], rows: readonly Row[]): Record<string, number | null> {
  const result: Record<string, number | null> = {}
  for (const field of fields) {
    if (isNumericField(field) && field.aggregate !== undefined) result[field.id] = aggregateField(field, rows as Row[])
  }
  return result
}

export interface ClientGroupOptions {
  collator: Intl.Collator
  direction: 'asc' | 'desc'
}

/**
 * Splits `rows` into groups, keeping the order of the rows inside each group.
 * Groups follow the sort order of the grouping field; rows without a value
 * form the last group.
 */
export function buildClientGroups<Row>(
  rows: readonly Row[],
  field: FieldDefinition<Row>,
  aggregateFieldsOf: readonly FieldDefinition<Row>[],
  {collator, direction}: ClientGroupOptions,
): GroupModel<Row>[] {
  const buckets = new Map<string, Row[]>()
  for (const row of rows) {
    const key = getGroupKey(field, row)
    const bucket = buckets.get(key)
    if (bucket) bucket.push(row)
    else buckets.set(key, [row])
  }
  const sign = direction === 'desc' ? -1 : 1
  const keys = [...buckets.keys()].sort((a, b) => {
    if (a === NO_GROUP_KEY || b === NO_GROUP_KEY) return a === b ? 0 : a === NO_GROUP_KEY ? 1 : -1
    const first = getSortValue(field, getFieldValue(field, buckets.get(a)![0]!))
    const second = getSortValue(field, getFieldValue(field, buckets.get(b)![0]!))
    return sign * compareSortValues(first, second, collator)
  })
  return keys.map(key => {
    const groupRows = buckets.get(key)!
    return {key, rows: groupRows, count: groupRows.length, aggregates: aggregateFields(aggregateFieldsOf, groupRows)}
  })
}

/**
 * Assigns `rows` to the groups the server sent, in the server's order. Rows
 * whose key no group names form a group of their own after the others.
 */
export function buildServerGroups<Row>(
  rows: readonly Row[],
  field: FieldDefinition<Row>,
  groups: readonly DataTableServerGroup[],
): GroupModel<Row>[] {
  const buckets = new Map<string, Row[]>(groups.map(group => [group.key, []]))
  const unmatched = new Map<string, Row[]>()
  for (const row of rows) {
    const key = getGroupKey(field, row)
    const bucket = buckets.get(key)
    if (bucket) bucket.push(row)
    else if (unmatched.has(key)) unmatched.get(key)!.push(row)
    else unmatched.set(key, [row])
  }
  const result: GroupModel<Row>[] = groups.map(group => ({
    key: group.key,
    label: group.label,
    rows: buckets.get(group.key)!,
    count: group.count,
    aggregates: group.aggregates ?? {},
  }))
  for (const [key, groupRows] of unmatched) {
    result.push({key, label: key, rows: groupRows, count: groupRows.length, aggregates: {}})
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
