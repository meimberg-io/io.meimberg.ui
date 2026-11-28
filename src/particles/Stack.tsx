import {createElement, forwardRef, type HTMLAttributes} from 'react'
import {cn} from '../lib/cn'

/** Elements a layout particle can render as. */
export type LayoutElement =
  | 'div'
  | 'section'
  | 'article'
  | 'aside'
  | 'header'
  | 'footer'
  | 'main'
  | 'nav'
  | 'ul'
  | 'ol'
  | 'li'
  | 'span'

export type StackDirection = 'vertical' | 'horizontal'
export type StackGap = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'density' | 'section'
export type StackAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline'
export type StackJustify = 'start' | 'center' | 'end' | 'between'

export const STACK_DIRECTION: Record<StackDirection, string> = {
  vertical: 'flex-col',
  horizontal: 'flex-row',
}

/** Gap scale: xs 4 · sm 8 · md 12 · lg 16 · xl 24 px; `density` and `section` follow the density tier. */
export const STACK_GAP: Record<StackGap, string> = {
  none: 'gap-0',
  xs: 'gap-1',
  sm: 'gap-2',
  md: 'gap-3',
  lg: 'gap-4',
  xl: 'gap-6',
  density: 'gap-density',
  section: 'gap-section',
}

export const STACK_ALIGN: Record<StackAlign, string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
  baseline: 'items-baseline',
}

export const STACK_JUSTIFY: Record<StackJustify, string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
}

export interface StackProps extends HTMLAttributes<HTMLElement> {
  /** Rendered element. Default: `div`. */
  as?: LayoutElement
  /** Main axis. Default: `vertical`. */
  direction?: StackDirection
  /** Space between children. Default: `md`. */
  gap?: StackGap
  /** Cross-axis alignment. */
  align?: StackAlign
  /** Main-axis distribution. */
  justify?: StackJustify
  /** Lets children wrap onto further lines. */
  wrap?: boolean
}

/**
 * One-dimensional layout (flex) with a gap scale.
 *
 * @example
 *   <Stack direction="horizontal" gap="sm" align="center">…</Stack>
 */
export const Stack = forwardRef<HTMLElement, StackProps>(function Stack(
  {as = 'div', direction = 'vertical', gap = 'md', align, justify, wrap, className, ...rest},
  ref,
) {
  return createElement(as, {
    ref,
    'data-slot': 'stack',
    className: cn(
      'flex',
      STACK_DIRECTION[direction],
      STACK_GAP[gap],
      align && STACK_ALIGN[align],
      justify && STACK_JUSTIFY[justify],
      wrap && 'flex-wrap',
      className,
    ),
    ...rest,
  })
})
