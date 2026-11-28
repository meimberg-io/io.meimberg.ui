import {useCallback, useLayoutEffect, useState, type RefObject} from 'react'
import {defaultRangeExtractor, useVirtualizer, type Virtualizer} from '@tanstack/react-virtual'

const DEFAULT_ROW_HEIGHT_REM = 2.5
const DEFAULT_HEADER_HEIGHT_REM = 3
const DEFAULT_ROOT_FONT_SIZE = 16
const OVERSCAN = 8

/** `2.5rem` or `40px` as pixels; `undefined` for anything else. */
export function cssLengthToPx(value: string, rootFontSize: number): number | undefined {
  const match = /^\s*(-?\d*\.?\d+)\s*(rem|em|px)?\s*$/.exec(value)
  if (!match) return undefined
  const number = Number(match[1])
  return match[2] === 'rem' || match[2] === 'em' ? number * rootFontSize : number
}

/** A length of the density tier at `element` in px, e.g. `--density-row-height`. */
export function readDensityLength(element: Element, property: string, fallbackRem: number): number {
  const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || DEFAULT_ROOT_FONT_SIZE
  const fromTier = cssLengthToPx(getComputedStyle(element).getPropertyValue(property), rootFontSize)
  return fromTier ?? fallbackRem * rootFontSize
}

export interface VirtualRows {
  virtualizer: Virtualizer<HTMLDivElement, Element>
  /** Indexes into the item list that are rendered. */
  indexes: number[]
  /** Height of the rows before and after the rendered ones. */
  paddingTop: number
  paddingBottom: number
  /** Height of the rows left out before a rendered row, by its index: the rows between the kept row and the window. */
  gapBefore: ReadonlyMap<number, number>
}

interface VirtualRowsOptions {
  enabled: boolean
  count: number
  getKey: (index: number) => string
  scrollRef: RefObject<HTMLDivElement | null>
  /** Height of the scroll area, used until the area is measured. */
  initialHeight: number
  /** Whether a sticky header row stands above the rows. Default true; a list without a table header passes false. */
  header?: boolean
  /** Index of a row that stays rendered outside the window, e.g. the one that has the focus. */
  keep?: number
}

/**
 * Windows a list of rows. The height of the density tier is the estimate of a
 * row; a row that is measured (`virtualizer.measureElement`) counts with its
 * own height. Rows are padded by spacers instead of being positioned
 * absolutely, so the table keeps its layout and sticky cells keep working.
 * The row `keep` stays rendered when the window moves away from it, so the
 * focus it holds is not lost; `gapBefore` says how much room the rows between
 * it and the window take.
 */
export function useVirtualRows({enabled, count, getKey, scrollRef, initialHeight, header = true, keep}: VirtualRowsOptions): VirtualRows {
  const [heights, setHeights] = useState({
    row: DEFAULT_ROW_HEIGHT_REM * DEFAULT_ROOT_FONT_SIZE,
    header: header ? DEFAULT_HEADER_HEIGHT_REM * DEFAULT_ROOT_FONT_SIZE : 0,
  })
  // The virtualizer is used only inside this hook; no memoised component receives its functions.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: enabled ? count : 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => heights.row,
    scrollMargin: heights.header,
    scrollPaddingStart: heights.header,
    scrollPaddingEnd: heights.row,
    getItemKey: getKey,
    overscan: OVERSCAN,
    initialRect: {width: 0, height: initialHeight},
    rangeExtractor: range => {
      const indexes = defaultRangeExtractor(range)
      if (keep === undefined || keep < 0 || keep >= range.count || indexes.includes(keep)) return indexes
      return [...indexes, keep].sort((a, b) => a - b)
    },
  })

  useLayoutEffect(() => {
    if (!enabled || !scrollRef.current) return
    const element = scrollRef.current
    const read = () => {
      const next = {
        row: readDensityLength(element, '--density-row-height', DEFAULT_ROW_HEIGHT_REM),
        header: header ? readDensityLength(element, '--density-header-height', DEFAULT_HEADER_HEIGHT_REM) : 0,
      }
      setHeights(previous => (previous.row === next.row && previous.header === next.header ? previous : next))
    }
    read()
    // A change of the density tier at run time changes the height of the header; the heights are read again then.
    const headerElement = element.querySelector('thead')
    if (!headerElement || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(read)
    observer.observe(headerElement)
    return () => observer.disconnect()
  }, [enabled, count, scrollRef, header])

  useLayoutEffect(() => {
    virtualizer.measure()
  }, [virtualizer, heights])

  const items = enabled ? virtualizer.getVirtualItems() : []
  const total = enabled ? virtualizer.getTotalSize() : 0
  const first = items[0]
  const last = items[items.length - 1]
  const gapBefore = new Map<number, number>()
  for (let position = 1; position < items.length; position += 1) {
    const gap = items[position]!.start - items[position - 1]!.end
    if (gap > 0) gapBefore.set(items[position]!.index, gap)
  }
  return {
    virtualizer,
    indexes: items.map(item => item.index),
    paddingTop: first ? first.start - heights.header : 0,
    paddingBottom: last ? Math.max(0, total - (last.end - heights.header)) : 0,
    gapBefore,
  }
}

export interface ScrollState {
  /** The area scrolls horizontally or vertically. */
  scrolls: boolean
  /** Scrolled to the left edge. */
  atStart: boolean
  /** Scrolled to the right edge. */
  atEnd: boolean
}

const INITIAL_SCROLL_STATE: ScrollState = {scrolls: false, atStart: true, atEnd: true}

/** Tracks whether `ref` scrolls and where it is scrolled to horizontally. */
export function useScrollState(ref: RefObject<HTMLElement | null>): ScrollState & {measure: () => void} {
  const [state, setState] = useState(INITIAL_SCROLL_STATE)

  const measure = useCallback(() => {
    const element = ref.current
    if (!element) return
    const next: ScrollState = {
      scrolls: element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1,
      atStart: element.scrollLeft <= 0,
      atEnd: element.scrollLeft + element.clientWidth >= element.scrollWidth - 1,
    }
    setState(previous =>
      previous.scrolls === next.scrolls && previous.atStart === next.atStart && previous.atEnd === next.atEnd ? previous : next,
    )
  }, [ref])

  useLayoutEffect(() => {
    measure()
  })

  useLayoutEffect(() => {
    const element = ref.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    for (const child of Array.from(element.children)) observer.observe(child)
    return () => observer.disconnect()
  }, [ref, measure])

  return {...state, measure}
}
