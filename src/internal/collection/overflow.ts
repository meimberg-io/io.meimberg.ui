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
