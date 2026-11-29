// The chip family of a record's head row (`RecordFields layout="chips"`): the
// editable chip, the toggle, the read-only chip and the value chips of a field
// with several values share one height, radius and type, those of the pills of
// the toolbar. The pickers take the same form as their size `xs`.
//
// Every class is a full literal, so Tailwind finds it in the source.

import type {ButtonHTMLAttributes, HTMLAttributes, ReactNode, Ref} from 'react'
import {cn} from '../lib/cn'
import {Check, ChevronDown, CloseIcon} from '../particles/icons'
import {FIELD_INVALID_CLASS} from '../atoms/internal/fieldInvalid'

/** Height, radius, padding and type of every chip of the family. */
export const CHIP_SHAPE = 'inline-flex h-6.5 min-w-0 max-w-64 shrink-0 items-center gap-1.5 rounded-md border px-2.5 caption font-medium whitespace-nowrap align-middle [&_svg]:size-3 [&_svg]:shrink-0'

/** The surface of a chip that opens an input or toggles. */
export const CHIP_EDITABLE = cn(
  'pill-hover cursor-pointer border-border bg-card text-foreground',
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 data-[state=open]:bg-accent/40',
  'disabled:cursor-not-allowed disabled:opacity-50',
  FIELD_INVALID_CLASS,
)

/** The surface of a chip that only reads: no border to press, no hover. */
export const CHIP_READ = 'border-transparent bg-muted text-foreground'

/** The chip that adds a value beside the value chips of a field with several: dashed, no surface of its own. */
export const CHIP_ADD = 'border-dashed bg-transparent text-muted-foreground hover:text-foreground'

/** A toggle that is on. */
export const CHIP_ON = 'border-primary/30 bg-primary/10 text-primary-text'

const CHEVRON = 'size-[11px]! text-muted-foreground'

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
      className={cn(CHIP_SHAPE, CHIP_EDITABLE, toggle && pressed && CHIP_ON, (empty || (toggle && !pressed)) && 'text-muted-foreground', className)}
      {...rest}
    >
      {toggle && pressed ? <Check aria-hidden /> : leading}
      <span data-slot="field-chip-text" className="inline-flex min-w-0 items-center gap-1.5 truncate">
        {children}
      </span>
      {chevron && !toggle && <ChevronDown aria-hidden className={CHEVRON} />}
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
    <span data-slot="field-chip-value" className={cn(CHIP_SHAPE, CHIP_READ, empty && 'text-muted-foreground', onRemove !== undefined && 'pr-1', className)} {...rest}>
      {leading}
      <span className="inline-flex min-w-0 items-center gap-1.5 truncate">{children}</span>
      {onRemove !== undefined && (
        <button
          type="button"
          aria-label={removeLabel}
          disabled={disabled}
          onClick={onRemove}
          className="inline-flex size-4.5 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CloseIcon aria-hidden />
        </button>
      )}
    </span>
  )
}
