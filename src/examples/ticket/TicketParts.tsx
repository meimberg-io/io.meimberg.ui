'use client'

// How the ticket shows a few of its values (R-30): the status as a dot with
// its label, and another ticket a reference names behind the dot of that
// ticket's status, in the list of the input and as the chosen value.

import {Badge, BadgeDot} from '../../index'
import type {FieldDefinition, FieldReference} from '../../collection'
import {tickets} from '../ticketliste/data'
import {STATUS_OPTIONS, type TicketStatus} from '../ticketliste/fields'
import {ticketRecordFields, type TicketRecord} from './fields'

export function StatusBadge({status}: {status: TicketStatus}) {
  const option = STATUS_OPTIONS.find(candidate => candidate.value === status)
  return (
    <Badge tone={option?.tone} leading={<BadgeDot />}>
      {option?.label}
    </Badge>
  )
}

/** A ticket a reference names: its number and title behind the dot of its status. */
export function TicketReference({reference}: {reference: FieldReference}) {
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

const renderTicket = (reference: FieldReference) => <TicketReference reference={reference} />

/** The references to other tickets. */
const TICKET_REFERENCES = new Set(['followUpOf', 'dependsOn'])

/** The fields of the record page: the record's, the references to other tickets with the dot of their status. */
export const ticketPageFields: FieldDefinition<TicketRecord>[] = ticketRecordFields.map(field =>
  field.type === 'reference' && TICKET_REFERENCES.has(field.id) ? {...field, renderOption: renderTicket, renderValue: renderTicket} : field,
)
