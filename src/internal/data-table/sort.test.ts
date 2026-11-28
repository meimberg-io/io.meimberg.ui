import {describe, expect, it} from 'vitest'
import {defineFields} from '../../lib/fields'
import {compareSortValues, fromSortingState, getSortValue, sortRows, toSortingState} from './sort'

const fields = defineFields<Record<string, unknown>>([
  {id: 'text', label: 'Text', type: 'text'},
  {id: 'amount', label: 'Amount', type: 'currency', currency: 'EUR'},
  {id: 'day', label: 'Day', type: 'date'},
  {id: 'month', label: 'Month', type: 'month'},
  {id: 'clock', label: 'Clock', type: 'time'},
  {id: 'span', label: 'Span', type: 'dateRange'},
  {id: 'state', label: 'State', type: 'select', options: [{value: 'b', label: 'B'}, {value: 'a', label: 'A'}]},
  {id: 'tags', label: 'Tags', type: 'multiSelect', options: [{value: 'x', label: 'X'}, {value: 'y', label: 'Y'}]},
  {id: 'ref', label: 'Ref', type: 'reference'},
  {id: 'flag', label: 'Flag', type: 'boolean'},
])
const field = (id: string) => fields.find(entry => entry.id === id)!

describe('getSortValue', () => {
  it('maps each type to something comparable', () => {
    expect(getSortValue(field('text'), 'abc')).toBe('abc')
    expect(getSortValue(field('amount'), 12.5)).toBe(12.5)
    expect(getSortValue(field('day'), '2026-05-19')).toBe(Date.UTC(2026, 4, 19))
    expect(getSortValue(field('month'), '2026-05')).toBe(Date.UTC(2026, 4, 1))
    expect(getSortValue(field('clock'), '02:30')).toBe(150)
    expect(getSortValue(field('span'), {from: '2026-05-19', to: null})).toBe(Date.UTC(2026, 4, 19))
    expect(getSortValue(field('state'), 'a')).toBe(1)
    expect(getSortValue(field('tags'), ['y', 'x'])).toBe(0)
    expect(getSortValue(field('ref'), {id: '1', label: 'Zed'})).toBe('Zed')
    expect(getSortValue(field('flag'), false)).toBe(0)
    expect(getSortValue(field('flag'), true)).toBe(1)
  })

  it('is undefined for a missing value', () => {
    expect(getSortValue(field('text'), '')).toBeUndefined()
    expect(getSortValue(field('amount'), null)).toBeUndefined()
    expect(getSortValue(field('amount'), Number.NaN)).toBeUndefined()
    expect(getSortValue(field('state'), 'unknown')).toBeUndefined()
    expect(getSortValue(field('tags'), [])).toBeUndefined()
    expect(getSortValue(field('span'), {from: null, to: '2026-01-01'})).toBeUndefined()
  })
})

describe('compareSortValues', () => {
  const collator = new Intl.Collator('en-US')
  it('compares numbers numerically and text with the collator', () => {
    expect(compareSortValues(2, 10, collator)).toBeLessThan(0)
    expect(compareSortValues('apple', 'Banana', collator)).toBeLessThan(0)
  })

  it('puts missing values after everything', () => {
    expect(compareSortValues(undefined, 1, collator)).toBeGreaterThan(0)
    expect(compareSortValues(1, undefined, collator)).toBeLessThan(0)
    expect(compareSortValues(undefined, undefined, collator)).toBe(0)
  })
})

describe('sort state conversion', () => {
  it('converts both ways', () => {
    const sort = [{field: 'a', direction: 'desc' as const}, {field: 'b', direction: 'asc' as const}]
    expect(toSortingState(sort)).toEqual([{id: 'a', desc: true}, {id: 'b', desc: false}])
    expect(fromSortingState(toSortingState(sort))).toEqual(sort)
  })
})

describe('sortRows', () => {
  const collator = new Intl.Collator('en-US')
  const rows = [
    {id: '1', text: 'pear', amount: 20, state: 'a'},
    {id: '2', text: 'apple', amount: null, state: 'b'},
    {id: '3', text: 'fig', amount: 5, state: 'a'},
    {id: '4', text: 'kiwi', amount: 20, state: 'b'},
  ]
  const ids = (sorted: Record<string, unknown>[]) => sorted.map(row => row.id)

  it('keeps the order without a sort and returns a new array', () => {
    const sorted = sortRows(rows, fields, [], collator)
    expect(ids(sorted)).toEqual(['1', '2', '3', '4'])
    expect(sorted).not.toBe(rows)
  })

  it('puts missing values last in both directions', () => {
    expect(ids(sortRows(rows, fields, [{field: 'amount', direction: 'asc'}], collator))).toEqual(['3', '1', '4', '2'])
    expect(ids(sortRows(rows, fields, [{field: 'amount', direction: 'desc'}], collator))).toEqual(['1', '4', '3', '2'])
  })

  it('sorts by several fields and by option order', () => {
    const sort = [{field: 'state', direction: 'asc' as const}, {field: 'text', direction: 'desc' as const}]
    expect(ids(sortRows(rows, fields, sort, collator))).toEqual(['4', '2', '1', '3'])
  })

  it('skips unknown fields and fields that are not sortable', () => {
    const locked = fields.map(entry => (entry.id === 'text' ? {...entry, sortable: false} : entry))
    const sort = [{field: 'missing', direction: 'asc' as const}, {field: 'text', direction: 'asc' as const}]
    expect(ids(sortRows(rows, locked, sort, collator))).toEqual(['1', '2', '3', '4'])
  })
})
