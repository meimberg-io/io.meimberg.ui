'use client'

// Ticket — a record page (ST-03) that saves explicitly: header with number,
// title, status and actions, paging through "Meine offenen" (R-15), seven
// sections without tabs (R-16), the property column with the last message, the
// history with the message composer, the save bar with the errors of a simulated server, two
// steps with input (R-18) and the working times as a child collection (R-20).
//
// The head reads priority and deadline as chips of their role and names where
// the ticket came in, with the customer's reference.
//
// The page holds which ticket it shows, in place of the address, and the
// ticket as the simulated server last answered with it. Values, changes,
// errors, saving and leaving are the form's; the working times are the
// collection's.

import {useCallback, useMemo, useState} from 'react'
import {
  CollectionSection,
  CollectionTable,
  InfoBanner,
  RecordHistory,
  RecordPage,
  toast,
  useCollection,
  useRecordForm,
  type FieldEntry,
  type FormSaveResult,
  type MetaItem,
  type RecordArea,
  type RecordPaging,
  type RecordSection,
} from '../../index'
import {recordPaging} from '../../collection'
import {CalendarDays, Globe, Mail, Phone} from '../../particles/icons'
import {CURRENT_USER} from '../directory'
import {ExampleFrame} from '../frame'
import {isOpen} from '../ticketliste/fields'
import {
  bookTimeAction,
  createCustomer,
  createDependency,
  deadlineNextWeek,
  openProject,
  statusStepAction,
  ticketHeaderActions,
  type TicketStepHandlers,
} from './actions'
import {CLOSED_RELEASE, SOURCE_OPTIONS, bookingFields, getBookingId, ticketRecordFields, type TicketRecord, type TicketSource} from './fields'
import {ticketSchema, type TicketOutput, type TicketValues} from './schema'
import {EXAMPLE_NOW, createTicketServer, myOpenTicketIds, type TicketServer} from './server'
import {TICKET_REFERENCE} from './TicketParts'

export interface TicketProps {
  /** The ticket the page opens with. Default: the first of "Meine offenen". */
  ticketId?: string
  /** Milliseconds every answer of the simulated server takes. Default 500. */
  latency?: number
  /** Back to the list; without it the page says where it would lead. */
  onBack?: () => void
}

const PROPERTIES: FieldEntry[] = [
  'status',
  'assignee',
  'billing',
  'rate',
  'sprint',
]

const AREAS: RecordArea[] = [
  {id: 'content', title: 'Inhalt'},
  {id: 'data', title: 'Ticketdaten'},
  {id: 'workflow', title: 'Workflow'},
  {id: 'log', title: 'Verlauf'},
]

/** The glyph of each way a ticket comes in. */
const SOURCE_ICON = {mail: Mail, phone: Phone, portal: Globe, meeting: CalendarDays} satisfies Record<TicketSource, unknown>

/** The head's chips: priority and deadline as their role reads them, and where the ticket came in. */
function ticketMeta(ticket: TicketRecord): MetaItem[] {
  return [
    {kind: 'field', name: 'priority', readOnly: true},
    {kind: 'field', name: 'deadline', readOnly: true},
    {
      kind: 'origin',
      label: SOURCE_OPTIONS.find(option => option.value === ticket.source)?.label ?? ticket.source,
      icon: SOURCE_ICON[ticket.source],
      reference: ticket.externalId === '' ? undefined : ticket.externalId,
    },
  ]
}

/** The page in the frame of the application. */
export function Ticket({ticketId, latency, onBack}: TicketProps) {
  const ids = useMemo(() => myOpenTicketIds(), [])
  const server = useMemo(() => createTicketServer({latency}), [latency])
  const [currentId, setCurrentId] = useState(ticketId ?? ids[0]!)
  const paging = recordPaging(ids, currentId)
  return (
    <ExampleFrame currentPath="/tickets" crumbs={[{label: 'Tickets', href: '/tickets'}, {label: currentId}]}>
      <TicketRecordPage
        // Another ticket is another page: its form starts from that ticket.
        key={currentId}
        id={currentId}
        server={server}
        paging={paging === null ? null : {...paging, onNavigate: setCurrentId}}
        onBack={onBack ?? (() => void toast('Hier geht es zurück zur Ticketliste.'))}
      />
    </ExampleFrame>
  )
}

interface TicketRecordPageProps {
  id: string
  server: TicketServer
  paging: RecordPaging | null
  onBack: () => void
}

