'use client'

// PercentBar — a share as a passive bar, with its value as text beside it.
// The bar is for the eye: `children` carry the value for everyone, so a bar
// without text says nothing to assistive technology. Above 1 the bar stays
// full, below 0 and without a share it stays empty. The bar fills the width
// it is given and stands 6rem wide where its place takes its own width.

import type {HTMLAttributes, ReactNode} from 'react'
import {cn} from '../lib/cn'
import type {Tone} from '../lib/variants'

export interface PercentBarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The share from 0 to 1; `null` for none. */
  share: number | null
  /** The colour of the fill. Default: the primary colour. */
  tone?: Tone
  /** The value as text after the bar, e.g. `25 %`. */
  children?: ReactNode
}

const FILL: Record<Tone, string> = {
  neutral: 'bg-muted-foreground/60',
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  info: 'bg-info',
  destructive: 'bg-destructive',
}

export function PercentBar({share, tone, children, className, ...rest}: PercentBarProps) {
  const width = share === null || Number.isNaN(share) ? 0 : Math.min(1, Math.max(0, share)) * 100
  return (
    <span data-slot="percent-bar" className={cn('flex w-full min-w-0 items-center gap-2', className)} {...rest}>
      <span aria-hidden data-slot="percent-bar-track" className="relative h-1.5 w-24 min-w-8 grow overflow-hidden rounded-full bg-secondary">
        <span data-slot="percent-bar-fill" className={cn('absolute inset-y-0 left-0 rounded-full', FILL[tone ?? 'primary'])} style={{width: `${width}%`}} />
      </span>
      {children != null && <span className="shrink-0 tabular-nums">{children}</span>}
    </span>
  )
}
