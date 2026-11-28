import {createElement, forwardRef, type CSSProperties, type HTMLAttributes} from 'react'
import {cn} from '../lib/cn'
import {STACK_GAP, type LayoutElement, type StackGap} from './Stack'

export type GridColumns = 1 | 2 | 3 | 4 | 6 | 12
export type GridGap = StackGap

export const GRID_COLUMNS: Record<GridColumns, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  6: 'grid-cols-6',
  12: 'grid-cols-12',
}

interface GridBaseProps extends HTMLAttributes<HTMLElement> {
  /** Rendered element. Default: `div`. */
  as?: LayoutElement
  /** Space between cells; same scale as `Stack`. Default: `md`. */
  gap?: GridGap
}

interface GridColumnsProps extends GridBaseProps {
  /** Fixed number of equal columns. */
  columns?: GridColumns
  minItemWidth?: never
}

interface GridAutoProps extends GridBaseProps {
  columns?: never
  /** CSS length, e.g. `16rem`; as many columns as fit, each at least this wide. */
  minItemWidth: string
}

export type GridProps = GridColumnsProps | GridAutoProps

/**
 * Two-dimensional layout (CSS grid) with fixed columns or an auto-fill minimum width.
 *
 * @example
 *   <Grid columns={3} gap="lg">…</Grid>
 *   <Grid minItemWidth="16rem">…</Grid>
 */
export const Grid = forwardRef<HTMLElement, GridProps>(function Grid(
  {as = 'div', columns, minItemWidth, gap = 'md', className, style, ...rest},
  ref,
) {
  // The one inline style: the track size is a runtime value Tailwind cannot scan.
  const autoStyle: CSSProperties | undefined =
    minItemWidth === undefined
      ? undefined
      : {gridTemplateColumns: `repeat(auto-fill, minmax(min(${minItemWidth}, 100%), 1fr))`}
  return createElement(as, {
    ref,
    'data-slot': 'grid',
    className: cn('grid', columns !== undefined && GRID_COLUMNS[columns], STACK_GAP[gap], className),
    style: autoStyle ? {...autoStyle, ...style} : style,
    ...rest,
  })
})
