// Trigger geometry shared by the popover pickers (`MonthPicker`, `DateRangePicker`);
// the same steps as `DatePicker`.

import {cn} from '../../lib/cn'
import {CONTROL_SIZE} from '../../lib/variants'
import {FIELD_INVALID_CLASS} from './fieldInvalid'

/** `sm`: 32 px, `w-auto`. `lg`: fixed 40 px, `w-full`. */
export type PickerSize = 'sm' | 'lg'

const SIZE_CLASS: Record<PickerSize, string> = {
  sm: cn(CONTROL_SIZE.sm.height, CONTROL_SIZE.sm.text, 'w-auto gap-1.5 px-2.5'),
  lg: cn(CONTROL_SIZE.lg.height, CONTROL_SIZE.lg.text, 'w-full gap-2 px-3'),
}

// Default size: the height follows the density tier instead of a fixed step.
const DEFAULT_SIZE_CLASS = cn('h-field', CONTROL_SIZE.lg.text, 'w-full gap-2 px-3')

export function pickerTriggerClass(size: PickerSize | undefined, className: string | undefined): string {
  return cn(
    'focus-ring inline-flex items-center rounded-md border border-input bg-background text-left transition-colors cursor-pointer',
    size === undefined ? DEFAULT_SIZE_CLASS : SIZE_CLASS[size],
    'hover:bg-accent/50 focus:outline-none',
    'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-background',
    FIELD_INVALID_CLASS,
    className,
  )
}
