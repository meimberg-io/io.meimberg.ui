// Where a due date stands relative to `TODAY`. Tickets and tasks derive a
// select field from it, so a list groups and filters by "overdue" or "this
// week" like by any other choice.

import {differenceInCalendarDays, parseISO} from 'date-fns'
import {TODAY} from './today'

export type DueBucket = 'overdue' | 'today' | 'thisWeek' | 'nextWeek' | 'later' | 'none'

export const DUE_BUCKETS: readonly DueBucket[] = ['overdue', 'today', 'thisWeek', 'nextWeek', 'later', 'none']

/** Days from `TODAY` to `date`; negative for a day in the past, `null` without a date. */
export function daysUntil(date: string | null): number | null {
  return date === null ? null : differenceInCalendarDays(parseISO(date), TODAY)
}

/** Days from `TODAY` to the Sunday that ends its week (weeks run Monday to Sunday). */
const DAYS_TO_SUNDAY = (7 - TODAY.getDay()) % 7

export function dueBucket(date: string | null): DueBucket {
  const days = daysUntil(date)
  if (days === null) return 'none'
  if (days < 0) return 'overdue'
  if (days === 0) return 'today'
  if (days <= DAYS_TO_SUNDAY) return 'thisWeek'
  if (days <= DAYS_TO_SUNDAY + 7) return 'nextWeek'
  return 'later'
}
