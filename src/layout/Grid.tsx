import {createElement, forwardRef, type CSSProperties, type HTMLAttributes} from 'react'
import {cn} from '../lib/cn'
import {STACK_GAP, type LayoutElement, type StackGap} from './Stack'

/** One to six equal columns, or twelve for a layout grid. */
export type GridColumns = 1 | 2 | 3 | 4 | 5 | 6 | 12
export type GridGap = StackGap
/** `base` holds without a media query, the others from that Tailwind breakpoint up. */
export type GridBreakpoint = 'base' | 'sm' | 'md' | 'lg' | 'xl'
/** Column count per breakpoint, e.g. `{base: 2, lg: 4}`. */
export type GridResponsiveColumns = Partial<Record<GridBreakpoint, GridColumns>>
/**
 * How `minItemWidth` repeats its tracks. `auto-fill` keeps empty tracks, so items keep their width in a row they
 * do not fill; `auto-fit` collapses them, so the items share the whole row.
 */
export type GridFill = 'auto-fill' | 'auto-fit'

export const GRID_COLUMNS: Record<GridColumns, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6',
  12: 'grid-cols-12',
}

// Every class is a complete literal: Tailwind finds classes by scanning the source.
export const GRID_COLUMNS_AT: Record<GridBreakpoint, Record<GridColumns, string>> = {
  base: GRID_COLUMNS,
  sm: {
    1: 'sm:grid-cols-1',
    2: 'sm:grid-cols-2',
    3: 'sm:grid-cols-3',
    4: 'sm:grid-cols-4',
    5: 'sm:grid-cols-5',
    6: 'sm:grid-cols-6',
    12: 'sm:grid-cols-12',
  },
  md: {
    1: 'md:grid-cols-1',
    2: 'md:grid-cols-2',
    3: 'md:grid-cols-3',
    4: 'md:grid-cols-4',
    5: 'md:grid-cols-5',
    6: 'md:grid-cols-6',
    12: 'md:grid-cols-12',
  },
  lg: {
    1: 'lg:grid-cols-1',
    2: 'lg:grid-cols-2',
    3: 'lg:grid-cols-3',
    4: 'lg:grid-cols-4',
    5: 'lg:grid-cols-5',
    6: 'lg:grid-cols-6',
    12: 'lg:grid-cols-12',
  },
  xl: {
    1: 'xl:grid-cols-1',
    2: 'xl:grid-cols-2',
    3: 'xl:grid-cols-3',
    4: 'xl:grid-cols-4',
    5: 'xl:grid-cols-5',
    6: 'xl:grid-cols-6',
    12: 'xl:grid-cols-12',
  },
}

const GRID_BREAKPOINTS: GridBreakpoint[] = ['base', 'sm', 'md', 'lg', 'xl']

function columnClasses(columns: GridColumns | GridResponsiveColumns | undefined): string[] {
  if (columns === undefined) return []
  if (typeof columns === 'number') return [GRID_COLUMNS[columns]]
  return GRID_BREAKPOINTS.flatMap(breakpoint => {
    const count = columns[breakpoint]
    return count === undefined ? [] : [GRID_COLUMNS_AT[breakpoint][count]]
  })
}

interface GridBaseProps extends HTMLAttributes<HTMLElement> {
  /** Rendered element. Default: `div`. */
  as?: LayoutElement
  /** Space between cells; same scale as `Stack`. Default: `md`. */
  gap?: GridGap
}

interface GridColumnsProps extends GridBaseProps {
  /** Number of equal columns: one count, or a count per breakpoint. */
  columns?: GridColumns | GridResponsiveColumns
  minItemWidth?: never
  fill?: never
}

interface GridAutoProps extends GridBaseProps {
  columns?: never
  /** CSS length, e.g. `16rem`; as many columns as fit, each at least this wide. */
  minItemWidth: string
  /** Default `auto-fill`; `auto-fit` lets fewer items than fit fill the row, e.g. a row of five KPI tiles. */
  fill?: GridFill
}

export type GridProps = GridColumnsProps | GridAutoProps

/**
 * Two-dimensional layout (CSS grid) with fixed columns, columns per breakpoint or an automatic minimum width.
 *
 * @example
 *   <Grid columns={3} gap="lg">…</Grid>
 *   <Grid columns={{base: 2, lg: 4}}>…</Grid>
 *   <Grid columns={{base: 2, md: 3, xl: 6}}>…</Grid>
 *   <Grid minItemWidth="16rem">…</Grid>
 *   <Grid minItemWidth="9.5rem" fill="auto-fit">…</Grid>
 */
export const Grid = forwardRef<HTMLElement, GridProps>(function Grid(
  {as = 'div', columns, minItemWidth, fill = 'auto-fill', gap = 'md', className, style, ...rest},
  ref,
) {
  // The one inline style: the track size is a runtime value Tailwind cannot scan.
  const autoStyle: CSSProperties | undefined =
    minItemWidth === undefined
      ? undefined
      : {gridTemplateColumns: `repeat(${fill}, minmax(min(${minItemWidth}, 100%), 1fr))`}
  return createElement(as, {
    ref,
    'data-slot': 'grid',
    className: cn('grid', columnClasses(columns), STACK_GAP[gap], className),
    style: autoStyle ? {...autoStyle, ...style} : style,
    ...rest,
  })
})
