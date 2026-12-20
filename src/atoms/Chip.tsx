'use client'

// Chip — interaktive Pill in zwei Formen:
//   · Toggle (Default): `<button aria-pressed>` für Filter, Saved-Views,
//     Tab-artige Auswahlen; `active` tönt ihn im `tone`, `count` zeigt eine
//     Zahl rechts.
//   · Entfernbar (`onRemove`): `<span>` mit ✕-Button für angewendete Filter;
//     immer im `tone` getönt, `prefix` steht gedämpft vor dem Wert.
// Die Form ist die eine Chip-Form (`internal/chip-form.ts`): `sm` 26 px
// (Filterleisten), `md` dieselbe Form mit 30 px (Property-Bars neben
// Form-Triggern), `compact` 24 px für Chips auf einer Kachel. Der Zähler steht als bündiges Fach rechts.
// `compactBelow` blendet das Label unterhalb des Breakpoints aus; Icon,
// Count und ✕ bleiben.
//
// Die Klassen-Strings stehen als Literale, damit Tailwind sie beim Scan der
// Package-Quelle findet.

import type {ButtonHTMLAttributes, HTMLAttributes, ReactNode} from 'react'
import {cn} from '../lib/cn'
import {SHOW_FROM, type Breakpoint, type IconComponent, type Tone} from '../lib/variants'
import {CHIP_ACTION, CHIP_REMOVE, CHIP_FORM, CHIP_FORM_COMPACT, CHIP_FORM_QUIET, CHIP_FORM_ROOMY, CHIP_STILL} from '../internal/chip-form'
import {useChipOff, useQuietChips} from '../internal/chip-surface'
import {useLabels} from '../i18n/context'
import {Count} from '../particles/Count'
import {Icon} from '../particles/Icon'
import {CloseIcon} from '../particles/icons'

export type ChipSize = 'compact' | 'sm' | 'md'

export interface ChipLabels {
  /** a11y-Label des ✕-Buttons. */
  remove: string
}

const defaultLabels: ChipLabels = {
  remove: 'Remove filter',
}

const SIZE_CLASS: Record<ChipSize, string> = {
  compact: CHIP_FORM_COMPACT,
  sm: CHIP_FORM,
  md: CHIP_FORM_ROOMY,
}

/** Getönter Zustand: aktiver Toggle und entfernbarer Chip. */
/** The icon of a quiet chip that is off, in the colour of its meaning; primary and neutral stay plain. */
const QUIET_ICON: Record<Tone, string | undefined> = {
  neutral: undefined,
  primary: undefined,
  success: 'tint-success [&_svg]:text-[color:var(--role-text)]',
  warning: 'tint-warning [&_svg]:text-[color:var(--role-text)]',
  info: 'tint-info [&_svg]:text-[color:var(--role-text)]',
  ai: 'tint-ai [&_svg]:text-[color:var(--role-text)]',
  destructive: 'tint-destructive [&_svg]:text-[color:var(--role-text)]',
}

const TINT_CLASS: Record<Tone, string> = {
  neutral: 'state-tinted tint-neutral',
  primary: 'state-tinted tint-primary',
  success: 'state-tinted tint-success',
  warning: 'state-tinted tint-warning',
  info: 'state-tinted tint-info',
  ai: 'state-tinted tint-ai',
  destructive: 'state-tinted tint-destructive',
}

interface ChipCommon {
  /** Farbe des getönten Zustands. Default `primary`. */
  tone?: Tone
  /** `compact` 24 px (Karten, Kacheln) · `sm` 26 px (Default) · `md` 30 px. */
  size?: ChipSize
  /** Führendes Icon; der Chip setzt die Größe. */
  icon?: IconComponent
  /** Beliebiges führendes Visual (Dot, Glyph, Avatar) — Alternative zu `icon`. */
  leading?: ReactNode
  /**
   * Label unterhalb dieses Breakpoints ausblenden (Icon bleibt). Ein
   * String-Label wird dann zum `aria-label` (Toggle) bzw. `title`
   * (entfernbar); bei Nicht-String-Labels `aria-label` selbst setzen.
   */
  compactBelow?: Breakpoint
  className?: string
  children?: ReactNode
}

export type ChipToggleProps = ChipCommon &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'prefix'> & {
    /** Aktiver Toggle-Zustand (`aria-pressed`). */
    active?: boolean
    /** Zahl rechts neben dem Label, als bündiges Fach am Rand des Chips. */
    count?: number
    /** Was die Zahl zählt, für Screenreader („3 Treffer"); gesetzt, ist die Zahl selbst stumm. */
    countLabel?: string
    /**
     * Shows its state only and cannot be pressed: a `<span>` of the same form without focus and hover; `aria-label`
     * becomes text for screen readers and `aria-pressed` is left out.
     */
    readOnly?: boolean
    onRemove?: undefined
    prefix?: undefined
    labels?: undefined
  }

export type ChipRemovableProps = ChipCommon &
  Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'prefix'> & {
    /** Rendert den ✕-Button. */
    onRemove: () => void
    /** Gedämpfter Prefix vor dem Wert (z. B. „Project:"). */
    prefix?: ReactNode
    labels?: Partial<ChipLabels>
    active?: undefined
    count?: undefined
    countLabel?: undefined
  }

