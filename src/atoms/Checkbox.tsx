'use client'

// Checkbox — a boolean control with an optional label beside it.
//
// - `checked` + `onChange(next)`; `indeterminate` shows the dash and reports
//   `aria-checked="mixed"`, a click then reports `true`.
// - `label` is a real `<label>` for the control, `description` is wired with
//   `aria-describedby`. Without both the component renders the control alone;
//   it then needs a name from outside: a `<FormField>` around it, `aria-label`
//   or `aria-labelledby`.
// - Inside a `<FormField>` the control takes the id of the field, so the label
//   of the field names and toggles it.
// - The default box is 16 px with a 1.5 px line in a muted warm grey; checked it fills with the foreground colour.
// - `shape="round"` draws a circle, e.g. the done toggle of a task; `tone`
//   colours border and fill, e.g. by the task's priority.
// - `data-*`/`aria-*` and the ref go to the control (`button role="checkbox"`),
//   `className` to the outermost element.

import {forwardRef, useId} from 'react'
import type {ComponentPropsWithoutRef, ReactNode} from 'react'
import {Checkbox as CheckboxPrimitive} from '../ui/checkbox'
import {Minus} from '../particles/icons'
import {cn} from '../lib/cn'
import type {Tone} from '../lib/variants'
import {useFormFieldId} from '../hooks/form-field-context'

// Top margin that centres the 16 px box on the 22 px first line of the label.
const LABEL_OFFSET = 'mt-[3px]'

export type CheckboxShape = 'square' | 'round'

const SHAPE_CLASS: Record<CheckboxShape, string> = {
  square: '',
  round: 'rounded-full [&_svg]:size-3',
}

// Border and fill in the tone; unchecked, a faint tint of it. Every class is a complete literal for Tailwind's scan.
const TONE_CLASS: Record<Tone, string> = {
  neutral:
    'tint-neutral border-muted-foreground fill-tinted data-[state=checked]:bg-muted-foreground data-[state=checked]:text-background data-[state=indeterminate]:bg-muted-foreground',
  primary: 'tint-primary border-primary fill-tinted',
  success:
    'tint-success border-success fill-tinted data-[state=checked]:bg-success data-[state=checked]:text-success-foreground data-[state=indeterminate]:bg-success',
  warning:
    'tint-warning border-warning fill-tinted data-[state=checked]:bg-warning data-[state=checked]:text-warning-foreground data-[state=indeterminate]:bg-warning',
  info: 'tint-info border-info fill-tinted data-[state=checked]:bg-info data-[state=checked]:text-info-foreground data-[state=indeterminate]:bg-info',
  ai: 'tint-ai border-ai fill-tinted data-[state=checked]:bg-ai data-[state=checked]:text-ai-foreground data-[state=indeterminate]:bg-ai',
  destructive:
    'tint-destructive border-destructive fill-tinted data-[state=checked]:bg-destructive data-[state=checked]:text-destructive-foreground data-[state=indeterminate]:bg-destructive',
}

const DASH_TONE: Record<Tone, string> = {
  neutral: 'text-background',
  primary: 'text-primary-foreground',
  success: 'text-success-foreground',
  warning: 'text-warning-foreground',
  info: 'text-info-foreground',
  ai: 'text-ai-foreground',
  destructive: 'text-destructive-foreground',
}

export interface CheckboxProps
  extends Omit<
    ComponentPropsWithoutRef<typeof CheckboxPrimitive>,
    'checked' | 'defaultChecked' | 'onCheckedChange' | 'onChange' | 'children' | 'asChild'
  > {
  checked: boolean
  onChange: (next: boolean) => void
  /** Neither on nor off, e.g. "some of the group". Wins over `checked` in the display. */
  indeterminate?: boolean
  /** Clickable label beside the control. */
  label?: ReactNode
  /** Help text under the label. */
  description?: ReactNode
  /** Marks the control as invalid (`aria-invalid`, destructive border). */
  invalid?: boolean
  /** `square` (default) or `round`, e.g. the done toggle of a task. */
  shape?: CheckboxShape
  /** Colours border and fill, e.g. by a priority. Without it the control has no tint. */
  tone?: Tone
}

export const Checkbox = forwardRef<HTMLButtonElement, CheckboxProps>(function Checkbox(
  {checked, onChange, indeterminate = false, label, description, invalid = false, shape = 'square', tone, disabled, className, id: ownId, 'aria-describedby': describedBy, ...rest},
  ref,
) {
  const fieldId = useFormFieldId()
  const autoId = useId()
  const id = ownId ?? fieldId ?? autoId
  const descriptionId = `${id}-description`
  const hasText = label != null || description != null
  const describedByIds = [describedBy, description != null ? descriptionId : undefined].filter(Boolean).join(' ')

  const control = (
    <span data-shape={shape} data-tone={tone} className={cn('relative inline-flex shrink-0', hasText ? LABEL_OFFSET : className)}>
      <CheckboxPrimitive
        ref={ref}
        id={id}
        checked={indeterminate ? 'indeterminate' : checked}
        onCheckedChange={next => onChange(next === true)}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedByIds || undefined}
        className={cn(
          'data-[state=indeterminate]:border-control-checked data-[state=indeterminate]:bg-control-checked data-[state=indeterminate]:[&_svg]:hidden',
          SHAPE_CLASS[shape],
          tone !== undefined && TONE_CLASS[tone],
          'aria-invalid:border-destructive',
        )}
        {...rest}
      />
      {indeterminate && <Minus aria-hidden className={cn('pointer-events-none absolute inset-0 m-auto size-3', tone === undefined ? 'text-control-checked-foreground' : DASH_TONE[tone])} />}
    </span>
  )

  if (!hasText) return control

  return (
    <div data-slot="checkbox-field" className={cn('flex items-start gap-2', className)}>
      {control}
      <div className="min-w-0">
        {label != null && (
          <label htmlFor={id} className={cn('body block text-foreground', disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer')}>
            {label}
          </label>
        )}
        {description != null && (
          <p id={descriptionId} className="caption text-muted-foreground">
            {description}
          </p>
        )}
      </div>
    </div>
  )
})
