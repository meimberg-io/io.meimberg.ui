import {describe, expect, it} from 'vitest'
import {defineFields} from '../../lib/fields'
import {compareSortValues, fromSortingState, getSortValue, toSortingState} from './sort'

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
