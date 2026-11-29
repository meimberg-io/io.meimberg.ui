'use client'

// PercentBar — a share as a bar, with its value as text beside it.
//
// In a cell, a field or a KPI tile the bar is passive and for the eye: the
// value beside or above it carries the share for everyone, so the bar is
// hidden from assistive technology. Standing alone it is a progress
// indicator: with `label`, `aria-label` or `aria-labelledby` it is a
// `progressbar` with the share as its value from 0 to 100. A visible `label`
// stands above the bar, the value text at its end.
//
// Above 1 the bar stays full, below 0 and without a share it stays empty. The
// bar fills the width it is given and stands 6rem wide where its place takes
// its own width.

import {useId, type HTMLAttributes, type ReactNode} from 'react'
import {useUiLocale} from '../i18n/context'
import {cn} from '../lib/cn'
import {formatPercent} from '../lib/format'
import type {Tone} from '../lib/variants'

/** `md`: a 6 px bar (default). `sm`: a 2 px line, e.g. under a number in a cell. */
export type PercentBarSize = 'sm' | 'md'

export interface PercentBarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'role'> {
  /** The share from 0 to 1; `null` for none. */
  share: number | null
  /** The colour of the fill. Default: the primary colour. */
  tone?: Tone
  /** The value as text after the bar, e.g. `25 %`; with `label` at the end of the line above the bar. */
  children?: ReactNode
  /** A visible name above the bar. Makes the bar a `progressbar` named by it. */
  label?: ReactNode
  /** Thickness of the bar. Default `md`. */
  size?: PercentBarSize
}

const FILL: Record<Tone, string> = {
  neutral: 'bg-muted-foreground/60',
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  info: 'bg-info',
  destructive: 'bg-destructive',
}

const TRACK: Record<PercentBarSize, string> = {
  sm: 'h-0.5',
  md: 'h-1.5',
}

export function PercentBar({
  share,
  tone,
  children,
  label,
  size = 'md',
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...rest
}: PercentBarProps) {
  const locale = useUiLocale()
  const labelId = useId()
  const clamped = share === null || Number.isNaN(share) ? null : Math.min(1, Math.max(0, share))
  const width = (clamped ?? 0) * 100
  const standalone = label != null || ariaLabel !== undefined || ariaLabelledBy !== undefined
  const valueText = typeof children === 'string' || typeof children === 'number' ? String(children) : clamped === null ? undefined : formatPercent(clamped, {locale})
  const progress = standalone
    ? {
        role: 'progressbar' as const,
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledBy ?? (label != null && ariaLabel === undefined ? labelId : undefined),
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': clamped === null ? undefined : Math.round(width),
        'aria-valuetext': valueText,
      }
    : {'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy}

  const track = (
    <span aria-hidden data-slot="percent-bar-track" className={cn('relative w-24 min-w-8 grow overflow-hidden rounded-full bg-secondary', TRACK[size])}>
      <span data-slot="percent-bar-fill" className={cn('absolute inset-y-0 left-0 rounded-full', FILL[tone ?? 'primary'])} style={{width: `${width}%`}} />
    </span>
  )

  if (label != null) {
    return (
      <span data-slot="percent-bar" data-size={size} className={cn('flex w-full min-w-0 flex-col gap-1.5', className)} {...rest} {...progress}>
        <span className="flex min-w-0 items-baseline justify-between gap-2">
          <span id={labelId} data-slot="percent-bar-label" className="min-w-0 truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </span>
          {children != null && (
            <span data-slot="percent-bar-value" className="body-sm shrink-0 font-semibold tabular-nums text-foreground">
              {children}
            </span>
          )}
        </span>
        <span className="flex">{track}</span>
      </span>
    )
  }

  return (
    <span data-slot="percent-bar" data-size={size} className={cn('flex w-full min-w-0 items-center gap-2', className)} {...rest} {...progress}>
      {track}
      {children != null && (
        <span data-slot="percent-bar-value" className="shrink-0 tabular-nums">
          {children}
        </span>
      )}
    </span>
  )
}
