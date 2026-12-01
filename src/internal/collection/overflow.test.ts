import {describe, expect, it} from 'vitest'
import {visibleInRows, visibleItems} from './overflow'

describe('visibleItems with the units of a list page toolbar', () => {
  // The measured widths of the four groups of the task list in the browser: choices, priority, due date, scope; the
  // 16 px between groups; "More filters" with its count at 137 px; a row of 1118 px less its padding, the filter
  // menu, the display button, the magnifier and the three 12 px gaps between them.
  const units = [264, 227, 306, 202]
  const room = (row: number) => row - 24 - (91 + 28 + 28) - 3 * 12

  it('moves only what does not fit: the next group would need more than what is left', () => {
    const input = {widths: units, gap: 16, moreWidth: 137}
    expect(visibleItems({...input, available: room(1118)})).toEqual([0, 1])
    // 911 px minus the two groups and the more control leave 251 px, the due group needs 322.
    expect(room(1118) - (137 + 16 + 264 + 16 + 227)).toBe(251)
    expect(visibleItems({...input, available: room(1118) + 71})).toEqual([0, 1, 2])
    expect(visibleItems({...input, available: room(1278)})).toEqual([0, 1, 2, 3])
    expect(visibleItems({...input, available: room(678)})).toEqual([0])
  })
})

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

  it('never keeps an item that is wider than a row and cannot break into lines, nor the items after it', () => {
    expect(visibleInRows({...base, widths: [100, 600, 50], available: 400})).toEqual([0])
    expect(visibleInRows({...base, widths: [600, 50], available: 400})).toEqual([])
  })

  describe('an item that breaks into lines', () => {
    // Five chips of 110 px with gaps of 6 px: 574 px on one line, two lines of 350 px.
    const chips = {widths: [110, 110, 110, 110, 110], gap: 6}
    const free = {...base, trailingWidth: 0, hiddenExtra: 0}

    it('takes whole rows when it is wider than a row', () => {
      expect(visibleInRows({...free, widths: [574], available: 350, parts: [chips]})).toEqual([0])
    })

    it('lets the next item start the row after it, and measures it there', () => {
      expect(visibleInRows({...free, widths: [574, 50], available: 350, parts: [chips]})).toEqual([0])
      expect(visibleInRows({...free, rows: 3, widths: [574, 50, 400], available: 350, parts: [chips]})).toEqual([0, 1])
    })

    it('starts a row of its own after the items before it', () => {
      expect(visibleInRows({...free, rows: 3, widths: [100, 574], available: 350, parts: [undefined, chips]})).toEqual([0, 1])
      expect(visibleInRows({...free, widths: [100, 574], available: 350, parts: [undefined, chips]})).toEqual([0])
    })

    it('needs a row after its own for a trailing part', () => {
      expect(visibleInRows({...base, widths: [574], available: 350, parts: [chips]})).toEqual([])
      expect(visibleInRows({...base, rows: 3, widths: [574], available: 350, parts: [chips]})).toEqual([0])
    })

    it('stays one item on one line while it fits into a row', () => {
      expect(visibleInRows({...free, widths: [574, 50], available: 700, parts: [chips]})).toEqual([0, 1])
    })

    it('does not fit when one of its parts is wider than a row', () => {
      expect(visibleInRows({...free, widths: [574], available: 100, parts: [chips]})).toEqual([])
    })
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
