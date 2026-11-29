'use client'

// The slider or the rating of a `number` or `percent` field, for `FieldInput`
// and the editor of a table cell. The value changes step by step under the
// arrow keys; `onChoose` reports the pointer's choice, a click on a dot or the
// thumb let go, after which the caller commits. A percent slider counts in
// percent as shown, whatever the field's basis.

import {SliderField} from '../atoms/SliderField'
import {cn} from '../lib/cn'
import {WeightDots} from '../atoms/WeightDots'
import {useUiLocale} from '../i18n/context'
import {formatFieldText} from '../lib/field-format'
import {numericBoundsOf, numericInputOf, type FieldDefinition} from '../lib/fields'

/** Whether the field is entered on a slider or a rating. */
export function isStepInput<Row>(field: FieldDefinition<Row>): boolean {
  return numericInputOf(field) !== 'field' && numericBoundsOf(field) !== null
}

/** How far a percent value is a fraction: the slider counts in percent as shown. */
function percentScale<Row>(field: FieldDefinition<Row>): number {
  return field.type === 'percent' && (field.basis ?? 'fraction') === 'fraction' ? 100 : 1
}

/** Removes the error of floating point arithmetic a conversion between a fraction and percent leaves. */
function tidy(value: number): number {
  return Math.round(value * 1e9) / 1e9
}

export interface FieldStepInputProps<Row> {
  field: FieldDefinition<Row>
  value: unknown
  onChange: (value: number) => void
  /** The pointer chose: a click on a dot, or the thumb moved and let go. */
  onChoose: () => void
  disabled?: boolean
  invalid?: boolean
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  className?: string
}

export function FieldStepInput<Row>({
  field,
  value,
  onChange,
  onChoose,
  disabled = false,
  invalid = false,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  className,
}: FieldStepInputProps<Row>) {
  const locale = useUiLocale()
  const bounds = numericBoundsOf(field)
  if (bounds === null) return null
  const current = typeof value === 'number' && !Number.isNaN(value) ? value : null
  if (numericInputOf(field) === 'rating') {
    return (
      <div data-slot="rating-input" className={cn(className ?? 'flex min-h-field items-center', field.type === 'number' && field.showValue === true && 'gap-3')}>
        <WeightDots
          id={id}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          value={current}
          max={bounds.max}
          disabled={disabled}
          invalid={invalid}
          onChange={(next, via) => {
            onChange(next)
            if (via === 'pointer') onChoose()
          }}
        />
        {field.type === 'number' && field.showValue === true && (
          // The dots name the value themselves; the number is what the eye reads.
          <span data-slot="rating-value" aria-hidden className="body-sm tabular-nums text-muted-foreground">
            {`${current ?? 0} / ${bounds.max}`}
          </span>
        )}
      </div>
    )
  }
  const scale = percentScale(field)
  return (
    <SliderField
      id={id}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      className={className}
      value={current === null ? null : tidy(current * scale)}
      min={bounds.min}
      max={bounds.max}
      step={bounds.step}
      formatValue={shown => formatFieldText(field, tidy(shown / scale), {locale})}
      disabled={disabled}
      invalid={invalid}
      onChange={shown => onChange(tidy(shown / scale))}
      onCommit={onChoose}
    />
  )
}
