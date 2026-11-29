'use client'

// Whether the content of a scroll container overflows it. A container that
// scrolls must be reachable by keyboard (axe `scrollable-region-focusable`);
// one whose content fits should not add a tab stop.

import {useLayoutEffect, useState, type RefObject} from 'react'

/** The focus ring of a scroll container that is in the tab order. */
export const SCROLL_FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background'

/** Whether the content of `ref` overflows it, in either direction; `true` where that cannot be measured. */
export function useScrolls(ref: RefObject<HTMLElement | null>): boolean {
  const [scrolls, setScrolls] = useState(false)
  useLayoutEffect(() => {
    const frame = ref.current
    if (frame === null) return
    if (typeof ResizeObserver === 'undefined') {
      setScrolls(true)
      return
    }
    const measure = () => setScrolls(frame.scrollHeight > frame.clientHeight || frame.scrollWidth > frame.clientWidth)
    // The frame keeps its size once the content passes its clamp; the content's own elements still change theirs.
    const resizes = new ResizeObserver(measure)
    const observe = () => {
      resizes.disconnect()
      resizes.observe(frame)
      for (const child of Array.from(frame.children)) resizes.observe(child)
    }
    const mutations =
      typeof MutationObserver === 'undefined'
        ? null
        : new MutationObserver(() => {
            observe()
            measure()
          })
    observe()
    mutations?.observe(frame, {childList: true, subtree: true, characterData: true})
    measure()
    return () => {
      resizes.disconnect()
      mutations?.disconnect()
    }
  }, [ref])
  return scrolls
}
