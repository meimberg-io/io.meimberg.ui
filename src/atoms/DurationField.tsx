'use client'

// DurationField — duration input; the value is a number of minutes. Accepts
// `1:30`, `1h 30m`, `90m` and decimal hours. Empty, it shows its placeholder
// (`h:mm`) muted and left-aligned like any input's, so it never reads as `0:00`.

import {forwardRef} from 'react'
import {useLabels, useUiLocale} from '../i18n/context'
import {cn} from '../lib/cn'
import {formatDuration, parseDuration, type DurationDisplay} from '../lib/format'
import {NumericInput} from './internal/NumericInput'
import {clamp, PLACEHOLDER_START, type NumericFieldBaseProps} from './internal/numeric'
import {useNumericInput} from './internal/useNumericInput'

export interface DurationFieldLabels {
  placeholder: string
  /** Unit shown after decimal hours. */
  hoursUnit: string
}

const defaultLabels: DurationFieldLabels = {
  placeholder: 'h:mm',
  hoursUnit: 'h',
}

export interface DurationFieldProps extends NumericFieldBaseProps<number> {
  /** `hm`: 1:30. `decimal`: 1.5 hours. Default `hm`; `units` is a display to read and edits as `hm`. */
  display?: DurationDisplay
  labels?: Partial<DurationFieldLabels>
}

export const DurationField = forwardRef<HTMLInputElement, DurationFieldProps>(function DurationField(
  {value, onChange, min, max, display = 'hm', labels, placeholder, invalid, onFocus, onBlur, onKeyDown, className, ...rest},
  ref,
) {
  const l = useLabels('durationField', defaultLabels, labels)
  const locale = useUiLocale()
  const edited = display === 'decimal' ? 'decimal' : 'hm'
  const numeric = useNumericInput<number>({
    value,
    onChange,
    format: v => formatDuration(v, {locale, display: edited}),
    parse: text => {
      const parsed = parseDuration(text, locale)
      return parsed !== null && Number.isNaN(parsed) ? undefined : parsed
    },
    normalise: v => clamp(Math.round(v), min, max),
    inputMode: 'text',
    invalid,
    disabled: rest.disabled,
    readOnly: rest.readOnly,
    onFocus,
    onBlur,
    onKeyDown,
  })
  return (
    <NumericInput
      ref={ref}
      trailing={edited === 'decimal' ? l.hoursUnit : undefined}
      placeholder={placeholder ?? l.placeholder}
      className={cn(PLACEHOLDER_START, className)}
      {...rest}
      {...numeric}
    />
  )
})
