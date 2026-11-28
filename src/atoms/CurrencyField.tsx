'use client'

// CurrencyField — amount input. The field text is the plain number
// (`1,234.50`); the currency symbol sits after it as an adornment.

import {forwardRef} from 'react'
import {useUiLocale} from '../i18n/context'
import {formatNumber, getCurrencySymbol, parseNumber} from '../lib/format'
import {NumericInput} from './internal/NumericInput'
import {clamp, roundTo, type NumericFieldBaseProps} from './internal/numeric'
import {useNumericInput} from './internal/useNumericInput'

export interface CurrencyFieldProps extends NumericFieldBaseProps<number> {
  /** ISO 4217 code, e.g. `EUR`. */
  currency: string
  /** Fraction digits; a committed value is rounded to them. Default 2. */
  decimals?: number
}

export const CurrencyField = forwardRef<HTMLInputElement, CurrencyFieldProps>(function CurrencyField(
  {value, onChange, min, max, currency, decimals = 2, invalid, onFocus, onBlur, onKeyDown, ...rest},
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
    normalise: v => clamp(roundTo(v, decimals), min, max),
    invalid,
    disabled: rest.disabled,
    readOnly: rest.readOnly,
    onFocus,
    onBlur,
    onKeyDown,
  })
  return <NumericInput ref={ref} trailing={getCurrencySymbol(locale, currency)} {...rest} {...numeric} />
})
