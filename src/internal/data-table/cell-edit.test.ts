import {describe, expect, it} from 'vitest'
import {defineFields} from '../../lib/fields'
import {acceptsTypedStart, adjacentColumn, adjacentEditableColumn, cellId, editorKindOf, errorMessage, isCellEditable, isPrintableKey, sameValue} from './cell-edit'
import type {ColumnView} from './use-data-table'

interface Item {
  id: string
  locked: boolean
}

const fields = defineFields<Item>([
  {id: 'a', label: 'A', type: 'text', editable: true},
  {id: 'b', label: 'B', type: 'number'},
  {id: 'c', label: 'C', type: 'number', editable: row => !row.locked},
  {id: 'd', label: 'D', type: 'select', options: [], editable: true, dependsOn: 'a'},
  {id: 'e', label: 'E', type: 'dateRange', editable: true},
  {id: 'f', label: 'F', type: 'boolean', editable: true},
])
const byId = Object.fromEntries(fields.map(field => [field.id, field]))
const open: Item = {id: '1', locked: false}
const locked: Item = {id: '2', locked: true}

function views(): ColumnView<Item>[] {
  const select = {id: '__select', kind: 'select'} as ColumnView<Item>
  return [select, ...fields.map(field => ({id: field.id, kind: 'field', field}) as ColumnView<Item>)]
}

describe('isCellEditable', () => {
  it('needs editing switched on', () => {
    expect(isCellEditable(byId.a!, open, true)).toBe(true)
    expect(isCellEditable(byId.a!, open, false)).toBe(false)
  })

  it('needs the field to be editable, for this row', () => {
    expect(isCellEditable(byId.b!, open, true)).toBe(false)
    expect(isCellEditable(byId.c!, open, true)).toBe(true)
    expect(isCellEditable(byId.c!, locked, true)).toBe(false)
  })

  it('excludes fields with dependencies and date ranges', () => {
    expect(isCellEditable(byId.d!, open, true)).toBe(false)
    expect(isCellEditable(byId.e!, open, true)).toBe(false)
  })
})

describe('editorKindOf', () => {
  it('groups the field types by keyboard behaviour', () => {
    expect(editorKindOf(byId.a!)).toBe('input')
    expect(editorKindOf(byId.d!)).toBe('picker')
    expect(editorKindOf(byId.f!)).toBe('toggle')
    expect(editorKindOf(byId.e!)).toBeNull()
  })

  it('lets only inputs start with a typed character', () => {
    expect(acceptsTypedStart(byId.a!)).toBe(true)
    expect(acceptsTypedStart(byId.d!)).toBe(false)
  })
})

describe('sameValue', () => {
  it('treats every missing value as the same', () => {
    expect(sameValue(null, undefined)).toBe(true)
    expect(sameValue(null, '')).toBe(true)
    expect(sameValue([], null)).toBe(true)
    expect(sameValue('x', null)).toBe(false)
  })

  it('compares primitives, lists and references', () => {
    expect(sameValue(1, 1)).toBe(true)
    expect(sameValue(1, 2)).toBe(false)
    expect(sameValue(false, null)).toBe(false)
    expect(sameValue(['a', 'b'], ['a', 'b'])).toBe(true)
    expect(sameValue(['a', 'b'], ['b', 'a'])).toBe(false)
    expect(sameValue({id: 'p', label: 'One'}, {id: 'p', label: 'Renamed'})).toBe(true)
    expect(sameValue({id: 'p', label: 'One'}, {id: 'q', label: 'One'})).toBe(false)
  })
})

describe('columns', () => {
  it('moves between field columns and stops at the ends', () => {
    expect(adjacentColumn(views(), 'a', 1)).toBe('b')
    expect(adjacentColumn(views(), 'b', -1)).toBe('a')
    expect(adjacentColumn(views(), 'a', -1)).toBeNull()
    expect(adjacentColumn(views(), 'f', 1)).toBeNull()
  })

  it('finds the next editable column for a row', () => {
    expect(adjacentEditableColumn(views(), 'a', 1, open, true)).toBe('c')
    expect(adjacentEditableColumn(views(), 'a', 1, locked, true)).toBe('f')
    expect(adjacentEditableColumn(views(), 'f', -1, open, true)).toBe('c')
    expect(adjacentEditableColumn(views(), 'f', 1, open, true)).toBeNull()
  })
})

describe('small helpers', () => {
  it('builds a cell id from row and column', () => {
    expect(cellId('row:1', 'a')).not.toBe(cellId('row:', '1a'))
  })

  it('recognises a printable key without shortcut modifiers', () => {
    const base = {ctrlKey: false, metaKey: false, altKey: false}
    expect(isPrintableKey({...base, key: 'x'})).toBe(true)
    expect(isPrintableKey({...base, key: ' '})).toBe(false)
    expect(isPrintableKey({...base, key: 'Enter'})).toBe(false)
    expect(isPrintableKey({...base, key: 'x', ctrlKey: true})).toBe(false)
  })

  it('reads the message of a rejection', () => {
    expect(errorMessage(new Error('Too high'))).toBe('Too high')
    expect(errorMessage('Too low')).toBe('Too low')
    expect(errorMessage(42)).toBe('')
  })
})
