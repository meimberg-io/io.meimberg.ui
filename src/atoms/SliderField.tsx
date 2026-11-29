'use client'

// SliderField — a number between two bounds on a slider, its value as text
// beside it. Controlled; the arrow keys, Page Up and Down, Home and End move
// the thumb as the slider pattern sets. `onCommit` says the user is done with
// the pointer: the thumb was moved and let go. A caller commits keys itself,
// e.g. on Enter or when the focus leaves.
//
// Without a value the thumb stands at `min` and the text says so; the first
// arrow key moves it from there.
//
// The keys are handled here, not by Radix: Radix ignores them on a thumb that
// was focused in the render that mounted it, as an editor that opens does.

import {useRef, type KeyboardEvent} from 'react'
import {useLabels} from '../i18n/context'
import {cn} from '../lib/cn'
import {EMPTY_VALUE} from '../lib/format'
import {Slider} from '../ui/slider'

export interface SliderFieldLabels {
  /** Announced while the field holds no value. */
  empty: string
}

const defaultLabels: SliderFieldLabels = {
  empty: 'No value',
}

export interface SliderFieldProps {
  value: number | null
  onChange: (value: number) => void
  /** The thumb was moved with the pointer and let go. */
  onCommit?: () => void
  /** Default 0. */
  min?: number
  /** Default 100. */
  max?: number
  /** Default 1. */
  step?: number
  /** The value as text, shown beside the slider and announced. Default: the number as it is. */
  formatValue?: (value: number) => string
  disabled?: boolean
  invalid?: boolean
  /** Lands on the thumb, the element with the role `slider`. */
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  className?: string
  labels?: Partial<SliderFieldLabels>
}

/** Page Up, Page Down and Shift with an arrow move this many steps. */
const PAGE_STEPS = 10

/** `value` on the nearest step from `min`, within the bounds, without the error of floating point arithmetic. */
function snap(value: number, min: number, max: number, step: number): number {
  const stepped = min + Math.round((value - min) / step) * step
  return Math.round(Math.min(max, Math.max(min, stepped)) * 1e9) / 1e9
}

export function SliderField({
  value,
  onChange,
  onCommit,
  min = 0,
  max = 100,
  step = 1,
  formatValue = String,
  disabled = false,
  invalid = false,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  className,
  labels,
}: SliderFieldProps) {
  const l = useLabels('sliderField', defaultLabels, labels)
  // Radix reports a commit for the pointer and for every key; only the pointer's is the user's last word.
  const byPointer = useRef(false)
  const empty = value === null
  const position = empty ? min : Math.min(max, Math.max(min, value))

  const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    byPointer.current = false
    if (disabled) return
    const far = event.shiftKey || event.key === 'PageUp' || event.key === 'PageDown' ? PAGE_STEPS : 1
    const target =
      event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'PageUp'
        ? position + step * far
        : event.key === 'ArrowLeft' || event.key === 'ArrowDown' || event.key === 'PageDown'
          ? position - step * far
          : event.key === 'Home'
            ? min
            : event.key === 'End'
              ? max
              : null
    if (target === null) return
    event.preventDefault()
    const next = snap(target, min, max, step)
    if (empty || next !== position) onChange(next)
  }
  return (
    <div data-slot="slider-field" data-empty={empty || undefined} className={cn('flex min-h-field w-full min-w-0 items-center gap-3', className)}>
      <Slider
        id={id}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={invalid || undefined}
        getValueText={() => (empty ? l.empty : formatValue(position))}
        className="min-w-16 flex-1"
        value={[position]}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onPointerDown={() => {
          byPointer.current = true
        }}
        onKeyDown={handleKeyDown}
        onValueChange={([next]) => {
          if (next !== undefined) onChange(next)
        }}
        onValueCommit={() => {
          if (!byPointer.current) return
          byPointer.current = false
          onCommit?.()
        }}
      />
      {/* The thumb announces the value; the text is for the eye. */}
      <span aria-hidden data-slot="slider-value" className={cn('body-sm min-w-12 shrink-0 text-right tabular-nums', empty && 'text-muted-foreground')}>
        {empty ? EMPTY_VALUE : formatValue(position)}
      </span>
    </div>
  )
}
