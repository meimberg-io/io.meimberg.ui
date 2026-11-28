// Where a date stands relative to `TODAY`: the wording of a date in a row and
// the figures of the header lines read it.

import {differenceInCalendarDays, parseISO} from 'date-fns'
import {TODAY} from './today'

export type DueState = 'overdue' | 'today' | 'thisWeek' | 'later' | 'none'

/** Days from `TODAY` to `date`; negative for a day in the past, `null` without a date. */
export function daysUntil(date: string | null): number | null {
  return date === null ? null : differenceInCalendarDays(parseISO(date), TODAY)
}

/** Days from `TODAY` to the Sunday that ends its week (weeks run Monday to Sunday). */
const DAYS_TO_SUNDAY = (7 - TODAY.getDay()) % 7

export function dueState(date: string | null): DueState {
  const days = daysUntil(date)
  if (days === null) return 'none'
  if (days < 0) return 'overdue'
  if (days === 0) return 'today'
  return days <= DAYS_TO_SUNDAY ? 'thisWeek' : 'later'
}