function TicketRecordPage({id, server, paging, onBack}: TicketRecordPageProps) {
  const [ticket, setTicket] = useState(() => server.load(id))

  /** Keeps the ticket a successful answer carries, so header, figures, working times and history show it. */
  const keep = useCallback(async (answer: Promise<FormSaveResult>): Promise<FormSaveResult> => {
    const result = await answer
    if (result?.ok && result.record !== undefined) setTicket(result.record as TicketRecord)
    return result
  }, [])

  const form = useRecordForm<TicketRecord, TicketValues, TicketOutput>({
    fields: ticketRecordFields,
    record: ticket,
    recordKey: id,
    schema: ticketSchema,
    save: {mode: 'explicit', submit: values => keep(server.save(id, values))},
    today: EXAMPLE_NOW,
  })
  const bookings = useCollection({
    id: `ticket-bookings-${id}`,
    fields: bookingFields,
    rows: ticket?.bookings ?? [],
    getRowId: getBookingId,
    defaults: {sort: [{field: 'date', direction: 'desc'}, {field: 'from', direction: 'desc'}]},
  })

  const handlers = useMemo<TicketStepHandlers>(
    () => ({
      setStatus: step => keep(server.setStatus(id, step)),
      book: booking => keep(server.book(id, booking)),
      subscribe: on => keep(server.subscribe(id, on)),
    }),
    [id, server, keep],
  )

  const sections = useMemo<RecordSection[]>(() => {
    if (ticket === undefined) return []
    return [
      {
        id: 'ticket',
        area: 'content',
        title: 'Ticket',
        layout: 'inline',
        // The long text reads as rendered Markdown and turns into the editor through its pencil.
        fields: ['title', {field: 'followUpOf', ...TICKET_REFERENCE}, {field: 'text', presentation: 'quiet'}, 'files', 'tags'],
      },
      {
        id: 'base',
        area: 'data',
        title: 'Basisdaten',
        width: 'half',
        fields: [
          {field: 'customer', actions: [createCustomer]},
          {field: 'project', actions: [openProject]},
          'type',
          'discipline',
          'source',
          {field: 'externalId', placeholder: 'AB-12345'},
          'contact',
          'createdAt',
          'internal',
        ],
      },
      {
        id: 'work',
        area: 'data',
        title: 'Bearbeitung',
        width: 'half',
        fields: [
          'priority',
          'release',
          'planned',
          'quoted',
          {field: 'deadline', actions: ['now', 'clear'], menuActions: [deadlineNextWeek]},
          {field: 'delivery', actions: ['clear']},
          {field: 'dependsOn', actions: [createDependency], ...TICKET_REFERENCE},
        ],
      },
      {
        id: 'figures',
        area: 'data',
        title: 'Aufwand',
        description: 'Aus den gebuchten Zeiten, gilt für den gespeicherten Stand.',
        columns: 4,
        fields: [{field: 'progress', span: 'full'}, 'booked', 'open', 'billable', 'value', {field: 'bookedShare', span: 2}, {field: 'todoShare', span: 2}],
      },
      // The steps and the working times stand below the property column, over the width of the page.
      {id: 'workflow', area: 'workflow', title: 'Statuswechsel', width: 'twoThirds', action: statusStepAction(ticket, handlers)},
      {id: 'booking', area: 'workflow', title: 'Zeit buchen', width: 'third', action: bookTimeAction(ticket, handlers, server.dayEnd())},
      {
        id: 'bookings',
        area: 'workflow',
        title: 'Arbeitszeiten',
        content: (
          <CollectionSection framed title="Arbeitszeiten" description="Alle Buchungen auf dieses Ticket." collection={bookings}>
            <CollectionTable aria-label="Arbeitszeiten" />
          </CollectionSection>
        ),
      },
      {
        id: 'history',
        area: 'log',
        title: 'Historie',
        history: {
          entries: ticket.history,
          timeZone: 'Europe/Berlin',
          now: () => EXAMPLE_NOW,
          compose: {richText: true, author: CURRENT_USER, placeholder: 'Notiz an das Team …', submit: text => keep(server.post(id, text))},
        },
      },
    ]
  }, [ticket, bookings, handlers, server, id, keep])

  return (
    <RecordPage<TicketRecord, TicketValues, TicketOutput>
      form={form}
      identifier={id}
      title={ticket?.title ?? ''}
      status={ticket === undefined ? undefined : [{kind: 'field', name: 'status', readOnly: true}]}
      meta={ticket === undefined ? undefined : ticketMeta(ticket)}
      description={ticket === undefined ? undefined : `${ticket.customer.label} · ${ticket.project.label}`}
      actions={ticket === undefined ? undefined : ticketHeaderActions(ticket, handlers)}
      back={{label: 'Tickets', onClick: onBack}}
      paging={paging}
      banner={
        ticket !== undefined && ticket.release === CLOSED_RELEASE && isOpen(ticket) ? (
          <InfoBanner tone="warning" title={`Das Release ${CLOSED_RELEASE} ist abgeschlossen`}>
            Das Ticket ist noch offen. Wähle ein späteres Release, damit es sich speichern lässt.
          </InfoBanner>
        ) : undefined
      }
      notFound={ticket === undefined}
      sections={sections}
      areas={AREAS}
      properties={{
        fields: PROPERTIES,
        content:
          ticket === undefined ? undefined : (
            <RecordHistory entries={ticket.history} variant="compact" filter="messages" limit={1} title="Letzte Mitteilung" timeZone="Europe/Berlin" now={() => EXAMPLE_NOW} />
          ),
      }}
    />
  )
}
