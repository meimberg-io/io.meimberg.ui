'use client'

// NumberField — numeric input with locale-aware display. See
// `internal/useNumericInput` for the editing behaviour.

import {forwardRef} from 'react'
import {useUiLocale} from '../i18n/context'
import {formatNumber, parseNumber} from '../lib/format'
import {NumericInput} from './internal/NumericInput'
import {clamp, roundTo, tidy, type NumericFieldBaseProps} from './internal/numeric'
import {useNumericInput} from './internal/useNumericInput'

export interface NumberFieldProps extends NumericFieldBaseProps<number> {
  /** Fixed number of fraction digits; a committed value is rounded to it. Default: up to 2 shown, no rounding. */
  decimals?: number
  /** Unit shown after the number, e.g. `pcs`. */
  unit?: string
  /** Change of ArrowUp / ArrowDown. Default 1. */
  step?: number
}

export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(function NumberField(
  {value, onChange, min, max, decimals, unit, step = 1, invalid, onFocus, onBlur, onKeyDown, ...rest},
  ref,
) {
  const locale = useUiLocale()
  const numeric = useNumericInput<number>({
    value,
    onChange,
    format: v => formatNumber(v, {locale, decimals}),
    parse: text => {
      const parsed = parseNumber(text, locale)
      return parsed !== null && Number.isNaN(parsed) ? undefined : parsed
    },
    normalise: v => clamp(decimals === undefined ? v : roundTo(v, decimals), min, max),
    step: (current, direction) => tidy((current ?? 0) + direction * step),
    invalid,
    disabled: rest.disabled,
    readOnly: rest.readOnly,
    onFocus,
    onBlur,
    onKeyDown,
  })
  return <NumericInput ref={ref} trailing={unit} {...rest} {...numeric} />
})
