// The relative date ranges a date filter and the date-range picker offer:
// ids and range functions, no labels. Pure functions, so a server resolves a
// preset token of a saved filter with the same code the picker uses.

import {
  addWeeks, endOfMonth, endOfQuarter, endOfWeek, endOfYear, format, startOfMonth, startOfQuarter, startOfWeek, startOfYear,
  subDays, subMonths, subWeeks,
} from 'date-fns'
import type {FieldDateRange} from './fields'

/** First day of the week: 0 Sunday … 6 Saturday. */
export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6

export const DATE_RANGE_PRESET_IDS = [
  'today',
  'thisWeek',
  'nextWeek',
  'lastWeek',
  'thisMonth',
  'lastMonth',
  'thisQuarter',
  'thisYear',
  'last30Days',
] as const

export type DateRangePresetId = (typeof DATE_RANGE_PRESET_IDS)[number]

export function isDateRangePresetId(id: string): id is DateRangePresetId {
  return (DATE_RANGE_PRESET_IDS as readonly string[]).includes(id)
}

/**
 * The first day of the week of a date-fns locale; Sunday for a locale that names none, as date-fns reads it. The
 * collection hook resolves week presets and week groups with it, so a server that answers a snapshot passes
 * `weekStartOf(dateLocale)` of the user's locale as `weekStartsOn`.
 */
export function weekStartOf(dateLocale: {options?: {weekStartsOn?: WeekStart}} | null | undefined): WeekStart {
  return dateLocale?.options?.weekStartsOn ?? 0
}

export interface DateRangePresetRange {
  id: DateRangePresetId
  /** The range this preset stands for, relative to `today`; both ends are set. */
  range: (today: Date) => FieldDateRange
}

const ISO_DAY = 'yyyy-MM-dd'

/** The calendar day of `date` in the time zone of the runtime, as `YYYY-MM-DD`. */
export function isoDay(date: Date): string {
  return format(date, ISO_DAY)
}

/** The start of the calendar day `YYYY-MM-DD` in the time zone of the runtime. */
export function startOfIsoDay(day: string): Date {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date)
}

function span(from: Date, to: Date): FieldDateRange {
  return {from: isoDay(from), to: isoDay(to)}
}

/**
 * The default presets in the order of `DATE_RANGE_PRESET_IDS`: today, this
 * week, next week, last week, this month, last month, this quarter, this year and the
 * last 30 days (today and the 29 days before). Default week start: Monday.
 */
export function dateRangePresetRanges(weekStartsOn: WeekStart = 1): DateRangePresetRange[] {
  const week = {weekStartsOn}
  return [
    {id: 'today', range: today => span(today, today)},
    {id: 'thisWeek', range: today => span(startOfWeek(today, week), endOfWeek(today, week))},
    {
      id: 'nextWeek',
      range: today => {
        const next = addWeeks(today, 1)
        return span(startOfWeek(next, week), endOfWeek(next, week))
      },
    },
    {
      id: 'lastWeek',
      range: today => {
        const previous = subWeeks(today, 1)
        return span(startOfWeek(previous, week), endOfWeek(previous, week))
      },
    },
    {id: 'thisMonth', range: today => span(startOfMonth(today), endOfMonth(today))},
    {
      id: 'lastMonth',
      range: today => {
        const previous = subMonths(today, 1)
        return span(startOfMonth(previous), endOfMonth(previous))
      },
    },
    {id: 'thisQuarter', range: today => span(startOfQuarter(today), endOfQuarter(today))},
    {id: 'thisYear', range: today => span(startOfYear(today), endOfYear(today))},
    {id: 'last30Days', range: today => span(subDays(today, 29), today)},
  ]
}

/** The range of the default preset `id` relative to `today`, or `null` when there is no such preset. */
export function resolveDateRangePreset(id: string, today: Date, weekStartsOn: WeekStart = 1): FieldDateRange | null {
  return dateRangePresetRanges(weekStartsOn).find(preset => preset.id === id)?.range(today) ?? null
}
