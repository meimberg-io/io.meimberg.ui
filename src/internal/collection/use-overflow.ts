'use client'

// Keeps a single-line list of items inside its container: measures the items,
// renders those that fit and reports the rest, which the caller puts behind a
// "more" control. The container marks its parts with data attributes:
//
//   data-overflow-item="<index>"  an item of the list
//   data-overflow-more            the control that holds the hidden items
//   data-overflow-keep            anything else that takes room in the container
//   data-overflow-list            the element whose column gap lies between the
//                                 items; without it the container
//
// With `rows` above 1 the list may wrap: the items flow into that many rows
// and only what does not fit there is hidden. The kept parts inside the list
// then count as the end of the flow. An item may hold an element marked
// `data-overflow-parts` whose children break into lines; wider than a row, the
// item takes whole rows; an item marked `data-overflow-whole` never breaks, whatever parts it holds.
//
// Without layout (server render, jsdom) every item stays visible.

import {useCallback, useLayoutEffect, useRef, useState, type RefObject} from 'react'
import {visibleInRows, visibleItems, type WrappingParts} from './overflow'

export interface UseOverflowOptions {
  /** Number of items. */
  count: number
  /** Changes whenever the content of an item changes, so the widths are measured again. */
  signature: string
  /** Index of an item that stays visible whatever fits. */
  pinned?: number
  /** Whether a "more" control takes room once an item is hidden. Default true. */
  more?: boolean
  /** Width the items may take. Default: the container's inner width without the kept parts. */
  available?: (container: HTMLElement, gap: number) => number
  /** Number of rows the items may flow into. Default 1. With more, `available` is the width of one row, kept parts included. */
  rows?: number
  /** With `rows` above 1: width the kept parts gain once an item is hidden, e.g. a counter. Default 0. */
  hiddenExtra?: number
}

export interface Overflow<T extends HTMLElement> {
  containerRef: RefObject<T | null>
  /** Indexes of the items to render, or `null` for all of them. */
  visible: number[] | null
  /** Indexes of the items that do not fit, in order. */
  hidden: number[]
}

const MORE_WIDTH_ESTIMATE = 72

function innerWidth(container: HTMLElement, gap: number): number {
  const style = getComputedStyle(container)
  let width = container.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0)
  for (const kept of container.querySelectorAll<HTMLElement>('[data-overflow-keep]')) {
    width -= kept.getBoundingClientRect().width + gap
  }
  return width
}

function sameList(a: number[] | null, b: number[] | null): boolean {
  if (a === null || b === null) return a === b
  return a.length === b.length && a.every((entry, index) => entry === b[index])
}

export function useOverflow<T extends HTMLElement>({count, signature, pinned, more = true, available, rows = 1, hiddenExtra = 0}: UseOverflowOptions): Overflow<T> {
  const containerRef = useRef<T | null>(null)
  // `null`: every item is rendered.
  const [visible, setVisible] = useState<number[] | null>(null)
  const cache = useRef({signature, widths: new Map<number, number>(), parts: new Map<number, WrappingParts>(), more: MORE_WIDTH_ESTIMATE})
  const availableRef = useRef(available)
  useLayoutEffect(() => {
    availableRef.current = available
  })

  const measure = useCallback(() => {
    const container = containerRef.current
    if (container === null) return
    const store = cache.current
    const items = container.querySelectorAll<HTMLElement>('[data-overflow-item]')
    for (const item of items) {
      const index = Number(item.dataset.overflowItem)
      const parts = rows > 1 && !item.hasAttribute('data-overflow-whole') ? item.querySelector<HTMLElement>('[data-overflow-parts]') : null
      if (parts === null) {
        store.widths.set(index, item.getBoundingClientRect().width)
        continue
      }
      // An item that breaks into lines is as wide as its parts on one line, whatever lines it takes now.
      const partWidths = Array.from(parts.children, part => part.getBoundingClientRect().width)
      const partGap = parseFloat(getComputedStyle(parts).columnGap) || 0
      const frame = item.getBoundingClientRect().width - parts.getBoundingClientRect().width
      store.parts.set(index, {widths: partWidths, gap: partGap})
      store.widths.set(index, Math.max(0, frame) + partWidths.reduce((sum, width) => sum + width, 0) + partGap * Math.max(0, partWidths.length - 1))
    }
    const moreControl = container.querySelector<HTMLElement>('[data-overflow-more]')
    if (moreControl !== null) store.more = moreControl.getBoundingClientRect().width

    const widths: number[] = []
    for (let index = 0; index < count; index += 1) {
      const width = store.widths.get(index)
      // A hidden item without a known width is rendered once to be measured.
      if (width === undefined) {
        setVisible(null)
        return
      }
      widths.push(width)
    }
    // The gap comes from an element that is there whatever is hidden: read from the parent of the first item, it
    // would vanish with the last visible item and let the hidden items fit again.
    const list = container.querySelector<HTMLElement>('[data-overflow-list]') ?? container
    const gap = parseFloat(getComputedStyle(list).columnGap) || 0
    const room = (availableRef.current ?? innerWidth)(container, gap)
    let fitting: number[]
    if (rows > 1) {
      let trailingWidth = 0
      for (const kept of container.querySelectorAll<HTMLElement>('[data-overflow-keep]')) trailingWidth += kept.getBoundingClientRect().width
      const parts = widths.map((_, index) => store.parts.get(index))
      fitting = visibleInRows({widths, available: room, gap, rows, trailingWidth, hiddenExtra, parts})
    } else {
      fitting = visibleItems({widths, available: room, gap, moreWidth: more ? store.more : 0, pinned})
    }
    const next = fitting.length === count ? null : fitting
    setVisible(current => (sameList(current, next) ? current : next))
  }, [count, pinned, more, rows, hiddenExtra])

  useLayoutEffect(() => {
    if (cache.current.signature !== signature) cache.current = {signature, widths: new Map(), parts: new Map(), more: cache.current.more}
    measure()
  }, [signature, visible, measure])

  useLayoutEffect(() => {
    const container = containerRef.current
    if (container === null || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => measure())
    observer.observe(container)
    return () => observer.disconnect()
  }, [measure])

  const hidden: number[] = []
  if (visible !== null) {
    for (let index = 0; index < count; index += 1) if (!visible.includes(index)) hidden.push(index)
  }
  return {containerRef, visible, hidden}
}
