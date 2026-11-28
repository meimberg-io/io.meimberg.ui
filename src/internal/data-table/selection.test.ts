import {describe, expect, it} from 'vitest'
import {checkStateOf, rangeBetween, setSelected} from './selection'

describe('checkStateOf', () => {
  const selected = new Set(['a', 'c'])
  it('is unchecked, indeterminate or checked', () => {
    expect(checkStateOf(['b', 'd'], selected)).toBe(false)
    expect(checkStateOf(['a', 'b'], selected)).toBe('indeterminate')
    expect(checkStateOf(['a', 'c'], selected)).toBe(true)
  })

  it('is unchecked for no rows', () => {
    expect(checkStateOf([], selected)).toBe(false)
  })
})

describe('setSelected', () => {
  it('adds ids at the end without duplicates', () => {
    expect(setSelected(['a'], ['b', 'a', 'c'], true)).toEqual(['a', 'b', 'c'])
  })

  it('removes ids and keeps the order of the others', () => {
    expect(setSelected(['a', 'b', 'c'], ['b'], false)).toEqual(['a', 'c'])
  })
})

describe('rangeBetween', () => {
  const ordered = ['a', 'b', 'c', 'd', 'e']
  it('includes both ends in either direction', () => {
    expect(rangeBetween(ordered, 'b', 'd')).toEqual(['b', 'c', 'd'])
    expect(rangeBetween(ordered, 'd', 'b')).toEqual(['b', 'c', 'd'])
  })

  it('falls back to the target without an anchor or with an anchor that is not shown', () => {
    expect(rangeBetween(ordered, null, 'c')).toEqual(['c'])
    expect(rangeBetween(ordered, 'x', 'c')).toEqual(['c'])
  })

  it('is empty for a target that is not shown', () => {
    expect(rangeBetween(ordered, 'a', 'x')).toEqual([])
  })
})
