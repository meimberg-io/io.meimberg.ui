'use client'

// How the ticket shows a few of its values (R-30): the status as a dot with
// its label, the ticket it follows up with that ticket's status, when and by
// whom it was created, and the figures of the ticket as bars. Format and
// standard value are the library's (`FieldValue`, the formats of
// `@meimberg/ui/collection`).

import type {ReactNode} from 'react'
import {Badge, BadgeDot, FieldValue, cn, useUiLocale} from '../../index'
import {formatDateValue, formatTimeValue, type FieldDefinition, type FieldReference} from '../../collection'
import {Progress} from '../../ui/progress'
import {tickets} from '../ticketliste/data'
import {STATUS_OPTIONS, bookedShare, type TicketStatus} from '../ticketliste/fields'
import type {TicketRecord} from './fields'

export function StatusBadge({status}: {status: TicketStatus}) {
  const option = STATUS_OPTIONS.find(candidate => candidate.value === status)
  return (
    <Badge tone={option?.tone} leading={<BadgeDot />}>
      {option?.label}
    </Badge>
  )
}

/** The ticket this one follows up: its number and title behind the dot of its status. */
export function FollowUpValue({value}: {value: unknown}) {
  const reference = value as FieldReference | null
  if (reference === null) return <span className="text-muted-foreground">–</span>
  const status = tickets.find(ticket => ticket.id === reference.id)?.status
  const option = STATUS_OPTIONS.find(candidate => candidate.value === status)
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Badge variant="plain" tone={option?.tone} iconOnly leading={<BadgeDot className="size-2" />}>
        {option?.label}
      </Badge>
      <span className="truncate">{reference.label}</span>
    </span>
  )
}

/** "20.05.2026, 09:14 · Jana Albrecht": the moment the ticket was created and who created it. */
export function CreatedValue({record}: {record: TicketRecord | undefined}) {
  const locale = useUiLocale()
  if (record === undefined) return null
  const day = formatDateValue(record.createdAt.slice(0, 10), locale)
  const time = formatTimeValue(record.createdAt.slice(11, 16), locale)
  return (
    <span>
      {day}, {time} · {record.creator.label}
    </span>
  )
}

interface Bar {
  label: string
  /** 0 to 1; above 1 the bar stays full. */
  share: number | null
  value: ReactNode
  tone?: 'warning' | 'destructive'
}

const BAR_TONE = {warning: '[&>*]:bg-warning', destructive: '[&>*]:bg-destructive'}

/** Progress, booked against planned effort and the checklist as bars under the figures of the ticket. */
export function TicketFigures({record, fields}: {record: TicketRecord; fields: readonly FieldDefinition<TicketRecord>[]}) {
  const field = (id: string) => fields.find(candidate => candidate.id === id)!
  const booked = bookedShare(record)
  const bars: Bar[] = [
    {label: 'Fortschritt', share: record.progress, value: <FieldValue field={field('progress')} row={record} />},
    {
      label: 'Gebucht zu geplant',
      share: booked,
      value: <FieldValue field={field('bookedShare')} row={record} />,
      tone: booked !== null && booked >= 1 ? 'destructive' : booked !== null && booked >= 0.8 ? 'warning' : undefined,
    },
    {
      label: 'Todos erledigt',
      share: record.checklist === 0 ? null : record.checklistDone / record.checklist,
      value: record.checklist === 0 ? 'Keine Checkliste' : `${record.checklistDone} von ${record.checklist}`,
    },
  ]
  return (
    <dl data-slot="ticket-bars" className="flex flex-col gap-3">
      {bars.map(bar => (
        <div key={bar.label} className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2">
            <dt className="body-sm text-muted-foreground">{bar.label}</dt>
            <dd className="body-sm tabular-nums">{bar.value}</dd>
          </div>
          <Progress value={bar.share === null ? 0 : Math.min(bar.share, 1) * 100} aria-label={bar.label} className={cn('h-1.5', bar.tone && BAR_TONE[bar.tone])} />
        </div>
      ))}
    </dl>
  )
}
