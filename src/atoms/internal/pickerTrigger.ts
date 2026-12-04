// Trigger geometry and surface shared by the popover pickers (`DatePicker`,
// `MonthPicker`, `DateRangePicker`).

import {cn} from '../../lib/cn'
import {CONTROL_SIZE} from '../../lib/variants'
import {CHIP_EDITABLE, CHIP_FORM} from '../../internal/chip-form'
import {FIELD_INVALID_CLASS} from './fieldInvalid'

/** `sm`: 26 px, the chip of a record's head row. `md`: 30 px, `w-auto`. `lg`: fixed 40 px, `w-full`. */
export type PickerSize = 'sm' | 'md' | 'lg'

/**
 * The text step of every field trigger: `Select`, `Combobox`, `TextField` and the pickers read the same at each
 * height, as `field-shell` sets it.
 */
export const FIELD_TRIGGER_TEXT = 'body-sm'

const SIZE_CLASS: Record<Exclude<PickerSize, 'sm'>, string> = {
  md: cn(CONTROL_SIZE.md.height, CONTROL_SIZE.md.text, 'w-auto gap-1.5 px-2.5'),
  lg: cn(CONTROL_SIZE.lg.height, FIELD_TRIGGER_TEXT, 'w-full gap-2 px-3'),
}

// Default size: the height of a field (`h-field`) instead of a fixed step.
const DEFAULT_SIZE_CLASS = cn('h-field', FIELD_TRIGGER_TEXT, 'w-full gap-2 px-3')

/** Whether a trigger is as wide as its content (`sm`, `md`) rather than its place. */
export function isCompactPicker(size: PickerSize | undefined): boolean {
  return size === 'sm' || size === 'md'
}

/**
 * The surface of a trigger: as a field (`lg` and the default) the surface of `Select` and `TextField` (`field-shell`:
 * field surface, hairline border), as `md` the surface of a `Select` pill in a property row, as `sm` that of a chip.
 */
export function pickerSurfaceClass(size: PickerSize | undefined): string {
  if (size === 'sm') return CHIP_EDITABLE
  return cn(
    size === 'md'
      ? 'border border-input bg-background state-hover disabled:hover:bg-background'
      : 'border border-input bg-field hover:border-input-hover disabled:hover:border-input',
    DUE_SURFACE,
  )
}

// A due day, today or late: the whole field in amber, as `field-shell[data-due]`.
const DUE_SURFACE =
  'data-[due=true]:border-field-due-border data-[due=true]:bg-field-due data-[due=true]:font-medium data-[due=true]:text-field-due-foreground data-[due=true]:[&_svg]:text-current'

export function pickerTriggerClass(size: PickerSize | undefined, className: string | undefined): string {
  if (size === 'sm') return cn(CHIP_FORM, CHIP_EDITABLE, 'text-left', className)
  return cn(
    'focus-ring inline-flex items-center rounded-control text-left transition-colors cursor-pointer',
    pickerSurfaceClass(size),
    size === undefined ? DEFAULT_SIZE_CLASS : SIZE_CLASS[size],
    'focus:outline-none',
    'disabled:cursor-not-allowed disabled:opacity-50',
    FIELD_INVALID_CLASS,
    className,
  )
}
