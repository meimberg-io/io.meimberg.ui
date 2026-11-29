// Trigger geometry and surface shared by the popover pickers (`DatePicker`,
// `MonthPicker`, `DateRangePicker`).

import {cn} from '../../lib/cn'
import {CONTROL_SIZE} from '../../lib/variants'
import {FIELD_INVALID_CLASS} from './fieldInvalid'

/** `sm`: 32 px, `w-auto`. `lg`: fixed 40 px, `w-full`. */
export type PickerSize = 'sm' | 'lg'

/**
 * The text step of every field trigger: `Select`, `Combobox`, `TextField` and the pickers read the same at each
 * height, as `field-shell` sets it.
 */
export const FIELD_TRIGGER_TEXT = 'body-sm'

const SIZE_CLASS: Record<PickerSize, string> = {
  sm: cn(CONTROL_SIZE.sm.height, CONTROL_SIZE.sm.text, 'w-auto gap-1.5 px-2.5'),
  lg: cn(CONTROL_SIZE.lg.height, FIELD_TRIGGER_TEXT, 'w-full gap-2 px-3'),
}

// Default size: the height follows the density tier instead of a fixed step.
const DEFAULT_SIZE_CLASS = cn('h-field', FIELD_TRIGGER_TEXT, 'w-full gap-2 px-3')

/**
 * The surface of a trigger: as a field (`lg` and the default) the surface of `Select` and `TextField` (`field-shell`:
 * card, 1.5 px border), as a chip (`sm`) the surface of a `Select` pill in a property row.
 */
export function pickerSurfaceClass(size: PickerSize | undefined): string {
  return size === 'sm'
    ? 'border border-input bg-background hover:bg-accent/50 disabled:hover:bg-background'
    : 'border-[1.5px] border-border bg-card hover:bg-accent/40 disabled:hover:bg-card'
}

export function pickerTriggerClass(size: PickerSize | undefined, className: string | undefined): string {
  return cn(
    'focus-ring inline-flex items-center rounded-md text-left transition-colors cursor-pointer',
    pickerSurfaceClass(size),
    size === undefined ? DEFAULT_SIZE_CLASS : SIZE_CLASS[size],
    'focus:outline-none',
    'disabled:cursor-not-allowed disabled:opacity-50',
    FIELD_INVALID_CLASS,
    className,
  )
}
