'use client'

// The preview of a ticket beside the list (ST-02): the fields that decide what
// to do with it, read only, and the actions of its row. A ticket saves
// explicitly (R-17); its preview does not edit, so switching between tickets
// never asks about unsaved changes. Editing happens on the record page behind
// "Vollständig öffnen".

import {Badge, BadgeDot, DetailPanel, type FieldEntry} from '../../index'
import {ticketDetailActions, type TicketHandlers} from './actions'
import {STATUS_OPTIONS, ticketFields, type Ticket} from './fields'

const ENTRIES: FieldEntry[] = [
  'customer',
  'project',
  'type',
  'assignee',
  'priority',
  'deadline',
  'delivery',
  'release',
  'tags',
  'billing',
  'planned',
  'booked',
  'open',
  'progress',
]

export function TicketPreview({ticket, handlers}: {ticket: Ticket; handlers: TicketHandlers}) {
  const status = STATUS_OPTIONS.find(option => option.value === ticket.status)
  return (
    <DetailPanel<Ticket, Record<string, unknown>, Record<string, unknown>>
      identifier={ticket.id}
      title={ticket.title}
      status={
        <Badge tone={status?.tone} leading={<BadgeDot />}>
          {status?.label}
        </Badge>
      }
      fields={ticketFields}
      record={ticket}
      entries={ENTRIES}
      actions={ticketDetailActions(ticket, handlers)}
    />
  )
}
