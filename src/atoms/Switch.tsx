'use client'

// Switch — an on/off control that takes effect at once, with an optional label
// beside it.
//
// - `checked` + `onChange(next)`.
// - `label` is a real `<label>` for the control, `description` is wired with
//   `aria-describedby`. Without both the component renders the control alone;
//   it then needs a name from outside: a `<FormField>` around it, `aria-label`
//   or `aria-labelledby`.
// - Inside a `<FormField>` the control takes the id of the field, so the label
//   of the field names and toggles it.
// - `data-*`/`aria-*` and the ref go to the control (`button role="switch"`),
//   `className` to the outermost element.

import {forwardRef, useId} from 'react'
import type {ComponentPropsWithoutRef, ReactNode} from 'react'
import {Switch as SwitchPrimitive} from '../ui/switch'
import {cn} from '../lib/cn'
import {useFormFieldId} from '../hooks/form-field-context'

/** `md` (default) 24 × 44 px, `sm` 20 × 36 px for dense rows. */
export type SwitchSize = 'sm' | 'md'

// The thumb is a child of the primitive: `sm` reaches it through the parent.
const SIZE_CLASS: Record<SwitchSize, string> = {
  sm: 'h-5 w-9 [&>span]:size-4 [&>span]:data-[state=checked]:translate-x-4',
  md: '',
}

// The first line of the label is 22 px high: the 20 px control moves down to its
// centre, the label moves down to the centre of the 24 px control.
const CONTROL_OFFSET: Record<SwitchSize, string> = {
  sm: 'mt-px',
  md: '',
}
const LABEL_OFFSET: Record<SwitchSize, string> = {
  sm: '',
  md: 'pt-px',
}

export interface SwitchProps
  extends Omit<
    ComponentPropsWithoutRef<typeof SwitchPrimitive>,
    'checked' | 'defaultChecked' | 'onCheckedChange' | 'onChange' | 'children' | 'asChild'
  > {
  checked: boolean
  onChange: (next: boolean) => void
  /** Clickable label beside the control. */
  label?: ReactNode
  /** Help text under the label. */
  description?: ReactNode
  /** Marks the control as invalid (`aria-invalid`, destructive outline). */
  invalid?: boolean
  /** Default `md`. */
  size?: SwitchSize
}

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  {checked, onChange, label, description, invalid = false, size = 'md', disabled, className, id: ownId, 'aria-describedby': describedBy, ...rest},
  ref,
) {
  const fieldId = useFormFieldId()
  const autoId = useId()
  const id = ownId ?? fieldId ?? autoId
  const descriptionId = `${id}-description`
  const hasText = label != null || description != null
  const describedByIds = [describedBy, description != null ? descriptionId : undefined].filter(Boolean).join(' ')

  const control = (
    <SwitchPrimitive
      ref={ref}
      id={id}
      checked={checked}
      onCheckedChange={onChange}
      disabled={disabled}
      data-size={size}
      aria-invalid={invalid || undefined}
      aria-describedby={describedByIds || undefined}
      className={cn('aria-invalid:border-destructive', SIZE_CLASS[size], hasText ? CONTROL_OFFSET[size] : className)}
      {...rest}
    />
  )

  if (!hasText) return control

  return (
    <div data-slot="switch-field" className={cn('flex items-start gap-3', className)}>
      {control}
      <div className={cn('min-w-0', LABEL_OFFSET[size])}>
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
