import {describe, expect, it} from 'vitest'
import {visibleItems} from './overflow'

describe('visibleItems', () => {
  const widths = [100, 100, 100, 100]

  it('keeps every item that fits', () => {
    expect(visibleItems({widths, available: 430, gap: 10, moreWidth: 60})).toEqual([0, 1, 2, 3])
  })

  it('keeps every item while the list is not laid out', () => {
    expect(visibleItems({widths, available: 0, gap: 10, moreWidth: 60})).toEqual([0, 1, 2, 3])
  })

  it('keeps a prefix and leaves room for the more control', () => {
    // 60 for "more", then 110 per item: two items take 280, a third would take 390.
    expect(visibleItems({widths, available: 300, gap: 10, moreWidth: 60})).toEqual([0, 1])
    expect(visibleItems({widths, available: 429, gap: 10, moreWidth: 60})).toEqual([0, 1, 2])
  })

  it('keeps nothing when not even one item fits', () => {
    expect(visibleItems({widths, available: 120, gap: 10, moreWidth: 60})).toEqual([])
  })

  it('keeps the pinned item when it lies beyond the prefix', () => {
    expect(visibleItems({widths, available: 300, gap: 10, moreWidth: 60, pinned: 3})).toEqual([0, 3])
    expect(visibleItems({widths, available: 120, gap: 10, moreWidth: 60, pinned: 2})).toEqual([2])
  })

  it('counts the pinned item once when it is part of the prefix', () => {
    expect(visibleItems({widths, available: 300, gap: 10, moreWidth: 60, pinned: 0})).toEqual([0, 1])
  })

  it('ignores a pinned index outside the list', () => {
    expect(visibleItems({widths, available: 300, gap: 10, moreWidth: 60, pinned: 9})).toEqual([0, 1])
  })
})
