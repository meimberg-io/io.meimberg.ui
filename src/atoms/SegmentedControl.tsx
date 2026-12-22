'use client'

// SegmentedControl — Einfachauswahl aus 2+ Optionen mit gleitendem Thumb.
// Semantik: `radiogroup` mit `radio`-Segmenten und Roving Tabindex; ←/→
// (bzw. ↑/↓) wählen das vorige/nächste Segment (umlaufend), Home/End das
// erste/letzte.
//
// Größen: `lg` 40 px (Default, Formulare, volle Breite) · `md` 30 px ·
// `sm` 26 px (Filterleisten, inhaltsbreit). Die Segmente sind gleich breit
// (`auto-cols-fr`): der Thumb ist per calc() eine Segmentbreite breit
// (`--seg-count`) und gleitet um ganze Breiten (`--seg-index`) — ohne JS-Maße.
//
// An option may carry a `count`, shown as a `Count` after its label.
//
// `look="field"` draws the track as a field: the field surface with a hairline
// border, as the segmented input of a form has it. Its chosen cell is a darker
// surface without shadow or line, so no second line stands inside the field's.
// An option with `pressure` leads with a 7 px dot of its level; chosen, its
// cell is filled lightly with the level's colour (`fill-chosen`) and its label
// reads in the text colour.
//
// `value: null` chooses nothing: no thumb stands, the first segment holds the
// tab stop and an arrow key chooses the first or the last segment.

import {useRef, type CSSProperties, type KeyboardEvent, type ReactNode} from 'react'
import * as m from 'motion/react-m'
import {MotionScope, SETTLE} from '../internal/motion'
import {SEGMENT_THUMB, SEGMENT_TRACK_SM, SEGMENT_SM} from '../internal/segment-form'
import {cn} from '../lib/cn'
import {PRESSURE_FILL, type Pressure} from '../lib/visual-language'
import {CONTROL_SIZE, type IconComponent} from '../lib/variants'
import {Count} from '../particles/Count'
import {Icon} from '../particles/Icon'

export type SegmentedControlSize = 'sm' | 'md' | 'lg'

export type SegmentedControlLook = 'track' | 'field'

export interface SegmentedControlOption<T extends string> {
  value: T
  /** Sichtbares Label; weglassen für Icon-only-Segmente (dann `ariaLabel` setzen). */
  label?: ReactNode
  /** Icon vor dem Label; die Komponente setzt die Größe. */
  icon?: IconComponent
  /** Accessible Name (und Tooltip bei Icon-only). */
  ariaLabel?: string
  /** A level of the pressure scale: a dot in its colour leads, and the chosen segment is filled lightly with it. */
  pressure?: Pressure
  /** A number after the label, as a `Count`, e.g. the rows behind a view. */
  count?: number
  /** What the number counts, read after the label ("12 rows"); the number itself is then silent. Without it the number is read as it stands. */
  countLabel?: string
}

