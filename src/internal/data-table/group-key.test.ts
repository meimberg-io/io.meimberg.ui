import {describe, expect, it} from 'vitest'
import {defineFields, type FieldDefinition} from '../../lib/fields'
import {groupKeyValue, groupKeysOf} from './group-key'
import {flattenItems, focusableIndex, withAlwaysGroups, type GroupModel} from './list-model'

interface Item {
  id: string
  stage: string | null
  done: boolean
  owner: {id: string; label: string} | null
  due: string | null
}

const [stage, done, owner, due] = defineFields<Item>([
  {
    id: 'stage',
    label: 'Stage',
    type: 'select',
    options: [
      {value: 'idea', label: 'Idea'},
      {value: 'draft', label: 'Draft'},
      {value: 'final', label: 'Final'},
    ],
  },
  {id: 'done', label: 'Done', type: 'boolean'},
  {id: 'owner', label: 'Owner', type: 'person', options: [{id: 'u1', label: 'Ada Muster'}]},
  {id: 'due', label: 'Due', type: 'date'},
]) as FieldDefinition<Item>[]
const dueBy: FieldDefinition<Item> = {id: 'due', label: 'Due', type: 'date', groupBy: 'week'}
const byAge: FieldDefinition<Item> = {id: 'due', label: 'Due', type: 'date', groupBy: 'age'}

const collator = new Intl.Collator('en')
const group = (key: string, rows: Item[] = []): GroupModel<Item> => ({key, rows, count: rows.length, aggregates: {}})
const item = (id: string, overrides: Partial<Item>): Item => ({id, stage: null, done: false, owner: null, due: null, ...overrides})

describe('groupKeyValue', () => {
  it('turns the key of a group into the value a row of it holds', () => {
    expect(groupKeyValue(stage!, 'draft')).toEqual({value: 'draft'})
    expect(groupKeyValue(done!, 'true')).toEqual({value: true})
    expect(groupKeyValue(owner!, 'u1')).toEqual({value: {id: 'u1', label: 'Ada Muster'}})
    expect(groupKeyValue(due!, '2026-05-04')).toEqual({value: '2026-05-04'})
    expect(groupKeyValue(stage!, '')).toEqual({value: null})
  })

  it('reads a record from the rows of the group when the field has no options for it', () => {
    const rows = [item('a', {owner: {id: 'u2', label: 'Ben Beispiel'}})]
    expect(groupKeyValue(owner!, 'u2')).toBeNull()
    expect(groupKeyValue(owner!, 'u2', rows)).toEqual({value: {id: 'u2', label: 'Ben Beispiel'}})
  })

  it('gives no value for a key that is no single value of the field', () => {
    expect(groupKeyValue(stage!, 'unknown')).toBeNull()
    expect(groupKeyValue(dueBy!, '2026-05-04')).toBeNull()
    expect(groupKeyValue(done!, 'maybe')).toBeNull()
  })
})

describe('groupKeysOf', () => {
  it('names every group a field can form without rows', () => {
    expect(groupKeysOf(stage!)).toEqual(['idea', 'draft', 'final'])
    expect(groupKeysOf(done!)).toEqual(['false', 'true'])
    expect(groupKeysOf(owner!)).toEqual(['u1'])
    expect(groupKeysOf(dueBy!)).toEqual([])
    expect(groupKeysOf(byAge)).toEqual(['older', 'thisWeek', 'yesterday', 'today'])
  })
})

describe('withAlwaysGroups', () => {
  const options = {collator, direction: 'asc', order: 'sorted'} as const

  it('puts a missing group in the place its option has, without rows and without count', () => {
    const groups = [group('idea', [item('a', {stage: 'idea'})]), group('final', [item('b', {stage: 'final'})]), group('')]
    const result = withAlwaysGroups(groups, stage!, ['draft'], [], options)
    expect(result.map(entry => entry.key)).toEqual(['idea', 'draft', 'final', ''])
    expect(result[1]).toMatchObject({rows: [], count: 0})
  })

  it('follows the direction of the grouping field and keeps the groups it was given in their order', () => {
    const groups = [group('final', [item('b', {stage: 'final'})]), group('idea', [item('a', {stage: 'idea'})])]
    expect(withAlwaysGroups(groups, stage!, true, [], {...options, direction: 'desc'}).map(entry => entry.key)).toEqual(['final', 'draft', 'idea'])
  })

  it('appends a missing group after groups in the order of a server', () => {
    const groups = [group('final'), group('idea')]
    expect(withAlwaysGroups(groups, stage!, ['draft'], [], {...options, order: 'append'}).map(entry => entry.key)).toEqual(['final', 'idea', 'draft'])
  })

  it('puts a missing age group in its place in time', () => {
    const groups = [group('today', [item('a', {due: '2026-05-04'})]), group('older', [item('b', {due: '2026-01-02'})])]
    expect(withAlwaysGroups(groups, byAge, true, [], {...options, direction: 'desc'}).map(entry => entry.key)).toEqual([
      'today',
      'yesterday',
      'thisWeek',
      'older',
    ])
    expect(groupKeyValue(byAge, 'today')).toBeNull()
  })

  it('leaves the groups as they are without keys', () => {
    const groups = [group('idea')]
    expect(withAlwaysGroups(groups, stage!, undefined, [], options)).toEqual(groups)
  })
})

describe('hints', () => {
  it('follow an expanded group without rows and are passed by when the focus moves', () => {
    const groups = [group('idea'), group('draft', [item('a', {stage: 'draft'})]), group('final')]
    const items = flattenItems([], groups, row => row.id, new Set(['final']), true)
    expect(items.map(entry => entry.key)).toEqual(['group:idea', 'hint:idea', 'group:draft', 'row:a', 'group:final'])
    expect(focusableIndex(items, 0, 1)).toBe(2)
    expect(focusableIndex(items, 2, 1)).toBe(0)
  })
})
