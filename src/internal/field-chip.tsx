// The record head's chip components (`RecordFields layout="chips"`): the editable
// chip, the toggle, the read-only chip and the value chips of a field with
// several values. Their geometry and surfaces are `chip-form.ts`; the pickers
// take the same form as their size `xs`.

import type {ButtonHTMLAttributes, HTMLAttributes, ReactNode, Ref} from 'react'
import {cn} from '../lib/cn'
import {Check, ChevronDown, CloseIcon} from '../particles/icons'
import {CHIP_CHEVRON, CHIP_EDITABLE, CHIP_EDITABLE_BEHAVIOUR, CHIP_FORM, CHIP_ON, CHIP_READ, CHIP_REMOVE} from './chip-form'

export interface ChipButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** An option's icon or dot, an avatar: what leads the value. */
  leading?: ReactNode
  /** The value is empty: the text reads muted. */
  empty?: boolean
  /** The chevron at the end; a toggle has none. Default true. */
  chevron?: boolean
  /** A toggle: on (`aria-pressed`) or off; it shows a check while on. */
  pressed?: boolean
  ref?: Ref<HTMLButtonElement>
}

/** The editable chip: a trigger that opens a menu or popover, or a toggle. Radix triggers render it through `asChild`. */
export function ChipButton({leading, empty = false, chevron = true, pressed, className, children, type = 'button', ref, ...rest}: ChipButtonProps) {
  const toggle = pressed !== undefined
  return (
    <button
      ref={ref}
      type={type}
      data-slot="field-chip"
      data-empty={empty || undefined}
      aria-pressed={pressed}
      className={cn(CHIP_FORM, toggle && pressed ? cn(CHIP_EDITABLE_BEHAVIOUR, CHIP_ON) : CHIP_EDITABLE, (empty || (toggle && !pressed)) && 'text-muted-foreground', className)}
      {...rest}
    >
      {toggle && pressed ? <Check aria-hidden /> : leading}
      <span data-slot="field-chip-text" className="inline-flex min-w-0 items-center gap-1.5 truncate">
        {children}
      </span>
      {chevron && !toggle && <ChevronDown aria-hidden className={CHIP_CHEVRON} />}
    </button>
  )
}

export interface ChipTextProps extends HTMLAttributes<HTMLSpanElement> {
  leading?: ReactNode
  /** The value is empty: the text reads muted. */
  empty?: boolean
  /** A value chip of an editable field: the button that removes the value. */
  onRemove?: () => void
  /** Accessible name of the remove button. */
  removeLabel?: string
  disabled?: boolean
}

/** The read-only chip, and a value chip of a field with several values that removes its value with `onRemove`. */
export function ChipText({leading, empty = false, onRemove, removeLabel, disabled = false, className, children, ...rest}: ChipTextProps) {
  return (
    <span data-slot="field-chip-value" className={cn(CHIP_FORM, CHIP_READ, empty && 'text-muted-foreground', onRemove !== undefined && 'pr-1', className)} {...rest}>
      {leading}
      <span className="inline-flex min-w-0 items-center gap-1.5 truncate">{children}</span>
      {onRemove !== undefined && (
        <button
          type="button"
          aria-label={removeLabel}
          disabled={disabled}
          onClick={onRemove}
          className={CHIP_REMOVE}
        >
          <CloseIcon aria-hidden />
        </button>
      )}
    </span>
  )
}
