import {describe, expect, it} from 'vitest'
import {getWorkOrderId, makeServerExample, makeWorkOrder, workOrderFields, type WorkOrder} from './story-data'
import {
  NO_GROUP_KEY,
  aggregateFields,
  alwaysGroupKeysOf,
  buildClientGroups,
  buildServerGroups,
  flattenItems,
  getGroupKey,
  groupItemKey,
  markAlwaysGroups,
  indexItemsByKey,
  rowItemKey,
  rowItems,
  withAlwaysGroups,
} from './list-model'

const status = workOrderFields.find(field => field.id === 'status')!
const owner = workOrderFields.find(field => field.id === 'owner')!
const collator = new Intl.Collator('en-US')

function order(id: string, overrides: Partial<WorkOrder> = {}): WorkOrder {
  return {...makeWorkOrder(0), id, ...overrides}
}

const rows = [
  order('a', {status: 'done', budget: 100}),
  order('b', {status: 'open', budget: 50}),
  order('c', {status: 'done', budget: 25}),
  order('d', {status: 'active', budget: 10}),
]

describe('getGroupKey', () => {
  it('uses the option value, the reference id or the empty key', () => {
    expect(getGroupKey(status, rows[0]!)).toBe('done')
    expect(getGroupKey(owner, order('x', {owner: {id: 'p-9', label: 'Someone'}}))).toBe('p-9')
    const due = workOrderFields.find(field => field.id === 'due')!
    expect(getGroupKey(due, order('x', {due: null}))).toBe(NO_GROUP_KEY)
  })
})

describe('buildClientGroups', () => {
  const aggregates = workOrderFields.filter(field => field.id === 'budget')

  it('orders groups like the options of a select field and keeps the row order inside', () => {
    const groups = buildClientGroups(rows, status, aggregates, {collator, direction: 'asc'})
    expect(groups.map(group => group.key)).toEqual(['open', 'active', 'done'])
    expect(groups[2]!.rows.map(getWorkOrderId)).toEqual(['a', 'c'])
  })

  it('reverses the order for a descending sort of the grouping field', () => {
    const groups = buildClientGroups(rows, status, aggregates, {collator, direction: 'desc'})
    expect(groups.map(group => group.key)).toEqual(['done', 'active', 'open'])
  })

  it('counts rows and aggregates each group', () => {
    const groups = buildClientGroups(rows, status, aggregates, {collator, direction: 'asc'})
    expect(groups.map(group => group.count)).toEqual([1, 1, 2])
    expect(groups[2]!.aggregates).toEqual({budget: 125})
  })

  it('puts rows without a value in the last group in both directions', () => {
    const due = workOrderFields.find(field => field.id === 'due')!
    const dated = [order('1', {due: null}), order('2', {due: '2026-02-01'}), order('3', {due: '2026-01-01'})]
    expect(buildClientGroups(dated, due, [], {collator, direction: 'asc'}).map(group => group.key)).toEqual(['2026-01-01', '2026-02-01', NO_GROUP_KEY])
    expect(buildClientGroups(dated, due, [], {collator, direction: 'desc'}).map(group => group.key)).toEqual(['2026-02-01', '2026-01-01', NO_GROUP_KEY])
  })

  it('orders reference groups by label', () => {
    const people = [
      order('1', {owner: {id: 'z', label: 'Zed'}}),
      order('2', {owner: {id: 'a', label: 'Abe'}}),
    ]
    expect(buildClientGroups(people, owner, [], {collator, direction: 'asc'}).map(group => group.key)).toEqual(['a', 'z'])
  })
})

describe('buildServerGroups', () => {
  const server = makeServerExample(rows)

  it('keeps the order, labels, counts and aggregates of the server', () => {
    const groups = buildServerGroups(server.rows, status, server.groups)
    expect(groups.map(group => [group.key, group.label, group.count])).toEqual([
      ['open', 'Open', 1],
      ['active', 'In progress', 1],
      ['done', 'Done', 2],
    ])
    expect(groups[2]!.aggregates.budget).toBe(125)
    expect(groups[2]!.rows.map(getWorkOrderId)).toEqual(['a', 'c'])
  })

  // `rows` is one page of the answer: a page shows the headers of its own rows, and of the groups marked `always`.
  it('leaves out a group without loaded rows unless it is marked always, and appends rows of unknown keys as a group of their own', () => {
    const page = [order('x', {status: 'blocked'}), order('y', {status: 'open'})]
    const groups = buildServerGroups(page, status, [
      {key: 'open', label: 'Open', count: 4},
      {key: 'active', label: 'In progress', count: 9},
      {key: 'done', label: 'Done', count: 7, always: true},
    ])
    expect(groups.map(group => [group.key, group.count, group.rows.length])).toEqual([
      ['open', 4, 1],
      ['done', 7, 0],
      ['blocked', 1, 1],
    ])
  })
})

