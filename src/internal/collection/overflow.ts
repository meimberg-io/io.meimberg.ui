// Which items of a single-line list fit into the width they are given. The
// rest goes behind a "more" control.

export interface VisibleItemsInput {
  /** Width of every item in px, in order. */
  widths: readonly number[]
  /** Width the list may take; zero or less means "not laid out" and keeps every item. */
  available: number
  gap: number
  /** Width of the control that holds the rest; it only takes room when something is hidden. */
  moreWidth: number
  /** Index of an item that stays visible whatever fits, e.g. the active tab. */
  pinned?: number
}

/** The indexes of the items that stay visible: a prefix of the list, and the pinned item after it when it lies beyond. */
export function visibleItems({widths, available, gap, moreWidth, pinned}: VisibleItemsInput): number[] {
  const all = widths.map((_, index) => index)
  const total = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, widths.length - 1)
  if (available <= 0 || total <= available) return all

  const keep = pinned !== undefined && pinned >= 0 && pinned < widths.length ? pinned : undefined
  let used = moreWidth
  if (keep !== undefined) used += gap + widths[keep]
  const visible: number[] = []
  for (const index of all) {
    if (index === keep) {
      visible.push(index)
      continue
    }
    const next = used + gap + widths[index]
    if (next > available) break
    used = next
    visible.push(index)
  }
  if (keep !== undefined && !visible.includes(keep)) visible.push(keep)
  return visible
}

export interface VisibleInRowsInput {
  /** Width of every item in px, in order. */
  widths: readonly number[]
  /** Width of one row; zero or less means "not laid out" and keeps every item. */
  available: number
  gap: number
  /** Number of rows the items may flow into. */
  rows: number
  /** Width of what follows the items in the same flow and always stays, e.g. a menu button. */
  trailingWidth: number
  /** Width the trailing part gains once an item is hidden, e.g. a counter of the hidden items. Default 0. */
  hiddenExtra?: number
}

/** Whether `widths`, filled into rows from the start, need at most `rows` rows of `available` px. */
function fitsInRows(widths: readonly number[], available: number, gap: number, rows: number): boolean {
  let used = 0
  let row = 1
  for (const width of widths) {
    if (width > available) return false
    const next = used === 0 ? width : used + gap + width
    if (next <= available) {
      used = next
      continue
    }
    row += 1
    if (row > rows) return false
    used = width
  }
  return true
}

/**
 * The indexes of the items that stay visible when the list may wrap into `rows` rows: the longest prefix that
 * fits together with the trailing part. An item wider than a row never fits.
 */
export function visibleInRows({widths, available, gap, rows, trailingWidth, hiddenExtra = 0}: VisibleInRowsInput): number[] {
  const all = widths.map((_, index) => index)
  if (available <= 0) return all
  for (let count = widths.length; count > 0; count -= 1) {
    const trailing = trailingWidth + (count < widths.length ? hiddenExtra : 0)
    // The trailing part stays whatever its width: it takes what a row gives it.
    if (fitsInRows([...widths.slice(0, count), Math.min(trailing, available)], available, gap, rows)) return all.slice(0, count)
  }
  return []
}
