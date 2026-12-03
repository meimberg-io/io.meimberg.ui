// The key figures of a ticket as data for the header strip: progress, booked against planned, effort left and the
// checklist. Each takes its label, format and tone from the field definitions of the ticket, so it reads as the
// list reads it. They are those of the stored ticket and change when it is saved.

import {formatFieldText, getFieldTone, getFieldValue, type FieldDefinition, type RecordKpi} from '../../index'
import {ticketFields} from '../ticketliste/fields'
import type {TicketRecord} from './fields'

const figure = (id: string): FieldDefinition<TicketRecord> => ticketFields.find(field => field.id === id) as FieldDefinition<TicketRecord>

export function ticketKpis(ticket: TicketRecord, locale: string): RecordKpi[] {
  const text = (id: string) => formatFieldText(figure(id), getFieldValue(figure(id), ticket), {locale})
  const share = figure('bookedShare')
  const bookedShare = getFieldValue(share, ticket)
  const kpis: RecordKpi[] = [
    {label: figure('progress').label, value: text('progress'), progress: ticket.progress},
    {
      label: 'Gebucht',
      value: text('booked'),
      of: text('planned'),
      progress: typeof bookedShare === 'number' ? bookedShare : undefined,
      tone: getFieldTone(share, bookedShare, ticket),
    },
    {label: 'Aufwand offen', value: text('open')},
  ]
  if (ticket.checklist > 0) kpis.push({label: 'Todos erledigt', value: ticket.checklistDone, of: ticket.checklist, progress: ticket.checklistDone / ticket.checklist})
  return kpis
}
