// The one form of a chip, and the three families of controls built from it
// (E-12). Every chip is 28 px high including a 1 px border (the `sm` control),
// 12 px / 500 type, 12 px of padding, 6 px between its parts, a 14 px icon and
// the rounding of a control. Nothing else defines this geometry.
//
//   filter chip    a toggle: off is `surface-control`, on is `state-tinted` in
//                  the tint of its meaning (`tint-*`); a leading icon or dot and
//                  a flush `Count` are optional
//   choice trigger a button that opens a menu: a square well flush at the left
//                  (a `ContextTile` flush or an icon on a sunken surface), then
//                  the value, then a faint chevron
//   value chip     the chip of a record's head: editable (white with border, the
//                  chevron or check), read-only (sunken, no border), add (dashed)
//
// `CHIP_FORM_ROOMY` is the same definition at the 32 px of a property bar next
// to form triggers; nothing but the height differs. `CHIP_FORM_COMPACT` is the
// 24 px tier for chips on a tile or a card.
//
// Every class is a full literal, so Tailwind finds it in the source.

import {FIELD_INVALID_CLASS} from '../atoms/internal/fieldInvalid'
import {cn} from '../lib/cn'

/** The space between the parts of a chip. */
export const CHIP_GAP = 'gap-1.5'

/** The geometry of every chip: height with border, padding, gap, type, icon, rounding. */
export const CHIP_FORM = cn(
  'inline-flex h-7 min-w-0 max-w-64 shrink-0 items-center rounded-control border px-3 caption font-medium whitespace-nowrap align-middle [&:is(button,a)]:tap-area [&_:is(button,a)]:tap-area [&_svg]:size-3.5 [&_svg]:shrink-0',
  // The count's compartment reaches over the whole padding, to the border, with no light gap before it.
  '[--count-bleed:12px]',
  CHIP_GAP,
)

/**
 * The form of a quiet chip, in the row of the toolbar's card: 28 px like every chip, in the type of the text beside it
 * (12 px) and with less padding, since no border frames it.
 */
export const CHIP_FORM_QUIET = cn(
  'inline-flex h-7 min-w-0 max-w-64 shrink-0 items-center rounded-control border px-2 caption font-medium whitespace-nowrap align-middle [&:is(button,a)]:tap-area [&_:is(button,a)]:tap-area [&_svg]:size-3.5 [&_svg]:shrink-0',
  'gap-1.5',
)

/** The same form 32 px high, for a property bar beside form triggers. */
export const CHIP_FORM_ROOMY = cn(CHIP_FORM, 'h-8')

/** The same form 24 px high, for a chip on a tile or a card, beside text of 12 px; nothing but height, padding and the number's reach differ. */
export const CHIP_FORM_COMPACT = cn(CHIP_FORM, 'h-6 px-2 [--count-bleed:8px]')

/** Behaviour of a chip that can be pressed: pointer, focus ring, colour change. */
export const CHIP_ACTION = 'cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 ring-focus disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50'

/** A filter chip that is off, or a choice trigger without a value. */
export const CHIP_OFF = 'surface-control text-muted-foreground state-hover hover:text-foreground'

/** A filter chip that is off among quiet chips (the row of the toolbar's card): no surface, no border, the hover only. */
export const CHIP_OFF_QUIET = 'border-transparent bg-transparent text-foreground state-hover'

/** A chip that only shows its state and cannot be pressed: the form of `CHIP_OFF` without hover. */
export const CHIP_STILL = 'surface-control text-muted-foreground'

/** A filter chip that is on, in the tint of its meaning; `tint-primary` unless the chip names another. */
export const CHIP_ON = 'state-tinted tint-primary'

/** The tint a pressed chip takes by its level of the pressure scale; the variant lets it win over `CHIP_ON`. */
export const CHIP_ON_PRESSURE = {
  1: 'aria-pressed:tint-pressure-1 data-active:tint-pressure-1',
  2: 'aria-pressed:tint-pressure-2 data-active:tint-pressure-2',
  3: 'aria-pressed:tint-pressure-3 data-active:tint-pressure-3',
  4: 'aria-pressed:tint-pressure-4 data-active:tint-pressure-4',
  5: 'aria-pressed:tint-pressure-5 data-active:tint-pressure-5',
} as const

/** A scope switch that is on ("only the current one"): tinted in the neutral colour. */
export const CHIP_ON_NEUTRAL = 'state-tinted tint-neutral'

/** What a value chip that opens an input or toggles does: pointer, focus ring, open state, invalid state; no ground. */
export const CHIP_EDITABLE_BEHAVIOUR = cn(
  'pill-hover cursor-pointer',
  'focus:outline-none focus-visible:ring-2 ring-focus data-[state=open]:state-active',
  'disabled:cursor-not-allowed disabled:opacity-50',
  FIELD_INVALID_CLASS,
)

/** The surface of a value chip that opens an input or toggles: white with a border. */
export const CHIP_EDITABLE = cn(CHIP_EDITABLE_BEHAVIOUR, 'surface-control text-foreground')

/** The surface of a value chip that only reads: no border to press, no hover. */
export const CHIP_READ = 'border-transparent surface-sunken text-foreground'

/** The chip that adds a value beside the value chips of a field with several: dashed, no surface of its own. */
export const CHIP_ADD = 'border-dashed bg-transparent text-muted-foreground hover:text-foreground'

/** The faint chevron at the end of a chip that opens a menu. */
export const CHIP_CHEVRON = 'size-[11px]! text-faint'

/**
 * The well of a choice trigger: a square flush at the left, the trigger's height inside its border (24 px of 26),
 * holding a flush `ContextTile` or an icon on a sunken surface. It never shrinks.
 */
export const CHIP_WELL_SIZE = 'size-6 aspect-square shrink-0'

/** The well with its default ground: an icon on a sunken surface. */
export const CHIP_WELL = cn('grid place-items-center overflow-hidden surface-sunken text-muted-foreground', CHIP_WELL_SIZE)

/** A `ContextTile` flush in the well of a choice trigger. */
export const CHIP_WELL_TILE = 'size-6 w-7 aspect-square'

/** A choice trigger: the chip form with the well at its left edge instead of padding. */
export const CHIP_CHOICE = 'overflow-hidden pl-0'

/** The button that removes a value from a chip. */
export const CHIP_REMOVE =
  'inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50'
