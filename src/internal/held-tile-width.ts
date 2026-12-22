'use client'

// The width tiles keep while a detail area stands beside their list. Without it the tiles fill the row; as the area
// opens they would narrow with every step of its width. So as it opens, the width a tile had just before is taken, and
// the grids keep their columns at it (`Grid stretch={false}`) until the area is gone and the list has its width
// again; then the tiles fill the row once more, at the same width.

import {useCallback, useLayoutEffect, useRef, useState} from 'react'
import type {TileFit} from '../hooks/list-detail-context'

/** Lets go of a held width this long after the area closed, should the list not reach its old width, e.g. after the window narrowed. */
const RELEASE_AFTER_MS = 800

/**
 * `active`: the tiles hold their width beside a detail area at all. `beside`: an entry is open beside the list.
 * Gives what is held, `null` while the tiles fill the row, its width as a CSS length, and the ref callback for every
 * grid of the list.
 */
export function useHeldTileWidth<T extends HTMLElement>(
  active: boolean,
  beside: boolean,
): {held: TileFit | null; width: string | null; ref: (grid: T | null) => void | (() => void)} {
  const grids = useRef(new Set<T>())
  const [held, setHeld] = useState<TileFit | null>(null)

  const ref = useCallback((grid: T | null) => {
    if (grid === null) return
    grids.current.add(grid)
    return () => {
      grids.current.delete(grid)
    }
  }, [])

  // The tiles as they fill the row, measured while no area stands beside the list: the area already takes its gap from
  // the list in the commit it appears in, before any effect could measure.
  const filling = useRef<TileFit | null>(null)
  useLayoutEffect(() => {
    if (!active || beside) return
    const measure = () => {
      filling.current = measureTiles(grids.current)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    for (const grid of grids.current) observer.observe(grid)
    return () => observer.disconnect()
  })

  useLayoutEffect(() => {
    if (!active || !beside || held !== null) return
    const fit = filling.current ?? measureTiles(grids.current)
    if (fit !== null) setHeld(fit)
  }, [active, beside, held])

  useLayoutEffect(() => {
    if (held === null || beside) return
    const release = () => setHeld(null)
    const timer = setTimeout(release, RELEASE_AFTER_MS)
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            const grid = [...grids.current][0]
            if (grid !== undefined && grid.clientWidth >= held.grid - 1) release()
          })
    for (const grid of grids.current) observer?.observe(grid)
    return () => {
      clearTimeout(timer)
      observer?.disconnect()
    }
  }, [held, beside])

  return {held, width: held === null ? null : `${held.tile}px`, ref}
}

function measureTiles(grids: Iterable<HTMLElement>): TileFit | null {
  const grid = [...grids].find(candidate => candidate.firstElementChild instanceof HTMLElement)
  if (grid === undefined) return null
  // The width of a column as laid out: a tile's own box may be scaled, e.g. by its hover.
  const style = getComputedStyle(grid)
  const column = Number.parseFloat(style.gridTemplateColumns)
  const tile = Number.isFinite(column) && column > 0 ? column : (grid.firstElementChild as HTMLElement).offsetWidth
  return tile > 0 ? {tile, gap: Number.parseFloat(style.columnGap) || 0, grid: grid.clientWidth} : null
}
