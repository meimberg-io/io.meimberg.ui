'use client'

// WeightDots — a value from 1 to `max` (default 5) as a row of dots, filled up
// to the value. With `onChange` it is a radio group as the radio pattern sets
// it: one tab stop on the chosen dot (the first while there is none), the arrow
// keys move and choose, Home and End choose the ends, a click chooses. Without
// `onChange` or with `readOnly` it only reads: one image named by its value,
// e.g. "3 of 5", not a group of disabled radios. `size="sm"` draws smaller
// dots, e.g. in a compact chip.

import {useRef, type HTMLAttributes, type KeyboardEvent} from 'react'
import {useLabels} from '../i18n/context'
import {fillLabel} from '../internal/collection/labels'
import {cn} from '../lib/cn'

const DEFAULT_MAX = 5

export interface WeightDotsLabels {
  /** Name of the radio group while no `aria-label` is given, e.g. "Weight". */
  label: string
  /** A value among the maximum: the name of a dot and of the read-only dots. `{value}` and `{max}`, e.g. "3 of 5". */
  value: string
}

const defaultLabels: WeightDotsLabels = {
  label: 'Weight',
  value: '{value} of {max}',
}

/** `md`: 12 px dots (default). `sm`: 8 px dots, read only, e.g. inside a chip. */
export type WeightDotsSize = 'sm' | 'md'

export interface WeightDotsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children' | 'role'> {
  /** The value from 1 to `max`; `null` or 0 for none. */
  value: number | null
  /** The number of dots. Default 5. */
  max?: number
  /** Chooses a value; `via` tells a click from the keyboard. Without it the dots only read. */
  onChange?: (value: number, via: 'pointer' | 'keyboard') => void
  /** The dots only read, also with `onChange`. */
  readOnly?: boolean
  disabled?: boolean
  invalid?: boolean
  /** Size of the dots. Default `md`; `sm` applies to the dots that only read. */
  size?: WeightDotsSize
  /** Name of the group; read-only, the name of the image. Default: `labels.label`, read-only `labels.value`. */
  'aria-label'?: string
  'aria-labelledby'?: string
  labels?: Partial<WeightDotsLabels>
}

const DOT = 'inline-flex size-3 shrink-0 rounded-full border'
const SMALL_DOT = 'inline-flex size-2 shrink-0 rounded-full border'
const FILLED = 'border-primary bg-primary'
const EMPTY = 'border-muted-foreground/40 bg-transparent'

export function WeightDots({
  value,
  max = DEFAULT_MAX,
  onChange,
  readOnly = false,
  disabled = false,
  invalid = false,
  size = 'md',
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  labels,
  ...rest
}: WeightDotsProps) {
  const l = useLabels('weightDots', defaultLabels, labels)
  const dotsRef = useRef<HTMLDivElement>(null)
  const count = Math.max(1, Math.floor(max))
  const current = value !== null && value >= 1 && value <= count ? Math.round(value) : null
  const steps = Array.from({length: count}, (_, index) => index + 1)
  const nameOf = (n: number) => fillLabel(l.value, {value: n, max: count})

  if (readOnly || onChange === undefined) {
    return (
      <div
        role="img"
        {...rest}
        aria-label={ariaLabelledBy === undefined ? (ariaLabel ?? nameOf(current ?? 0)) : undefined}
        aria-labelledby={ariaLabelledBy}
        data-slot="weight-dots"
        data-readonly=""
        data-size={size}
        className={cn('inline-flex items-center', size === 'sm' ? 'gap-0.5' : 'gap-1', className)}
      >
        {steps.map(n => (
          <span key={n} data-filled={current !== null && n <= current ? '' : undefined} className={cn(size === 'sm' ? SMALL_DOT : DOT, current !== null && n <= current ? FILLED : EMPTY)} />
        ))}
      </div>
    )
  }

  const choose = (n: number, via: 'pointer' | 'keyboard') => {
    const next = Math.min(count, Math.max(1, n))
    dotsRef.current?.querySelector<HTMLElement>(`[data-value="${next}"]`)?.focus()
    if (next !== current) onChange(next, via)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const from = current ?? 0
    const next =
      event.key === 'ArrowRight' || event.key === 'ArrowUp'
        ? from + 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
          ? Math.max(1, from - 1)
          : event.key === 'Home'
            ? 1
            : event.key === 'End'
              ? count
              : null
    if (next === null) return
    event.preventDefault()
    choose(next, 'keyboard')
  }

  const focusable = current ?? 1
  return (
    <div
      ref={dotsRef}
      role="radiogroup"
      {...rest}
      aria-label={ariaLabelledBy === undefined ? (ariaLabel ?? l.label) : undefined}
      aria-labelledby={ariaLabelledBy}
      aria-disabled={disabled || undefined}
      aria-invalid={invalid || undefined}
      data-slot="weight-dots"
      className={cn('inline-flex items-center gap-0.5', className)}
      onKeyDown={handleKeyDown}
    >
      {steps.map(n => (
        <button
          key={n}
          type="button"
          role="radio"
          data-value={n}
          aria-checked={n === current}
          aria-label={nameOf(n)}
          tabIndex={n === focusable ? 0 : -1}
          disabled={disabled}
          onClick={event => {
            event.stopPropagation()
            choose(n, 'pointer')
          }}
          // The hit area is larger than the dot.
          className="group/dot inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span
            aria-hidden
            className={cn(
              DOT,
              'motion-move group-hover/dot:scale-110',
              current !== null && n <= current ? FILLED : EMPTY,
              invalid && current === null && 'border-destructive',
            )}
          />
        </button>
      ))}
    </div>
  )
}