export type ChipProps = ChipToggleProps | ChipRemovableProps

/** The label gives way inside the chip's greatest width: it ends in an ellipsis instead of running past the chip. */
function labelClass(compactBelow: Breakpoint | undefined): string {
  return compactBelow ? cn(SHOW_FROM[compactBelow], 'min-w-0 items-center gap-1 overflow-hidden') : 'min-w-0 truncate'
}

/** The whole label of a string, shown on hover over a label that may end in an ellipsis. */
function labelTitle(children: ReactNode): string | undefined {
  return typeof children === 'string' ? children : undefined
}

/** Accessible Name, wenn das sichtbare Label ausgeblendet werden kann. */
function compactName(compactBelow: Breakpoint | undefined, children: ReactNode): string | undefined {
  return compactBelow && compactBelow !== 'none' && typeof children === 'string' ? children : undefined
}

function Leading({icon, leading}: Pick<ChipCommon, 'icon' | 'leading'>) {
  if (icon) return <Icon icon={icon} size="sm" />
  return <>{leading}</>
}

export function Chip(props: ChipProps) {
  if (props.onRemove !== undefined) return <RemovableChip {...props} />
  return <ToggleChip {...props} />
}

function ToggleChip({
  tone = 'primary',
  size = 'sm',
  icon,
  leading,
  compactBelow,
  active = false,
  count,
  countLabel,
  readOnly = false,
  className,
  children,
  type = 'button',
  'aria-label': ariaLabel,
  ...rest
}: ChipToggleProps) {
  const quiet = useQuietChips()
  const chipOff = useChipOff()
  if (readOnly) {
    const name = ariaLabel ?? compactName(compactBelow, children)
    const {title, id, style} = rest
    const data = Object.fromEntries(Object.entries(rest).filter(([key]) => key.startsWith('data-')))
    return (
      <span
        {...data}
        id={id}
        title={title}
        style={style}
        data-readonly
        data-active={active || undefined}
        className={cn(SIZE_CLASS[size], active ? TINT_CLASS[tone] : CHIP_STILL, className)}
      >
        {name !== undefined && <span className="sr-only">{name}</span>}
        <span aria-hidden={name === undefined ? undefined : true} className="contents">
          <Leading icon={icon} leading={leading} />
          {children != null && <span data-slot="label" title={labelTitle(children)} className={labelClass(compactBelow)}>{children}</span>}
          {typeof count === 'number' && <Count form="flush" tone={active ? 'inherit' : 'muted'} value={count} />}
        </span>
        {name === undefined && countLabel !== undefined && <span className="sr-only">, {countLabel}</span>}
      </span>
    )
  }
  return (
    <button
      type={type}
      aria-pressed={active}
      aria-label={ariaLabel ?? compactName(compactBelow, children)}
      className={cn(
        quiet && size === 'sm' ? CHIP_FORM_QUIET : SIZE_CLASS[size],
        CHIP_ACTION,
        active ? TINT_CLASS[tone] : chipOff,
        // A quiet chip that is off keeps the colour of its meaning on its icon, as "Overdue" and "Today" do; on, it is set
        // in semibold.
        quiet && (active ? 'font-semibold' : QUIET_ICON[tone]),
        className,
      )}
      {...rest}
    >
      <Leading icon={icon} leading={leading} />
      {children != null && <span data-slot="label" title={labelTitle(children)} className={labelClass(compactBelow)}>{children}</span>}
      {typeof count === 'number' && (
        <>
          {/* Among quiet chips the number is bare text, in the colour of the chip. */}
          <Count form={quiet ? 'plain' : 'flush'} tone={active || quiet ? 'inherit' : 'muted'} value={count} aria-hidden={countLabel === undefined ? undefined : true} />
          {countLabel !== undefined && <span className="sr-only">, {countLabel}</span>}
        </>
      )}
    </button>
  )
}

function RemovableChip({
  tone = 'primary',
  size = 'sm',
  icon,
  leading,
  compactBelow,
  onRemove,
  prefix,
  labels,
  title,
  className,
  children,
  ...rest
}: ChipRemovableProps) {
  const l = useLabels('chip', defaultLabels, labels)
  return (
    <span
      title={title ?? compactName(compactBelow, children)}
      className={cn(SIZE_CLASS[size], 'pr-1', TINT_CLASS[tone], className)}
      {...rest}
    >
      <Leading icon={icon} leading={leading} />
      {(prefix != null || children != null) && (
        <span data-slot="label" className={cn('inline-flex min-w-0 items-center gap-1', compactBelow && labelClass(compactBelow))}>
          {prefix != null && <span className="shrink-0 text-muted-foreground">{prefix}</span>}
          {children != null && <span title={labelTitle(children)} className="min-w-0 truncate">{children}</span>}
        </span>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={l.remove}
        className={CHIP_REMOVE}
      >
        <Icon icon={CloseIcon} size="xs" />
      </button>
    </span>
  )
}
