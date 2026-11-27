import {createElement, forwardRef, type HTMLAttributes} from 'react'
import {cn} from '../lib/cn'

export type HeadingLevel = 1 | 2 | 3
export type HeadingElement = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'div' | 'span'
export type HeadingTone = 'default' | 'muted'

export const HEADING_LEVEL: Record<HeadingLevel, string> = {
  1: 'heading-1',
  2: 'heading-2',
  3: 'heading-3',
}

export const HEADING_ELEMENT: Record<HeadingLevel, 'h1' | 'h2' | 'h3'> = {
  1: 'h1',
  2: 'h2',
  3: 'h3',
}

export const HEADING_TONE: Record<HeadingTone, string> = {
  default: 'text-foreground',
  muted: 'text-muted-foreground',
}

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  /** Visual level; also picks the element unless `as` is set. */
  level: HeadingLevel
  /** Overrides the element, e.g. visual level 2 on an `h3`. */
  as?: HeadingElement
  /** Colour. Default: `default`. */
  tone?: HeadingTone
  /** Single line with ellipsis. */
  truncate?: boolean
}

/**
 * Heading with the typography role of its level.
 *
 * @example
 *   <Heading level={1}>Overview</Heading>
 *   <Heading level={2} as="h3">Section under an h2</Heading>
 */
export const Heading = forwardRef<HTMLHeadingElement, HeadingProps>(function Heading(
  {level, as, tone = 'default', truncate, className, ...rest},
  ref,
) {
  return createElement(as ?? HEADING_ELEMENT[level], {
    ref,
    'data-slot': 'heading',
    className: cn(HEADING_LEVEL[level], HEADING_TONE[tone], truncate && 'truncate', className),
    ...rest,
  })
})
