'use client'

// DueLabel — a due date as a clock and how far it is from today, its colour
// and weight on the pressure scale: late in red ("2 days ago", "yesterday"),
// today in amber, tomorrow and the day after in plain text, later muted with
// the date ("Fri, Dec 11"). No date shows nothing, not a dash. The full date
// stands in the tooltip and the `datetime` of the element.

import {Clock} from '../particles/icons'
import {useLabels, useUiLocale, useUiTimeZone} from '../i18n/context'
import {fillLabel} from '../internal/collection/labels'
import {cn} from '../lib/cn'
import {DUE_PRESSURE, PRESSURE_TEXT, dueDayOf, dueDaysOf, dueStatusOf, type DueStatus} from '../lib/visual-language'

export interface DueLabelLabels {
  /** Due before yesterday; `{count}` days ago, e.g. "2 days ago". */
  overdueDays: string
  /** Due yesterday. */
  overdueYesterday: string
  today: string
  tomorrow: string
  /** Due in `{count}` days, e.g. "in 2 days". */
  inDays: string
}

const defaultLabels: DueLabelLabels = {
  overdueDays: '{count} days ago',
  overdueYesterday: 'yesterday',
  today: 'today',
  tomorrow: 'tomorrow',
  inDays: 'in {count} days',
}

/** `relative`: the distance to today up to the day after tomorrow, then the date. `date`: always the date. */
export type DueLabelDisplay = 'relative' | 'date'

export interface DueLabelProps {
  /** A `date` (`YYYY-MM-DD`) or `datetime` value; an empty or invalid one shows nothing. */
  date: string | null | undefined
  /** The user's day. Default: the day of the runtime's clock. */
  today?: Date
  /** The zone a `datetime` value is read in. Default: the zone of `UiI18nProvider`, else the runtime's. */
  timeZone?: string
  /** Default `relative`. */
  display?: DueLabelDisplay
  labels?: Partial<DueLabelLabels>
  className?: string
}

const STATUS_CLASS: Record<DueStatus, string> = {
  late: cn(PRESSURE_TEXT[DUE_PRESSURE.late!], 'font-semibold'),
  today: cn(PRESSURE_TEXT[DUE_PRESSURE.today!], 'font-semibold'),
  soon: 'text-foreground',
  later: 'text-muted-foreground',
}

const formatters = new Map<string, Intl.DateTimeFormat>()

function dayFormatter(locale: string, withYear: boolean, long: boolean): Intl.DateTimeFormat {
  const key = `${locale}|${withYear}|${long}`
  let formatter = formatters.get(key)
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat(locale, {
      weekday: long ? 'long' : 'short',
      day: 'numeric',
      month: long ? 'long' : 'short',
      year: withYear ? 'numeric' : undefined,
      timeZone: 'UTC',
    })
    formatters.set(key, formatter)
  }
  return formatter
}

function utcDate(day: string): Date {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(Date.UTC(year!, month! - 1, date!))
}

function relativeText(days: number, labels: DueLabelLabels): string | null {
  if (days < -1) return fillLabel(labels.overdueDays, {count: -days})
  if (days === -1) return labels.overdueYesterday
  if (days === 0) return labels.today
  if (days === 1) return labels.tomorrow
  if (days === 2) return fillLabel(labels.inDays, {count: days})
  return null
}

/**
 * How far a due day is from today in words ("today", "yesterday", "2 days ago"), only while it is due: today or
 * late. `null` for a later day, an empty or an invalid value.
 */
export function useDueText(date: string | null | undefined, {today, timeZone, labels}: {today?: Date; timeZone?: string; labels?: Partial<DueLabelLabels>} = {}): string | null {
  const l = useLabels('dueLabel', defaultLabels, labels)
  const uiTimeZone = useUiTimeZone()
  const zone = timeZone ?? uiTimeZone
  const status = dueStatusOf(date, {today, timeZone: zone})
  const days = dueDaysOf(date, {today, timeZone: zone})
  if (days === null || (status !== 'late' && status !== 'today')) return null
  return relativeText(days, l)
}

export function DueLabel({date, today, timeZone, display = 'relative', labels, className}: DueLabelProps) {
  const l = useLabels('dueLabel', defaultLabels, labels)
  const locale = useUiLocale()
  const uiTimeZone = useUiTimeZone()
  const zone = timeZone ?? uiTimeZone
  const day = dueDayOf(date, zone)
  const status = dueStatusOf(date, {today, timeZone: zone})
  const days = dueDaysOf(date, {today, timeZone: zone})
  if (day === null || status === null || days === null) return null

  const value = utcDate(day)
  const sameYear = value.getUTCFullYear() === (today ?? new Date()).getFullYear()
  const text = (display === 'relative' ? relativeText(days, l) : null) ?? dayFormatter(locale, !sameYear, false).format(value)
  return (
    <time
      dateTime={day}
      title={dayFormatter(locale, true, true).format(value)}
      data-slot="due-label"
      data-status={status}
      className={cn('inline-flex items-center gap-1 caption whitespace-nowrap tabular-nums', STATUS_CLASS[status], className)}
    >
      <Clock aria-hidden className="size-3 shrink-0" />
      {text}
    </time>
  )
}
