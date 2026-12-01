// The chip of a level of the pressure scale (E-12): the dot (or the icon) in the colour of the level, the number of
// rows behind it as a flush `Count`, and while pressed the tint of the level. It stands as its mark alone, the word as
// tooltip and accessible name, or keeps its word. The filter chips of a priority and of a due date and the standalone
// `PressureChips` are this one chip.

import type {ReactNode} from 'react'
import {Chip, type ChipSize, type ChipToggleProps} from '../atoms/Chip'
import {cn} from '../lib/cn'
import type {IconComponent} from '../lib/variants'
import type {Pressure} from '../lib/visual-language'
import {CHIP_ON_PRESSURE} from './chip-form'
import {QUICK_FILTER_PRESSURE_ICON} from './collection/quick-filter'
import {PressureDot} from './role-value'

export interface PressureChipProps extends Omit<ChipToggleProps, 'tone' | 'icon' | 'leading' | 'active' | 'children' | 'size'> {
  pressure: Pressure
  /** The mark instead of the dot, e.g. the clock of today's rows; it takes the colour of the level. */
  markIcon?: IconComponent
  label: string
  pressed: boolean
  /** The chip shows its state only and cannot be pressed. */
  readOnly?: boolean
  /** The chip shows its mark alone; `label` is its tooltip and, with the number, its accessible name. */
  marksOnly?: boolean
  /** The chip leads to no row: its mark dims, its word keeps its contrast. */
  empty?: boolean
  /** `aria-label` of a mark-only chip with the number, e.g. "Urgent, 3 rows". */
  nameWithCount?: string
  size?: ChipSize
}

export function PressureChip({pressure, markIcon: MarkIcon, label, pressed, readOnly = false, marksOnly = false, empty = false, nameWithCount, size, className, ...rest}: PressureChipProps): ReactNode {
  const mark =
    MarkIcon === undefined ? <PressureDot pressure={pressure} /> : <MarkIcon aria-hidden data-slot="option-icon" className={cn('size-3 shrink-0', QUICK_FILTER_PRESSURE_ICON[pressure])} />
  return (
    <Chip
      data-pressure={pressure}
      data-empty={empty || undefined}
      className={cn(CHIP_ON_PRESSURE[pressure], empty && '[&_[data-slot=option-icon]]:opacity-40 [&_[data-slot=pressure-dot]]:opacity-40', className)}
      active={pressed}
      readOnly={readOnly}
      size={size}
      leading={mark}
      title={marksOnly ? label : undefined}
      aria-label={marksOnly ? nameWithCount ?? label : undefined}
      {...rest}
    >
      {marksOnly ? undefined : label}
    </Chip>
  )
}