describe('aggregateFields', () => {
  it('aggregates only fields that define an aggregate', () => {
    expect(aggregateFields(workOrderFields, rows)).toEqual({
      hoursPlanned: rows.reduce((sum, row) => sum + row.hoursPlanned, 0),
      hoursBooked: rows.reduce((sum, row) => sum + row.hoursBooked, 0),
      budget: 185,
    })
  })
})

describe('flattenItems', () => {
  const groups = buildClientGroups(rows, status, [], {collator, direction: 'asc'})

  it('lists the plain rows when there are no groups', () => {
    const items = flattenItems(rows, null, getWorkOrderId, new Set())
    expect(items.map(item => item.key)).toEqual(['row:a', 'row:b', 'row:c', 'row:d'])
    expect(items.every(item => item.kind === 'row' && item.groupKey === null)).toBe(true)
  })

  it('lists each group header followed by its rows', () => {
    const items = flattenItems(rows, groups, getWorkOrderId, new Set())
    expect(items.map(item => item.key)).toEqual([
      groupItemKey('open'),
      rowItemKey('b'),
      groupItemKey('active'),
      rowItemKey('d'),
      groupItemKey('done'),
      rowItemKey('a'),
      rowItemKey('c'),
    ])
  })

  it('leaves out the rows of collapsed groups and marks the header', () => {
    const items = flattenItems(rows, groups, getWorkOrderId, new Set(['done', 'open']))
    expect(items.map(item => item.key)).toEqual(['group:open', 'group:active', 'row:d', 'group:done'])
    expect(items.filter(item => item.kind === 'group').map(item => item.kind === 'group' && item.collapsed)).toEqual([true, false, true])
  })

  it('maps keys to indexes and back, also after the list changes', () => {
    const expanded = flattenItems(rows, groups, getWorkOrderId, new Set())
    const collapsed = flattenItems(rows, groups, getWorkOrderId, new Set(['open']))
    const byKey = indexItemsByKey(expanded)
    expect(expanded.every((item, index) => byKey.get(item.key) === index)).toBe(true)
    const afterCollapse = indexItemsByKey(collapsed)
    expect(afterCollapse.get('row:b')).toBeUndefined()
    expect(afterCollapse.get('group:active')).toBe(1)
    expect(new Set(expanded.map(item => item.key)).size).toBe(expanded.length)
  })

  it('extracts the rows in display order', () => {
    expect(rowItems(flattenItems(rows, groups, getWorkOrderId, new Set(['open']))).map(item => item.id)).toEqual(['d', 'a', 'c'])
  })

  it('handles a large list', () => {
    const many = Array.from({length: 10_000}, (_, index) => order(`o-${index}`, {status: index % 2 === 0 ? 'open' : 'done'}))
    const bigGroups = buildClientGroups(many, status, [], {collator, direction: 'asc'})
    const items = flattenItems(many, bigGroups, getWorkOrderId, new Set(['done']))
    expect(items).toHaveLength(5_000 + 2)
  })
})

describe('groups that stand without rows (gaps 137, 138)', () => {
  it('reads the keys for the grouping field from the keys of every field or from the entry of the field', () => {
    expect(alwaysGroupKeysOf(undefined, 'status')).toBeUndefined()
    expect(alwaysGroupKeysOf(true, 'status')).toBe(true)
    expect(alwaysGroupKeysOf(['open'], 'status')).toEqual(['open'])
    expect(alwaysGroupKeysOf({status: ['open'], owner: true}, 'status')).toEqual(['open'])
    expect(alwaysGroupKeysOf({owner: true}, 'status')).toBeUndefined()
  })

  it('adds the groups of the grouping field only and marks only its keys in a server answer', () => {
    const groups = buildClientGroups(rows, status, [], {collator, direction: 'asc'})
    const always = {status: ['blocked']}
    expect(withAlwaysGroups(groups, status, always, [], {collator, direction: 'asc', order: 'sorted'}).map(group => group.key)).toContain('blocked')
    expect(withAlwaysGroups(groups, status, {owner: true}, [], {collator, direction: 'asc', order: 'sorted'})).toEqual(groups)
    const open = {key: 'open', label: 'Open', count: 1}
    const blocked = {key: 'blocked', label: 'Blocked', count: 0}
    expect(markAlwaysGroups([open, blocked], always, 'status')).toEqual([open, {...blocked, always: true}])
    expect(markAlwaysGroups([open], always, 'owner')).toEqual([open])
  })
})
