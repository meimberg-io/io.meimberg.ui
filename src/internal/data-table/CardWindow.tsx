'use client'

// Windows a long list of cards against whatever scrolls it: the nearest
// ancestor that scrolls, or the page. Only the cards in view are in the DOM;
// spacers stand for the rest, so the list keeps its place in the flow of the
// page. A card is measured when it renders, and its height replaces the
// estimate.

import {useLayoutEffect, useRef, useState, type ReactNode, type RefObject} from 'react'
import {useVirtualizer, useWindowVirtualizer, type VirtualItem} from '@tanstack/react-virtual'

const OVERSCAN = 6

export type ScrollParent = {kind: 'page'} | {kind: 'element'; element: HTMLElement}

/** The nearest ancestor that scrolls its content vertically, or the page. */
export function findScrollParent(element: HTMLElement): ScrollParent {
  for (let node = element.parentElement; node !== null && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    const {overflowY} = getComputedStyle(node)
    // An ancestor that may scroll but is as high as its content does not: the search goes on above it.
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return {kind: 'element', element: node}
  }
  return {kind: 'page'}
}

/** The distance from the top of the scrolled content to the top of `list`. */
function offsetIn(parent: ScrollParent, list: HTMLElement): number {
  const top = list.getBoundingClientRect().top
  if (parent.kind === 'page') return top + window.scrollY
  return top - parent.element.getBoundingClientRect().top - parent.element.clientTop + parent.element.scrollTop
}

export interface CardWindowProps {
  count: number
  getKey: (index: number) => string
  /** Height of the card at `index` in px until it is measured. */
  estimateSize: (index: number) => number
  /** Space between two cards in px. */
  gap: number
  renderItem: (index: number) => ReactNode
  /** Number of cards rendered until the scrolling ancestor is known. */
  initialCount: number
  className?: string
}

interface WindowedProps extends CardWindowProps {
  parent: ScrollParent
}

interface Frame {
  items: VirtualItem[]
  total: number
  measure: (element: Element | null) => void
}

/** The offset of the list in the scrolled content, measured again whenever the layout around it may have changed. */
function useListOffset(parent: ScrollParent) {
  const listRef = useRef<HTMLDivElement>(null)
  const [offset, setOffset] = useState(0)
  useLayoutEffect(() => {
    const list = listRef.current
    if (list === null) return
    const read = () => setOffset(current => {
      const next = Math.round(offsetIn(parent, list))
      return next === current ? current : next
    })
    read()
    window.addEventListener('resize', read)
    if (typeof ResizeObserver === 'undefined') return () => window.removeEventListener('resize', read)
    // Whatever stands above the list and changes its height moves the list: the body and the scroller report it.
    const observer = new ResizeObserver(read)
    observer.observe(document.body)
    if (parent.kind === 'element') {
      observer.observe(parent.element)
      for (const child of Array.from(parent.element.children)) observer.observe(child)
    }
    return () => {
      window.removeEventListener('resize', read)
      observer.disconnect()
    }
  }, [parent])
  return {listRef, offset}
}

function Cards({frame, offset, listRef, gap, renderItem, className}: {frame: Frame; offset: number; listRef: RefObject<HTMLDivElement | null>} & Pick<CardWindowProps, 'gap' | 'renderItem' | 'className'>) {
  const first = frame.items[0]
  const last = frame.items[frame.items.length - 1]
  return (
    <div
      ref={listRef}
      data-slot="card-window"
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap,
        paddingTop: first ? Math.max(0, first.start - offset) : 0,
        paddingBottom: last ? Math.max(0, frame.total - (last.end - offset)) : 0,
      }}
    >
      {frame.items.map(item => (
        <div key={item.key} ref={frame.measure} data-index={item.index}>
          {renderItem(item.index)}
        </div>
      ))}
    </div>
  )
}

function ElementWindow({parent, count, getKey, estimateSize, gap, renderItem, className}: WindowedProps & {parent: {kind: 'element'; element: HTMLElement}}) {
  const {listRef, offset} = useListOffset(parent)
  // The virtualizer is used only inside this component; no memoised component receives its functions.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count,
    getScrollElement: () => parent.element,
    estimateSize,
    getItemKey: getKey,
    gap,
    overscan: OVERSCAN,
    scrollMargin: offset,
  })
  const frame: Frame = {items: virtualizer.getVirtualItems(), total: virtualizer.getTotalSize(), measure: virtualizer.measureElement}
  return <Cards frame={frame} offset={offset} listRef={listRef} gap={gap} renderItem={renderItem} className={className} />
}

function PageWindow({parent, count, getKey, estimateSize, gap, renderItem, className}: WindowedProps) {
  const {listRef, offset} = useListOffset(parent)
  const virtualizer = useWindowVirtualizer({
    count,
    estimateSize,
    getItemKey: getKey,
    gap,
    overscan: OVERSCAN,
    scrollMargin: offset,
  })
  const frame: Frame = {items: virtualizer.getVirtualItems(), total: virtualizer.getTotalSize(), measure: virtualizer.measureElement}
  return <Cards frame={frame} offset={offset} listRef={listRef} gap={gap} renderItem={renderItem} className={className} />
}

/**
 * The cards of a list, windowed. Until the scrolling ancestor is known (the first render) it shows the first
 * `initialCount` cards, so a list of thousands never reaches the DOM as a whole.
 */
export function CardWindow(props: CardWindowProps) {
  const {count, gap, renderItem, initialCount, className} = props
  const probeRef = useRef<HTMLDivElement>(null)
  const [parent, setParent] = useState<ScrollParent | null>(null)
  useLayoutEffect(() => {
    if (parent === null && probeRef.current !== null) setParent(findScrollParent(probeRef.current))
  }, [parent])

  if (parent === null) {
    return (
      <div ref={probeRef} data-slot="card-window" className={className} style={{display: 'flex', flexDirection: 'column', gap}}>
        {Array.from({length: Math.min(count, initialCount)}, (_, index) => (
          <div key={props.getKey(index)} data-index={index}>
            {renderItem(index)}
          </div>
        ))}
      </div>
    )
  }
  return parent.kind === 'element' ? <ElementWindow {...props} parent={parent} /> : <PageWindow {...props} parent={parent} />
}
