import {describe, expect, it} from 'vitest'
import {visibleInRows, visibleItems} from './overflow'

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

describe('visibleInRows', () => {
  const base = {gap: 8, rows: 2, trailingWidth: 80, hiddenExtra: 32}

  it('keeps every item while the list is not laid out', () => {
    expect(visibleInRows({...base, widths: [381, 166, 79], available: 0})).toEqual([0, 1, 2])
  })

  it('keeps every item that fits into one row with the trailing part', () => {
    // 100 + 8 + 100 + 8 + 80 = 296.
    expect(visibleInRows({...base, widths: [100, 100], available: 296})).toEqual([0, 1])
  })

  it('lets the items flow into the second row before it hides one', () => {
    // Row one holds 381; 166 + 79 + the trailing 80 with two gaps take 341 of the second row.
    expect(visibleInRows({...base, widths: [381, 166, 79], available: 500})).toEqual([0, 1, 2])
    // The trailing part may stand alone in the second row.
    expect(visibleInRows({...base, widths: [381], available: 381})).toEqual([0])
  })

  it('hides from the end what does not fit into the rows and reserves the room of the counter', () => {
    // Row one: 300. Row two: 300, and the trailing part with its counter (112) does not fit beside it.
    expect(visibleInRows({...base, widths: [300, 300, 300], available: 400})).toEqual([0])
    // With a row of 420 it does: 300 + 8 + 112.
    expect(visibleInRows({...base, widths: [300, 300, 300], available: 420})).toEqual([0, 1])
  })

  it('counts no room for the counter while nothing is hidden', () => {
    // Row two: 300 + 8 + 80 = 388 fits; with the counter it would take 420.
    expect(visibleInRows({...base, widths: [300, 300], available: 390})).toEqual([0, 1])
  })

  it('never keeps an item that is wider than a row, nor the items after it', () => {
    expect(visibleInRows({...base, widths: [100, 600, 50], available: 400})).toEqual([0])
    expect(visibleInRows({...base, widths: [600, 50], available: 400})).toEqual([])
  })

  it('keeps the trailing part whatever its width', () => {
    expect(visibleInRows({...base, widths: [100], available: 60, trailingWidth: 200})).toEqual([])
    expect(visibleInRows({...base, widths: [50], available: 60, trailingWidth: 200})).toEqual([0])
  })

  it('follows the number of rows', () => {
    expect(visibleInRows({...base, rows: 1, widths: [200, 200], available: 300})).toEqual([])
    expect(visibleInRows({...base, rows: 1, widths: [200, 200], available: 330})).toEqual([0])
    expect(visibleInRows({...base, rows: 3, widths: [200, 200, 200], available: 300})).toEqual([0, 1, 2])
    // The third row has no room for the trailing part beside its item.
    expect(visibleInRows({...base, rows: 3, widths: [200, 200, 200], available: 250})).toEqual([0, 1])
  })
})
