import {createElement, forwardRef, type HTMLAttributes} from 'react'
import {cn} from '../lib/cn'
import type {LayoutElement} from './Stack'

export type SurfaceLevel = 0 | 1 | 2 | 3
export type SurfaceRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl'
export type SurfaceElevation = 'none' | 'card' | 'floating' | 'modal'
export type SurfacePadding = 'none' | 'sm' | 'md' | 'lg'

export const SURFACE_LEVEL: Record<SurfaceLevel, string> = {
  0: 'bg-surface-0',
  1: 'bg-surface-1',
  2: 'bg-surface-2',
  3: 'bg-surface-3',
}

export const SURFACE_RADIUS: Record<SurfaceRadius, string> = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
}

export const SURFACE_ELEVATION: Record<SurfaceElevation, string> = {
  none: '',
  card: 'shadow-card',
  floating: 'shadow-floating',
  modal: 'shadow-modal',
}

/** Padding: sm 12 · md 16 · lg 24 px. */
export const SURFACE_PADDING: Record<SurfacePadding, string> = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
}

export interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  /** Rendered element. Default: `div`. */
  as?: LayoutElement
  /** Surface level 0–3. Default: `1`. */
  level?: SurfaceLevel
  /** Draws a border. */
  bordered?: boolean
  /** Corner radius. Default: `lg`. */
  radius?: SurfaceRadius
  /** Shadow. Default: `none`. */
  elevation?: SurfaceElevation
  /** Inner padding. Default: `none`. */
  padding?: SurfacePadding
}

/**
 * A plain area with a surface colour, optional border, radius, shadow and padding: the free surface primitive. It
 * carries no role; the surface of a section is the role `surface-card` (`Card`).
 *
 * @example
 *   <Surface level={1} bordered padding="md" elevation="card">…</Surface>
 */
export const Surface = forwardRef<HTMLElement, SurfaceProps>(function Surface(
  {
    as = 'div',
    level = 1,
    bordered,
    radius = 'lg',
    elevation = 'none',
    padding = 'none',
    className,
    ...rest
  },
  ref,
) {
  return createElement(as, {
    ref,
    'data-slot': 'surface',
    className: cn(
      SURFACE_LEVEL[level],
      SURFACE_RADIUS[radius],
      SURFACE_ELEVATION[elevation],
      SURFACE_PADDING[padding],
      bordered && 'border border-border',
      className,
    ),
    ...rest,
  })
})
