'use client'

// "Ticket anlegen": the page type ST-04 as a page, in the frame of the invented
// application. The page defines fields, sections and what saving does; the
// form state, the check against the schema, the error overview, the question
// before leaving and the footer come from `FormPage` and `useRecordForm`.

import {useMemo} from 'react'
import {FormPage, InfoBanner, toast, useRecordForm, type FormPageSection, type FormSaveResult} from '../../index'
import {ExampleFrame, StaticLink} from '../frame'
import {EMPTY_TICKET} from './data'
import {newTicketFields, type NewTicket} from './fields'
import {newTicketSchema} from './schema'
import {createTicketServer, MAX_TAG_LENGTH, type TicketServer} from './server'

/** What an empty select shows, as the inputs for persons and references do. */
const CHOOSE = 'Wählen…'

export const SECTIONS: FormPageSection[] = [
  {
    id: 'ticket',
    title: 'Ticket',
    description: 'Was zu tun ist, mit Dateien und Schlagwörtern.',
    layout: 'inline',
    fields: [
      {field: 'title', required: true, placeholder: 'Kurz und eindeutig, etwa „Export: Seitenzahlen fehlen“'},
      {field: 'type', required: true, placeholder: CHOOSE},
      {field: 'description', placeholder: 'Was passiert, was wird erwartet, wie lässt es sich nachstellen?'},
      {field: 'attachments', description: 'Bilder, PDF, Text und ZIP, bis 10 MB je Datei.'},
      {field: 'tags', description: `Eingabe legt ein neues Schlagwort an, bis ${MAX_TAG_LENGTH} Zeichen.`},
    ],
  },
  {
    id: 'basics',
    title: 'Einordnung',
    width: 'half',
    fields: [
      {field: 'customer', required: true, placeholder: CHOOSE},
      {field: 'project', required: true, placeholder: CHOOSE},
      {field: 'dependsOn', description: 'Ein offenes Ticket desselben Projekts, das vorher fertig sein muss.'},
      'assignee',
    ],
  },
  {
    id: 'planning',
    title: 'Planung',
    width: 'half',
    fields: [
      {field: 'priority', required: true},
      {field: 'discipline', placeholder: CHOOSE},
      {field: 'deadline', actions: ['now', 'clear']},
      {field: 'delivery', actions: ['clear']},
      {field: 'planned', hint: 'Stunden:Minuten'},
      'points',
    ],
  },
  {
    id: 'billing',
    title: 'Abrechnung',
    description: 'Kulanz gibt die Abrechnung bis acht Stunden frei.',
    columns: 3,
    fields: [
      {field: 'billing', required: true},
      {field: 'fixedPrice', description: 'Nur bei Festpreis.'},
      {field: 'internal', description: 'Der Kunde sieht das Ticket nicht.'},
    ],
  },
]

const SERVER = createTicketServer()

export interface TicketAnlegenProps {
  /** The values the form starts with. Default: an empty ticket. */
  draft?: NewTicket
  /** Where uploads, tags, the ticket search and the new ticket go. Default: a server with a realistic latency. */
  server?: TicketServer
}

export function TicketAnlegen({draft = EMPTY_TICKET, server = SERVER}: TicketAnlegenProps) {
  const fields = useMemo(() => newTicketFields(server), [server])
  const form = useRecordForm<NewTicket, NewTicket>({
    fields,
    defaultValues: draft,
    schema: newTicketSchema,
    save: {
      mode: 'explicit',
      submit: async (ticket): Promise<FormSaveResult> => {
        const answer = await server.createTicket(ticket)
        if (!answer.ok) return answer
        toast.success(`Ticket ${answer.number} ist angelegt.`)
        return {ok: true}
      },
    },
  })

  return (
    <ExampleFrame currentPath="/tickets" crumbs={[{label: 'Tickets', href: '/tickets'}, {label: 'Ticket anlegen'}]}>
      <FormPage
        form={form}
        title="Ticket anlegen"
        description="Ein neues Ticket für einen Kunden. Pflichtangaben sind markiert."
        banner={
          <InfoBanner tone="info" title="Der Kunde sieht neue Tickets im Portal">
            Ein Ticket, das nur intern ist, bleibt dem Team vorbehalten und wird nicht abgerechnet.
          </InfoBanner>
        }
        sections={SECTIONS}
        submitLabel="Ticket anlegen"
        cancel={{href: '/tickets'}}
        linkComponent={StaticLink}
      />
    </ExampleFrame>
  )
}
