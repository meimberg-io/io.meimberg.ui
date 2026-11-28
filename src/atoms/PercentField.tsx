'use client'

// PercentField — percentage input. With `basis="fraction"` the value 0.25 is
// shown as `25`; with `basis="percent"` the value 25 is.

import {forwardRef} from 'react'
import {useUiLocale} from '../i18n/context'
import {formatNumber, parseNumber} from '../lib/format'
import {NumericInput} from './internal/NumericInput'
import {clamp, roundTo, tidy, type NumericFieldBaseProps} from './internal/numeric'
import {useNumericInput} from './internal/useNumericInput'

export interface PercentFieldProps extends NumericFieldBaseProps<number> {
  /** `fraction`: the value 0.25 is 25 %. `percent`: the value 25 is 25 %. Default `fraction`. */
  basis?: 'fraction' | 'percent'
  /** Fraction digits of the shown percentage. Default 0. */
  decimals?: number
}

export const PercentField = forwardRef<HTMLInputElement, PercentFieldProps>(function PercentField(
  {value, onChange, min, max, basis = 'fraction', decimals = 0, invalid, onFocus, onBlur, onKeyDown, ...rest},
  ref,
) {
  const locale = useUiLocale()
  const fraction = basis === 'fraction'
  const numeric = useNumericInput<number>({
    value,
    onChange,
    format: v => formatNumber(fraction ? tidy(v * 100) : v, {locale, decimals}),
    parse: text => {
      const parsed = parseNumber(text, locale)
      if (parsed === null) return null
      if (Number.isNaN(parsed)) return undefined
      return fraction ? tidy(parsed / 100) : parsed
    },
    normalise: v => clamp(roundTo(v, fraction ? decimals + 2 : decimals), min, max),
    invalid,
    disabled: rest.disabled,
    readOnly: rest.readOnly,
    onFocus,
    onBlur,
    onKeyDown,
  })
  return <NumericInput ref={ref} trailing="%" {...rest} {...numeric} />
})
