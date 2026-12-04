'use client'

// PressureChips — the priority chips of the filter bar as a controlled molecule of their own (E-12): per level of the
// pressure scale one chip with its dot and the number of rows behind it; pressed it takes the tint of its level, the
// word is its tooltip and accessible name. It stands wherever such counters stand outside a toolbar and a collection,
// e.g. on the tile of a project that counts its tasks per priority and filters them by a click.
//
// It is the same chip as the quick filter of a priority (`internal/pressure-chip.tsx`, built from the one chip form);
// `size="compact"` is its 24 px tier for a tile. `extra` adds entries that are no level of the scale, e.g. the count of
// done rows, with a dot in their tone. The component keeps no state: `pressed` is the set of keys that are on, and a
// click calls `onPressedChange` with the set it would make. Without `onPressedChange` the chips only show the counts:
// static chips, no buttons, so they may stand inside the link of a tile.
//
// The number stays `Count`; a counter that is pressable is this chip, not a mode of `Count`.

import {useMemo} from 'react'
import {useLabels, useUiLocale} from '../i18n/context'
import {defaultFilterMenuLabels, fillLabel, type FilterMenuLabels} from '../internal/collection/labels'
import {OptionMark} from '../internal/collection/option-mark'
import {PressureChip} from '../internal/pressure-chip'
import {Chip, type ChipSize} from '../atoms/Chip'
import {cn} from '../lib/cn'
import {formatNumber} from '../lib/format'
import type {Tone} from '../lib/variants'
import {PRESSURES, type Pressure} from '../lib/visual-language'

/** A level of the pressure scale, or the key of an entry of `extra`. */
export type PressureChipKey = Pressure | (string & {})

/** An entry beside the levels, e.g. "Done" with its count. */
export interface PressureChipsExtra {
  key: string
  label: string
  count: number
  /** The dot and, pressed, the tint of the chip. Default `neutral`. */
  tone?: Tone
}

export interface PressureChipsProps {
  /** The word of each level, its tooltip and accessible name. Only levels with a word are shown. */
  labels: Partial<Record<Pressure, string>>
  /** The number of rows per level; a level without a number shows 0. */
  counts: Partial<Record<Pressure, number>>
  /** The keys that are on: levels and keys of `extra`. */
  pressed?: readonly PressureChipKey[]
  /** The set of pressed keys after a click. Without it the chips only show. */
  onPressedChange?: (pressed: PressureChipKey[]) => void
  /** Entries after the levels. */
  extra?: readonly PressureChipsExtra[]
  /** `default` 26 px, as in the filter bar · `compact` 24 px, for a tile. */
  size?: 'default' | 'compact'
  /** Name of the group for assistive technology, e.g. "Open tasks by priority". */
  label: string
  className?: string
  /** The texts of the number ("{count} rows") are those of the filter menu. */
  countLabels?: Partial<Pick<FilterMenuLabels, 'chipCount' | 'chipCountOne'>>
}

const CHIP_SIZE: Record<NonNullable<PressureChipsProps['size']>, ChipSize> = {default: 'sm', compact: 'compact'}

export function PressureChips({labels, counts, pressed = [], onPressedChange, extra = [], size = 'default', label, className, countLabels}: PressureChipsProps) {
  const l = useLabels('filterMenu', defaultFilterMenuLabels, countLabels)
  const locale = useUiLocale()
  const levels = useMemo(() => PRESSURES.filter(level => labels[level] !== undefined), [labels])
  const on = new Set<PressureChipKey>(pressed)
  const readOnly = onPressedChange === undefined
  const toggle = (key: PressureChipKey) => {
    if (onPressedChange === undefined) return
    onPressedChange(on.has(key) ? pressed.filter(entry => entry !== key) : [...pressed, key])
  }
  const named = (count: number) => fillLabel(count === 1 ? l.chipCountOne : l.chipCount, {count: formatNumber(count, {locale})})
  if (levels.length === 0 && extra.length === 0) return null
  return (
    <div role="group" aria-label={label} data-slot="pressure-chips" data-size={size} className={cn('flex min-w-0 flex-wrap items-center', size === 'compact' ? 'gap-1' : 'gap-1.5', className)}>
      {levels.map(level => {
        const count = counts[level] ?? 0
        const word = labels[level]!
        return (
          <PressureChip
            key={level}
            data-slot="pressure-chip"
            data-value={level}
            pressure={level}
            label={word}
            marksOnly
            nameWithCount={`${word}, ${named(count)}`}
            pressed={on.has(level)}
            empty={count === 0 && !on.has(level)}
            count={count}
            countLabel={named(count)}
            size={CHIP_SIZE[size]}
            readOnly={readOnly}
            onClick={readOnly ? undefined : () => toggle(level)}
          />
        )
      })}
      {extra.map(entry => (
        <Chip
          key={entry.key}
          data-slot="pressure-chip"
          data-value={entry.key}
          size={CHIP_SIZE[size]}
          tone={entry.tone ?? 'neutral'}
          active={on.has(entry.key)}
          leading={<OptionMark tone={entry.tone ?? 'neutral'} />}
          title={entry.label}
          aria-label={`${entry.label}, ${named(entry.count)}`}
          count={entry.count}
          countLabel={named(entry.count)}
          readOnly={readOnly}
          onClick={readOnly ? undefined : () => toggle(entry.key)}
        />
      ))}
    </div>
  )
}
