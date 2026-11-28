'use client'

// How a ticket shows two of its values: the progress as a bar with its
// percentage, and the deadline in the destructive tone once an open ticket
// is past it. What a value looks like is the application's (R-30); the format
// of number and date is the library's (R-14).

import {EMPTY_VALUE, Text, formatDateValue, formatPercent, useUiLocale} from '../../index'
import {Progress} from '../../ui/progress'
import {dueBucket} from '../due'
import {OPEN_STATUSES, type Ticket} from './fields'

export interface ProgressCellProps {
  /** Share of the work that is done, 0 to 1. */
  value: number
}

export function ProgressCell({value}: ProgressCellProps) {
  const locale = useUiLocale()
  const text = formatPercent(value, {locale})
  return (
    <span className="flex items-center justify-end gap-2">
      <Progress value={value * 100} aria-label={text} className="h-1.5 w-12 shrink-0" />
      <span className="w-10 text-right tabular-nums">{text}</span>
    </span>
  )
}

export interface DeadlineCellProps {
  ticket: Ticket
}

export function DeadlineCell({ticket}: DeadlineCellProps) {
  const locale = useUiLocale()
  if (ticket.deadline === null) {
    return (
      <Text as="span" variant="body-sm" tone="neutral">
        {EMPTY_VALUE}
      </Text>
    )
  }
  const overdue = OPEN_STATUSES.includes(ticket.status) && dueBucket(ticket.deadline) === 'overdue'
  return (
    <Text as="span" variant="body-sm" tone={overdue ? 'destructive' : undefined} weight={overdue ? 'medium' : undefined} numeric>
      {formatDateValue(ticket.deadline, locale)}
    </Text>
  )
}
