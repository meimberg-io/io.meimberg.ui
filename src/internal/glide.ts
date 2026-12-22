'use client'

// Lets the entries of a grid glide when their places change because the grid got wider or narrower, e.g. as a detail
// area grows beside the list (FLIP: each entry starts where it was seen and moves to where it now stands). With tiles
// of a fixed width that happens only at the moment a column no longer fits or fits again. A grid whose columns spread
// over the row moves its entries a little with every change of width; such a shift, less than half an entry and in
// the same row, follows the width as it is, without a glide that would lag behind it.
//
// Places are layout offsets inside the grid (`offsetLeft`/`offsetTop`, the grid being positioned), so a running glide,
// a scroll or a change above the grid never counts as a move. Entries that come, go or change order are taken as they
// are; that is the business of the list's own entering.

import {useCallback} from 'react'
import {MOTION_DURATION, MOTION_EASE} from './motion'

type Place = {left: number; top: number}

const REDUCED = '(prefers-reduced-motion: reduce)'
const EASING = `cubic-bezier(${MOTION_EASE.out.join(', ')})`

/** A ref callback for grid elements, one or several; the grid must be positioned (`relative`). */
export function useGlideOnResize<T extends HTMLElement>(): (element: T | null) => void | (() => void) {
  return useCallback((grid: T | null) => {
    if (grid === null || typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') return

    const places = new WeakMap<HTMLElement, Place>()
    const glides = new WeakMap<HTMLElement, Animation>()
    const entries = () => Array.from(grid.children).filter((child): child is HTMLElement => child instanceof HTMLElement)
    const record = () => {
      for (const entry of entries()) places.set(entry, {left: entry.offsetLeft, top: entry.offsetTop})
    }

    const glide = () => {
      const reduced = typeof window.matchMedia === 'function' && window.matchMedia(REDUCED).matches
      const origin = grid.getBoundingClientRect()
      for (const entry of entries()) {
        const before = places.get(entry)
        const now = {left: entry.offsetLeft, top: entry.offsetTop}
        places.set(entry, now)
        if (before === undefined || (before.top === now.top && Math.abs(before.left - now.left) <= entry.offsetWidth / 2)) continue
        if (reduced || typeof entry.animate !== 'function') continue
        // Where the entry is seen now, a glide still running included, measured from its new place; it starts there
        // as if at its old place, so a second change of places mid-glide carries on without a jump.
        const box = entry.getBoundingClientRect()
        const shownX = box.left - origin.left - grid.clientLeft - now.left
        const shownY = box.top - origin.top - grid.clientTop - now.top
        const dx = before.left - now.left + shownX
        const dy = before.top - now.top + shownY
        glides.get(entry)?.cancel()
        glides.set(
          entry,
          entry.animate([{transform: `translate(${dx}px, ${dy}px)`}, {transform: 'none'}], {
            duration: MOTION_DURATION.slow * 1000,
            easing: EASING,
          }),
        )
      }
    }

    record()
    const resize = new ResizeObserver(glide)
    const mutation = new MutationObserver(record)
    resize.observe(grid)
    mutation.observe(grid, {childList: true})
    return () => {
      resize.disconnect()
      mutation.disconnect()
    }
  }, [])
}