export interface SegmentedControlProps<T extends string> {
  /** The chosen option; `null` for none. */
  value: T | null
  options: ReadonlyArray<SegmentedControlOption<T>>
  onChange: (next: T) => void
  /** `lg` 40 px (Default) · `md` 30 px · `sm` 26 px. */
  size?: SegmentedControlSize
  /** `track` (Default): a grey pill track · `field`: the surface of a field. */
  look?: SegmentedControlLook
  disabled?: boolean
  className?: string
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

// Thumb-Inset = Container-Padding (p-1 bzw. p-0.5), damit der Thumb bündig sitzt.
const SIZE_CLASS: Record<SegmentedControlSize, {root: string; thumb: string; segment: string}> = {
  lg: {
    root: cn('grid', CONTROL_SIZE.lg.height, 'rounded-full p-1'),
    thumb: 'inset-y-1 left-1 w-[calc((100%-8px)/var(--seg-count))] rounded-full',
    segment: 'gap-2 rounded-full px-3 body',
  },
  md: {
    root: cn('inline-grid', CONTROL_SIZE.md.height, 'rounded-full p-0.5'),
    thumb: 'inset-y-0.5 left-0.5 w-[calc((100%-4px)/var(--seg-count))] rounded-full',
    segment: 'gap-1.5 rounded-full px-3 body',
  },
  sm: {
    root: cn('inline-grid', SEGMENT_TRACK_SM),
    thumb: 'inset-y-0.5 left-0.5 w-[calc((100%-4px)/var(--seg-count))] rounded-full',
    segment: SEGMENT_SM,
  },
}

// The track of a field: field surface, hairline border, the radius of a field. `lg` has the height of a field.
const FIELD_SIZE_CLASS: Record<SegmentedControlSize, {root: string; thumb: string; segment: string}> = {
  lg: {
    root: 'grid h-field p-[3px]',
    thumb: 'inset-y-[3px] left-[3px] w-[calc((100%-6px)/var(--seg-count))] rounded-[calc(var(--role-radius-control)-3px)]',
    segment: 'gap-2 rounded-[calc(var(--role-radius-control)-3px)] px-3 body',
  },
  md: {
    root: cn('inline-grid', CONTROL_SIZE.md.height, 'p-[3px]'),
    thumb: 'inset-y-[3px] left-[3px] w-[calc((100%-6px)/var(--seg-count))] rounded-[calc(var(--role-radius-control)-3px)]',
    segment: 'gap-1.5 rounded-[calc(var(--role-radius-control)-3px)] px-3 body',
  },
  sm: {
    root: cn('inline-grid', CONTROL_SIZE.sm.height, 'p-0.5'),
    thumb: 'inset-y-0.5 left-0.5 w-[calc((100%-4px)/var(--seg-count))] rounded-[calc(var(--role-radius-control)-2px)]',
    segment: 'gap-1 rounded-[calc(var(--role-radius-control)-2px)] px-3 caption font-medium',
  },
}

const FIELD_TRACK = 'rounded-control border border-input bg-field hover:border-input-hover'

const PRESSURE_TINT: Record<Pressure, string> = {
  1: 'tint-pressure-1',
  2: 'tint-pressure-2',
  3: 'tint-pressure-3',
  4: 'tint-pressure-4',
  5: 'tint-pressure-5',
}

function thumbClass(look: SegmentedControlLook, pressure: Pressure | undefined): string {
  if (pressure !== undefined) return cn(PRESSURE_TINT[pressure], 'fill-chosen')
  return look === 'field' ? 'bg-surface-3' : SEGMENT_THUMB
}

const NEXT_KEYS = new Set(['ArrowRight', 'ArrowDown'])
const PREV_KEYS = new Set(['ArrowLeft', 'ArrowUp'])

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  size = 'lg',
  look = 'track',
  disabled = false,
  className,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
}: SegmentedControlProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const selected = options.findIndex(o => o.value === value)
  const index = Math.max(0, selected)
  const s = look === 'field' ? FIELD_SIZE_CLASS[size] : SIZE_CLASS[size]
  const chosenPressure = selected < 0 ? undefined : options[selected]?.pressure
  const style = {'--seg-count': options.length, '--seg-index': index} as CSSProperties

  const select = (i: number) => {
    const opt = options[i]
    if (!opt) return
    refs.current[i]?.focus()
    if (opt.value !== value) onChange(opt.value)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = options.length - 1
    let next: number | null = null
    if (NEXT_KEYS.has(e.key)) next = selected < 0 ? 0 : index === last ? 0 : index + 1
    else if (PREV_KEYS.has(e.key)) next = selected < 0 ? last : index === 0 ? last : index - 1
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = last
    if (next === null) return
    e.preventDefault()
    select(next)
  }

  return (
    <div
      role="radiogroup"
      id={id}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid || undefined}
      aria-disabled={disabled || undefined}
      data-disabled={disabled || undefined}
      onKeyDown={disabled ? undefined : onKeyDown}
      className={cn('relative grid-flow-col auto-cols-fr aria-invalid:ring-1 aria-invalid:ring-destructive', look === 'field' ? FIELD_TRACK : 'bg-surface-2', s.root, className)}
      style={style}
    >
      {/* Moved by Motion, not by a CSS transition: a theme switch turns every transition off for a moment, and the thumb of
          the theme toggle would jump instead of glide. */}
      <MotionScope>
        <m.span
          aria-hidden
          hidden={selected < 0}
          data-slot="thumb"
          initial={false}
          animate={{x: `${index * 100}%`}}
          transition={SETTLE}
          className={cn('absolute', s.thumb, thumbClass(look, chosenPressure))}
        />
      </MotionScope>
      {options.map((opt, i) => {
        const on = i === selected
        const tabbable = i === index
        return (
          <button
            key={opt.value}
            ref={el => { refs.current[i] = el }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={opt.ariaLabel}
            title={opt.label == null ? opt.ariaLabel : undefined}
            data-on={on}
            tabIndex={tabbable ? 0 : -1}
            disabled={disabled}
            onClick={() => select(i)}
            className={cn(
              'relative z-[1] flex min-w-0 cursor-pointer items-center justify-center whitespace-nowrap border-0 bg-transparent font-medium text-muted-foreground transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring data-[on=true]:text-foreground disabled:cursor-not-allowed disabled:opacity-50',
              s.segment,
            )}
          >
            {opt.pressure !== undefined && <span aria-hidden data-slot="pressure-dot" className={cn('size-[7px] shrink-0 rounded-full', PRESSURE_FILL[opt.pressure])} />}
            {opt.icon && <Icon icon={opt.icon} size={CONTROL_SIZE[size].icon} />}
            {opt.label != null && <span>{opt.label}</span>}
            {opt.count !== undefined && (
              <>
                <Count value={opt.count} aria-hidden={opt.countLabel === undefined ? undefined : true} />
                {opt.countLabel !== undefined && <span className="sr-only">, {opt.countLabel}</span>}
              </>
            )}
          </button>
        )
      })}
    </div>
  )
}
