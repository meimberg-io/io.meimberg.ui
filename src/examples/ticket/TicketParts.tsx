'use client'

// How the ticket shows a few of its values (R-30): the status as a dot with
// its label, and another ticket a reference names behind the dot of that
// ticket's status, in the list of the input and as the chosen value. The page
// sets the renderers at the places of the references, so the definitions stay
// data that the server imports.

import {Badge, BadgeDot} from '../../index'
import type {FieldReference} from '../../collection'
import {tickets} from '../ticketliste/data'
import {STATUS_OPTIONS, type TicketStatus} from '../ticketliste/fields'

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

/** The renderers of a place that references another ticket, in the list of the input and as the chosen value. */
export const TICKET_REFERENCE = {
  renderOption: (reference: FieldReference) => <TicketReference reference={reference} />,
  renderValue: (reference: FieldReference) => <TicketReference reference={reference} />,
}
