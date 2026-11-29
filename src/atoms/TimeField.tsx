'use client'

// TimeField — time of day as `HH:mm`, 24-hour, no seconds. Accepts `9`, `930`,
// `9:30`, `09:30`, `9.30` and `9,30`. Empty, it shows its placeholder (`hh:mm`)
// muted and left-aligned like any input's.

import {forwardRef} from 'react'
import {useLabels} from '../i18n/context'
import {cn} from '../lib/cn'
import {NumericInput} from './internal/NumericInput'
import {clamp, PLACEHOLDER_START, type NumericFieldBaseProps} from './internal/numeric'
import {useNumericInput} from './internal/useNumericInput'

export interface TimeFieldLabels {
  placeholder: string
}

const defaultLabels: TimeFieldLabels = {
  placeholder: 'hh:mm',
}

export interface TimeFieldProps extends NumericFieldBaseProps<string> {
  /** Minutes changed by ArrowUp / ArrowDown. Default 15. */
  step?: number
  labels?: Partial<TimeFieldLabels>
}

const DAY_MINUTES = 24 * 60

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':')
  return Number(hours) * 60 + Number(minutes)
}

function fromMinutes(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

function parseTime(text: string): string | null | undefined {
  const trimmed = text.trim()
  if (trimmed === '') return null
  const match = /^(\d{1,2})(?:[:.,](\d{2}))?$/.exec(trimmed) ?? /^(\d{1,2})(\d{2})$/.exec(trimmed)
  if (!match) return undefined
  const hours = Number(match[1])
  const minutes = Number(match[2] ?? 0)
  if (hours > 23 || minutes > 59) return undefined
  return fromMinutes(hours * 60 + minutes)
}

export const TimeField = forwardRef<HTMLInputElement, TimeFieldProps>(function TimeField(
  {value, onChange, min, max, step = 15, labels, placeholder, invalid, onFocus, onBlur, onKeyDown, className, ...rest},
  ref,
) {
  const l = useLabels('timeField', defaultLabels, labels)
  const numeric = useNumericInput<string>({
    value,
    onChange,
    format: v => v,
    parse: parseTime,
    normalise: v => fromMinutes(clamp(toMinutes(v), min ? toMinutes(min) : undefined, max ? toMinutes(max) : undefined)),
    step: (current, direction) =>
      fromMinutes(clamp((current ? toMinutes(current) : 0) + direction * step, 0, DAY_MINUTES - 1)),
    inputMode: 'text',
    invalid,
    disabled: rest.disabled,
    readOnly: rest.readOnly,
    onFocus,
    onBlur,
    onKeyDown,
  })
  return <NumericInput ref={ref} placeholder={placeholder ?? l.placeholder} className={cn(PLACEHOLDER_START, className)} {...rest} {...numeric} />
})
