// How a value of a field with a role reads (`FieldRole`), the same in a cell,
// a property, a chip and a menu: a priority as a dot and its label in the
// colour of its pressure, a context as its tile and its label. A value without
// what its role needs, a priority without `pressure` or a context without
// `tint`, reads as a value of a field without a role.

import type {ReactNode} from 'react'
import {cn} from '../lib/cn'
import type {Tone} from '../lib/variants'
import {fieldRoleOf, getFieldReference, type FieldDefinition, type FieldOption} from '../lib/fields'
import {CONTEXT_TINT_FILL, PRESSURE_FILL, PRESSURE_TEXT, type ContextTint, type Pressure} from '../lib/visual-language'
import {BadgeDot} from '../particles/BadgeDot'
import {ContextTile, type ContextTileSize} from '../particles/ContextTile'

/** What a context value needs for its tile. */
export interface ContextMark {
  tint: ContextTint
  label: string
  initials?: string
  imageUrl?: string
}

/** The pressure of a priority value: the chosen option's, on a field with `role: 'priority'`. */
export function priorityPressureOf<Row>(field: FieldDefinition<Row>, option: FieldOption | undefined): Pressure | undefined {
  return fieldRoleOf(field) === 'priority' ? option?.pressure : undefined
}

/** The tile of a context value: an option or a record with `tint`, on a field with `role: 'context'`. */
export function contextMarkOf<Row>(field: FieldDefinition<Row>, value: unknown): ContextMark | undefined {
  if (fieldRoleOf(field) !== 'context') return undefined
  const candidate = field.type === 'reference' ? getFieldReference(value) : (value as FieldOption | undefined)
  if (candidate === null || candidate === undefined || candidate.tint === undefined) return undefined
  return {tint: candidate.tint, label: candidate.label, initials: candidate.initials, imageUrl: candidate.imageUrl}
}

/** The dot of a level of the pressure scale, 8 px. */
export function PressureDot({pressure, className}: {pressure: Pressure; className?: string}) {
  return <span aria-hidden data-slot="pressure-dot" className={cn('inline-block size-2 shrink-0 rounded-full', PRESSURE_FILL[pressure], className)} />
}

/** A priority value: the dot of its pressure and its label in the colour of the pressure. */
export function PriorityValue({label, pressure}: {label: string; pressure: Pressure}) {
  return (
    <span data-slot="priority-value" data-pressure={pressure} className={cn('inline-flex max-w-full items-center gap-1.5', PRESSURE_TEXT[pressure])}>
      <PressureDot pressure={pressure} />
      <span className="truncate">{label}</span>
    </span>
  )
}

/** A context value: its tile and its label. */
export function ContextValue({mark, size = 16}: {mark: ContextMark; size?: ContextTileSize}) {
  return (
    <span data-slot="context-value" className="inline-flex max-w-full items-center gap-1.5">
      <ContextTile tint={mark.tint} label={mark.label} initials={mark.initials} imageUrl={mark.imageUrl} size={size} decorative />
      <span className="truncate">{mark.label}</span>
    </span>
  )
}

/**
 * What leads the label of an option of a field with a role, e.g. in a chip or a menu: the dot of a priority, the
 * tile of a context; `undefined` for an option its role gives no mark.
 */
export function roleLeadingOf<Row>(field: FieldDefinition<Row>, option: FieldOption, size: ContextTileSize = 16): ReactNode | undefined {
  const pressure = priorityPressureOf(field, option)
  if (pressure !== undefined) return <PressureDot pressure={pressure} />
  const context = contextMarkOf(field, option)
  if (context !== undefined) return <ContextTile tint={context.tint} label={context.label} initials={context.initials} imageUrl={context.imageUrl} size={size} decorative />
  return undefined
}

/**
 * What leads the badge of a chosen option outside a role: its icon, else a dot in its tint. The badge of an option with
 * a tint is neutral, so the dot is the only colour: the tint wins over `tone`.
 */
export function optionBadgeOf(option: FieldOption | undefined): {tone: Tone; leading: ReactNode} {
  if (option === undefined) return {tone: 'neutral', leading: undefined}
  if (option.icon !== undefined) return {tone: option.tone ?? 'neutral', leading: <option.icon aria-hidden className="size-3" />}
  if (option.tint !== undefined) return {tone: 'neutral', leading: <BadgeDot className={CONTEXT_TINT_FILL[option.tint]} />}
  return {tone: option.tone ?? 'neutral', leading: undefined}
}
