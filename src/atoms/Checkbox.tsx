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
// - `data-*`/`aria-*` and the ref go to the control (`button role="checkbox"`),
//   `className` to the outermost element.

import {forwardRef, useId} from 'react'
import type {ComponentPropsWithoutRef, ReactNode} from 'react'
import {Checkbox as CheckboxPrimitive} from '../ui/checkbox'
import {Minus} from '../particles/icons'
import {cn} from '../lib/cn'
import {useFormFieldId} from '../molecules/FormField'

// Top margin that centres the 16 px box on the 22 px first line of the label.
const LABEL_OFFSET = 'mt-[3px]'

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
}

export const Checkbox = forwardRef<HTMLButtonElement, CheckboxProps>(function Checkbox(
  {checked, onChange, indeterminate = false, label, description, invalid = false, disabled, className, id: ownId, 'aria-describedby': describedBy, ...rest},
  ref,
) {
  const fieldId = useFormFieldId()
  const autoId = useId()
  const id = ownId ?? fieldId ?? autoId
  const descriptionId = `${id}-description`
  const hasText = label != null || description != null
  const describedByIds = [describedBy, description != null ? descriptionId : undefined].filter(Boolean).join(' ')

  const control = (
    <span className={cn('relative inline-flex shrink-0', hasText ? LABEL_OFFSET : className)}>
      <CheckboxPrimitive
        ref={ref}
        id={id}
        checked={indeterminate ? 'indeterminate' : checked}
        onCheckedChange={next => onChange(next === true)}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedByIds || undefined}
        className="data-[state=indeterminate]:bg-primary aria-invalid:border-destructive data-[state=indeterminate]:[&_svg]:hidden"
        {...rest}
      />
      {indeterminate && <Minus aria-hidden className="pointer-events-none absolute inset-0 m-auto size-3 text-primary-foreground" />}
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
