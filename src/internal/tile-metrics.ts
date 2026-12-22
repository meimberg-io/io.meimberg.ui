'use client'

// What the tiles of a list measure while they fill the row with no detail area beside it: their width and gap, and
// the width of their grid. `ListDetailPage` takes the width of its area from it, so the list beside it keeps whole
// columns at that width and gap. The browser tells it once for every width of the grid, not on a click; beside an
// area the list is narrower, and what it measures there is not taken.

import {useCallback, useEffect, useRef} from 'react'
import type {TileFit} from '../hooks/list-detail-context'

/** `report` receives the measure whenever a grid changes size while `beside` is false; gives the ref callback for every grid of the list. */
export function useTileMetrics<T extends HTMLElement>(report: ((fit: TileFit) => void) | undefined, beside: boolean): (grid: T | null) => void | (() => void) {
  const latest = useRef({report, beside})
  useEffect(() => {
    latest.current = {report, beside}
  })

  return useCallback((grid: T | null) => {
    if (grid === null || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      const {report, beside} = latest.current
      if (report === undefined || beside) return
      const fit = measureTiles(grid)
      if (fit !== null) report(fit)
    })
    observer.observe(grid)
    return () => observer.disconnect()
  }, [])
}

function measureTiles(grid: HTMLElement): TileFit | null {
  if (!(grid.firstElementChild instanceof HTMLElement)) return null
  // The width of a column as laid out: a tile's own box may be scaled, e.g. by its hover.
  const style = getComputedStyle(grid)
  const column = Number.parseFloat(style.gridTemplateColumns)
  const tile = Number.isFinite(column) && column > 0 ? column : grid.firstElementChild.offsetWidth
  return tile > 0 ? {tile, gap: Number.parseFloat(style.columnGap) || 0, grid: grid.clientWidth} : null
}
