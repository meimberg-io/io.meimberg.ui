// The vocabulary of the visual language: the pressure scale that priority and
// due date share, the tints of a context, and where a due date stands. Data and
// pure functions only, so a server reads a due date as the list shows it.
//
// The class strings stand here as literals, so Tailwind finds them in the
// source of the package.

import {isoDay} from './date-presets'
import {zonedDayOf} from './datetime'

/** Pressure to act, shared by priority and due date: 1 now, 2 soon, 3 planned, 4 some time. */
export type Pressure = 1 | 2 | 3 | 4

export const PRESSURES: readonly Pressure[] = [1, 2, 3, 4]

/** The tint of a context's tile. None is red or amber: those mean pressure. */
export type ContextTint = 'teal' | 'sky' | 'indigo' | 'violet' | 'plum' | 'green' | 'slate' | 'olive' | 'sand'

export const CONTEXT_TINTS: readonly ContextTint[] = ['teal', 'sky', 'indigo', 'violet', 'plum', 'green', 'slate', 'olive', 'sand']

/** A level of the scale as a fill, e.g. of a dot. */
export const PRESSURE_FILL: Record<Pressure, string> = {
  1: 'bg-pressure-1',
  2: 'bg-pressure-2',
  3: 'bg-pressure-3',
  4: 'bg-pressure-4',
}

/** A level of the scale as text, readable on every surface and on its soft band. */
export const PRESSURE_TEXT: Record<Pressure, string> = {
  1: 'text-pressure-1-text',
  2: 'text-pressure-2-text',
  3: 'text-pressure-3-text',
  4: 'text-pressure-4-text',
}

/** A level of the scale as a tinted band, e.g. behind the head of the group of late rows. */
export const PRESSURE_SOFT: Record<Pressure, string> = {
  1: 'bg-pressure-1-soft',
  2: 'bg-pressure-2-soft',
  3: 'bg-pressure-3-soft',
  4: 'bg-pressure-4-soft',
}

export const CONTEXT_TINT_FILL: Record<ContextTint, string> = {
  teal: 'bg-context-teal',
  sky: 'bg-context-sky',
  indigo: 'bg-context-indigo',
  violet: 'bg-context-violet',
  plum: 'bg-context-plum',
  green: 'bg-context-green',
  slate: 'bg-context-slate',
  olive: 'bg-context-olive',
  sand: 'bg-context-sand',
}

/** A tint as the colour a role takes (`state-soft`, `state-tinted`, …): the `tint-*` utility of the vocabulary. */
export const CONTEXT_TINT_ROLE: Record<ContextTint, string> = {
  teal: 'tint-context-teal',
  sky: 'tint-context-sky',
  indigo: 'tint-context-indigo',
  violet: 'tint-context-violet',
  plum: 'tint-context-plum',
  green: 'tint-context-green',
  slate: 'tint-context-slate',
  olive: 'tint-context-olive',
  sand: 'tint-context-sand',
}

/** A tint as the colour of a border, e.g. of the toolbar while it is filtered to one context. */
export const CONTEXT_TINT_BORDER: Record<ContextTint, string> = {
  teal: 'border-context-teal',
  sky: 'border-context-sky',
  indigo: 'border-context-indigo',
  violet: 'border-context-violet',
  plum: 'border-context-plum',
  green: 'border-context-green',
  slate: 'border-context-slate',
  olive: 'border-context-olive',
  sand: 'border-context-sand',
}

/**
 * Where a due date stands from today: `late` before today, `today`, `soon` tomorrow or the day after, `later`
 * beyond.
 */
export type DueStatus = 'late' | 'today' | 'soon' | 'later'

/** The pressure of a due status that is loud: late is pressure 1, today pressure 2; the others read in plain text. */
export const DUE_PRESSURE: Record<DueStatus, Pressure | null> = {late: 1, today: 2, soon: null, later: null}

/** Up to this many days ahead a due date is `soon`. */
const SOON_DAYS = 2

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MS = 86_400_000

export interface DueOptions {
  /** The user's day. Default: the day of the runtime's clock. */
  today?: Date
  /** The zone a `datetime` value is read in; a `date` value has no zone. */
  timeZone?: string
}

function dayNumber(day: string): number | null {
  const match = ISO_DATE.exec(day)
  return match === null ? null : Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / DAY_MS
}

/** The calendar day of a `date` (`YYYY-MM-DD`) or `datetime` value; `null` for anything else. */
export function dueDayOf(value: unknown, timeZone?: string): string | null {
  if (typeof value !== 'string' || value === '') return null
  return ISO_DATE.test(value) ? value : zonedDayOf(value, timeZone)
}

/** Calendar days from today to the due date, negative when it lies in the past; `null` for no date. */
export function dueDaysOf(value: unknown, {today, timeZone}: DueOptions = {}): number | null {
  const day = dueDayOf(value, timeZone)
  const due = day === null ? null : dayNumber(day)
  const now = dayNumber(isoDay(today ?? new Date()))
  return due === null || now === null ? null : due - now
}

/** Where a due date stands from today; `null` for no date. */
export function dueStatusOf(value: unknown, options: DueOptions = {}): DueStatus | null {
  const days = dueDaysOf(value, options)
  if (days === null) return null
  if (days < 0) return 'late'
  if (days === 0) return 'today'
  return days <= SOON_DAYS ? 'soon' : 'later'
}
