'use client'

// Keeps a single-line list of items inside its container: measures the items,
// renders those that fit and reports the rest, which the caller puts behind a
// "more" control. The container marks its parts with data attributes:
//
//   data-overflow-item="<index>"  an item of the list
//   data-overflow-more            the control that holds the hidden items
//   data-overflow-keep            anything else that takes room in the container
//
// With `rows` above 1 the list may wrap: the items flow into that many rows
// and only what does not fit there is hidden. The kept parts inside the list
// then count as the end of the flow.
//
// Without layout (server render, jsdom) every item stays visible.

import {useCallback, useLayoutEffect, useRef, useState, type RefObject} from 'react'
import {visibleInRows, visibleItems} from './overflow'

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
  const cache = useRef({signature, widths: new Map<number, number>(), more: MORE_WIDTH_ESTIMATE})
  const availableRef = useRef(available)
  useLayoutEffect(() => {
    availableRef.current = available
  })

  const measure = useCallback(() => {
    const container = containerRef.current
    if (container === null) return
    const store = cache.current
    const items = container.querySelectorAll<HTMLElement>('[data-overflow-item]')
    for (const item of items) store.widths.set(Number(item.dataset.overflowItem), item.getBoundingClientRect().width)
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
    const list = items[0]?.parentElement
    const gap = list ? parseFloat(getComputedStyle(list).columnGap) || 0 : 0
    const room = (availableRef.current ?? innerWidth)(container, gap)
    let fitting: number[]
    if (rows > 1) {
      let trailingWidth = 0
      for (const kept of container.querySelectorAll<HTMLElement>('[data-overflow-keep]')) trailingWidth += kept.getBoundingClientRect().width
      fitting = visibleInRows({widths, available: room, gap, rows, trailingWidth, hiddenExtra})
    } else {
      fitting = visibleItems({widths, available: room, gap, moreWidth: more ? store.more : 0, pinned})
    }
    const next = fitting.length === count ? null : fitting
    setVisible(current => (sameList(current, next) ? current : next))
  }, [count, pinned, more, rows, hiddenExtra])

  useLayoutEffect(() => {
    if (cache.current.signature !== signature) cache.current = {signature, widths: new Map(), more: cache.current.more}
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
