import type {InputHTMLAttributes} from 'react'

/**
 * Props shared by the numeric input atoms. `V` is the value type, `B` the type
 * of the `min` / `max` bounds.
 */
export interface NumericFieldBaseProps<V, B = V>
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step' | 'type' | 'inputMode' | 'size'
  > {
  value: V | null
  onChange: (next: V | null) => void
  /** A committed value below `min` is raised to it. */
  min?: B
  /** A committed value above `max` is lowered to it. */
  max?: B
  /** Marks the field invalid from outside, e.g. for a form error. */
  invalid?: boolean
}

/**
 * For a clock or a duration, whose placeholder (`h:mm`) looks like a value: it starts where other inputs'
 * placeholders start, also where a column aligns a typed value at the end.
 */
export const PLACEHOLDER_START = 'placeholder:text-left'

export function clamp(value: number, min?: number, max?: number): number {
  let result = value
  if (min !== undefined && result < min) result = min
  if (max !== undefined && result > max) result = max
  return result
}

/** Rounds to a number of fraction digits, half away from zero (`-2.5` is `-3`, as `Intl` shows it). */
export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return (Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * factor)) / factor + 0
}

/** Drops floating point noise such as `0.30000000000000004`. */
export function tidy(value: number): number {
  return Number(value.toPrecision(12))
}
