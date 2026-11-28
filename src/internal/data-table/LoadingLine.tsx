'use client'

// A thin indeterminate progress line for a list that reloads while its rows
// stay in place and stay operable. It is decoration for sighted users: the
// busy state itself is announced through `aria-busy` and the status message.
// The line is positioned inside the frame of the list, which has to be
// positioned, so it never moves the rows.

import type {CSSProperties} from 'react'
import {cn} from '../../lib/cn'

// A segment in the primary fill colour travels along the line. The timing is built from the motion tokens.
const TRAVEL: CSSProperties = {
  backgroundImage: 'linear-gradient(90deg, transparent, var(--primary), transparent)',
  backgroundSize: '50% 100%',
  backgroundRepeat: 'no-repeat',
  animation: 'shimmer calc(var(--motion-duration-slow) * 6) var(--motion-ease-in-out) infinite reverse',
}

export interface LoadingLineProps {
  /** Whether the list reloads with rows present. The line renders only then. */
  active: boolean
  /** Position inside the frame, e.g. `top-0`. */
  className?: string
}

export function LoadingLine({active, className}: LoadingLineProps) {
  if (!active) return null
  return (
    <div
      aria-hidden
      data-slot="loading-line"
      // With reduced motion the segment does not travel: the whole line stands still in the fill colour.
      className={cn('pointer-events-none absolute inset-x-0 z-40 h-0.5 overflow-hidden motion-reduce:bg-primary', className)}
    >
      <div className="size-full motion-reduce:hidden" style={TRAVEL} />
    </div>
  )
}
