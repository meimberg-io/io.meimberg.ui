// The rows of a table as one flat list: group headers and rows in display
// order. Rows of a collapsed group are left out. The virtualiser and the
// keyboard navigation work on this list.

import {aggregateRows, getSortValue, groupKeyReader, groupRows, type GroupKeyOptions} from '../../lib/collection-rows'
import {fieldRoleOf, getFieldValue, type FieldDefinition} from '../../lib/fields'
import {compareGroupKeys, groupKeySortValue, groupKeysOf} from './group-key'
import type {DataTableServerGroup} from './types'

export {NO_GROUP_KEY, getGroupKey} from '../../lib/collection-rows'

export interface GroupModel<Row> {
  key: string
  /** Set by the server; client groups derive their label from the field. */
  label?: string
  rows: Row[]
  count: number
  aggregates: Record<string, number | null>
  /** The group goes on after the rows there are, e.g. before the next cursor: `count` is a lower bound, shown as "50+". */
  partial?: boolean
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

/** The hint in an expanded group without rows (`groupEmpty`); it stands right after the group's header and takes no focus. */
export interface HintItem<Row> {
  kind: 'hint'
  key: string
  groupKey: string
  group: GroupModel<Row>
}

export type ListItem<Row> = RowItem<Row> | GroupItem<Row> | HintItem<Row>

export const rowItemKey = (id: string) => `row:${id}`
export const groupItemKey = (groupKey: string) => `group:${groupKey}`
export const hintItemKey = (groupKey: string) => `hint:${groupKey}`

/** The groups of one grouping field that stand also without rows: `true` every group the field can form, else these keys. */
export type AlwaysGroupKeys = true | readonly string[]

/**
 * Which groups stand also without rows: the keys of `AlwaysGroupKeys` for whatever field the rows are grouped by, or
 * by field id for each grouping field of its own; a field without an entry has none.
 */
export type AlwaysGroups = AlwaysGroupKeys | Readonly<Record<string, AlwaysGroupKeys>>

/** The groups of the field `fieldId` that stand also without rows; `undefined` for none. */
export function alwaysGroupKeysOf(always: AlwaysGroups | undefined, fieldId: string): AlwaysGroupKeys | undefined {
  if (always === undefined || always === true || Array.isArray(always)) return always as AlwaysGroupKeys | undefined
  return Object.hasOwn(always, fieldId) ? (always as Readonly<Record<string, AlwaysGroupKeys>>)[fieldId] : undefined
}

/** The groups of a server answer with those of `always` marked `always`, for the grouping field `fieldId`. */
export function markAlwaysGroups(groups: readonly DataTableServerGroup[], always: AlwaysGroups | undefined, fieldId: string): DataTableServerGroup[] {
  const keys = alwaysGroupKeysOf(always, fieldId)
  if (keys === undefined) return [...groups]
  const marked = keys === true ? null : new Set(keys)
  return groups.map(group => (marked === null || marked.has(group.key) ? {...group, always: true} : group))
}

/** Aggregates of the fields that have one, by field id. */
export function aggregateFields<Row>(fields: readonly FieldDefinition<Row>[], rows: readonly Row[]): Record<string, number | null> {
  return aggregateRows(rows, fields)
}

export interface ClientGroupOptions<Row = unknown> extends GroupKeyOptions {
  collator: Intl.Collator
  direction: 'asc' | 'desc'
  /** The rows a group's count counts, e.g. the open ones (`openRowsOf`); default every row. */
  counted?: (row: Row) => boolean
}

/**
 * The rows a group head counts in a collection with a field `role: 'done'`: the open ones, since a done record asks
 * for nothing. `undefined` without such a field: every row counts.
 */
export function openRowsOf<Row>(fields: readonly FieldDefinition<Row>[]): ((row: Row) => boolean) | undefined {
  const done = fields.find(field => fieldRoleOf(field) === 'done')
  return done === undefined ? undefined : row => getFieldValue(done, row) !== true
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
  {collator, direction, today, weekStartsOn, timeZone, counted}: ClientGroupOptions<Row>,
): GroupModel<Row>[] {
  const fields = [field, ...aggregateFieldsOf.filter(candidate => candidate.id !== field.id)]
  const groups = groupRows(rows, fields, field.id, {locale: collator.resolvedOptions().locale, direction, today, weekStartsOn, timeZone})
  const own = aggregateFieldsOf.some(candidate => candidate.id === field.id)
  return groups.map(group => ({
    key: group.key,
    rows: group.rows,
    count: counted === undefined ? group.count : group.rows.filter(counted).length,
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

export interface AlwaysGroupsOptions {
  collator: Intl.Collator
  direction: 'asc' | 'desc'
  /**
   * `sorted`: the groups stand in the order of the field, as client groups do, and a missing group takes its place
   * among them. `append`: the groups keep their order, as a server sent them, and a missing group comes last.
   */
  order: 'sorted' | 'append'
}

/**
 * `groups` and an empty group for every key of `always` that none of them has, without rows, count 0 and the
 * aggregates of no rows. `true` stands for every key the field can form without rows (`groupKeysOf`); keys by field
 * id count for `field`.
 */
export function withAlwaysGroups<Row>(
  groups: readonly GroupModel<Row>[],
  field: FieldDefinition<Row>,
  always: AlwaysGroups | undefined,
  aggregateFieldsOf: readonly FieldDefinition<Row>[],
  {collator, direction, order}: AlwaysGroupsOptions,
): GroupModel<Row>[] {
  const own = alwaysGroupKeysOf(always, field.id)
  if (own === undefined) return [...groups]
  const keys = own === true ? groupKeysOf(field) : own
  const present = new Set(groups.map(group => group.key))
  const missing = [...new Set(keys)].filter(key => !present.has(key))
  if (missing.length === 0) return [...groups]
  const empty = missing.map((key): GroupModel<Row> => ({key, rows: [], count: 0, aggregates: aggregateFields(aggregateFieldsOf, [])}))
  if (order === 'append') return [...groups, ...empty]
  const byKey = new Map(groups.map(group => [group.key, group]))
  const sortValueOf = (key: string) => {
    const first = byKey.get(key)?.rows[0]
    return first === undefined ? groupKeySortValue(field, key) : getSortValue(field, getFieldValue(field, first))
  }
  // The groups keep the order they came in; a missing group goes before the first one it ranks before.
  const result = [...groups]
  for (const group of empty) {
    const before = result.findIndex(other => compareGroupKeys(field, group.key, other.key, sortValueOf, collator, direction) < 0)
    if (before === -1) result.push(group)
    else result.splice(before, 0, group)
  }
  return result
}

/**
 * `groups` with the group of the last of `rows` marked `partial`: the rows after them, e.g. those of the next cursor,
 * may belong to it as well. The rows arrive in the order of their groups. `groups` itself when no group has a row.
 */
export function withPartialLastGroup<Row>(groups: GroupModel<Row>[], rows: readonly Row[]): GroupModel<Row>[] {
  const last = rows[rows.length - 1]
  if (last === undefined) return groups
  const index = groups.findIndex(group => group.rows.includes(last))
  if (index < 0) return groups
  return groups.map((group, position) => (position === index ? {...group, partial: true} : group))
}

/**
 * Group headers and the rows of expanded groups, or the plain rows when there are no groups. With `hints` an
 * expanded group that has no rows and counts none is followed by its hint.
 */
export function flattenItems<Row>(
  rows: readonly Row[],
  groups: readonly GroupModel<Row>[] | null,
  getRowId: (row: Row) => string,
  collapsed: ReadonlySet<string>,
  hints = false,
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
    if (hints && group.rows.length === 0 && group.count === 0) items.push({kind: 'hint', key: hintItemKey(group.key), groupKey: group.key, group})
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

/**
 * Where the focus lands for a move from `from` to `target`: a hint takes no focus, so the move goes on past it in
 * its direction, and back the other way when nothing lies beyond.
 */
export function focusableIndex<Row>(items: readonly ListItem<Row>[], from: number, target: number): number {
  if (items[target]?.kind !== 'hint') return target
  const step = target >= from ? 1 : -1
  for (let index = target + step; index >= 0 && index < items.length; index += step) if (items[index]!.kind !== 'hint') return index
  for (let index = target - step; index >= 0 && index < items.length; index -= step) if (items[index]!.kind !== 'hint') return index
  return from
}
