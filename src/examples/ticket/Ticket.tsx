'use client'

// Ticket — a record page (ST-03) that saves explicitly: a framed header with
// number, title, status, actions and the key figures as a strip, paging through
// "Meine offenen" (R-15), four areas on one page (R-16): the description with
// what classifies it in the card's foot; the ticket data in three columns, the
// planning with a label column and a hairline, the billing with optional fields
// that stand as one row while they are empty; the workflow with the working
// times (R-20) beside two steps with input (R-18); the history as a card with
// the message composer. The save bar shows the errors of a simulated server.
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
  SEPARATOR,
  toast,
  useUiLocale,
  useCollection,
  useRecordForm,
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
  openProject,
  showAllTickets,
  statusStepAction,
  ticketHeaderActions,
  type TicketStepHandlers,
} from './actions'
import {CLOSED_RELEASE, SOURCE_OPTIONS, bookingFields, getBookingId, searchTickets, ticketRecordFields, type TicketRecord, type TicketSource} from './fields'
import {ticketSchema, type TicketOutput, type TicketValues} from './schema'
import {EXAMPLE_NOW, createTicketServer, myOpenTicketIds, type TicketServer} from './server'
import {ticketKpis} from './kpis'
import {TICKET_REFERENCE} from './TicketParts'

export interface TicketProps {
  /** The ticket the page opens with. Default: the first of "Meine offenen". */
  ticketId?: string
  /** Milliseconds every answer of the simulated server takes. Default 500. */
  latency?: number
  /** Back to the list; without it the page says where it would lead. */
  onBack?: () => void
}

const AREAS: RecordArea[] = [
  {id: 'content', title: 'Inhalt'},
  {id: 'data', title: 'Ticketdaten', columns: 3},
  {id: 'workflow', title: 'Workflow', columns: ['fill', 'side']},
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
  const [showAllDependencies, setShowAllDependencies] = useState(false)
  const locale = useUiLocale()
  // The candidates of "Abhängig von" are the open tickets until "Alle zeigen" is pressed.
  const fields = useMemo(
    () => ticketRecordFields.map(field => (field.id === 'dependsOn' && field.type === 'reference' ? {...field, loadOptions: (query: string) => searchTickets(query, {openOnly: !showAllDependencies})} : field)),
    [showAllDependencies],
  )

  /** Keeps the ticket a successful answer carries, so header, figures, working times and history show it. */
  const keep = useCallback(async (answer: Promise<FormSaveResult>): Promise<FormSaveResult> => {
    const result = await answer
    if (result?.ok && result.record !== undefined) setTicket(result.record as TicketRecord)
    return result
  }, [])

  const form = useRecordForm<TicketRecord, TicketValues, TicketOutput>({
    fields,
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
        id: 'description',
        area: 'content',
        title: 'Beschreibung',
        // The long text reads as rendered Markdown and turns into the editor through its pencil. What classifies it
        // stands in the foot of the card.
        fields: [{field: 'text', presentation: 'quiet'}],
        footer: ['files', {field: 'followUpOf', ...TICKET_REFERENCE}, 'tags'],
      },
      {
        id: 'base',
        area: 'data',
        column: 1,
        title: 'Basisdaten',
        fields: [
          {field: 'customer', actions: [createCustomer]},
          {field: 'project', actions: [openProject]},
          'type',
          'discipline',
          'source',
          {field: 'externalId', placeholder: 'AB-12345'},
          'contact',
          'createdAt',
          {field: 'internal', placeholder: 'Nur das Team sieht das Ticket'},
        ],
      },
      {
        id: 'work',
        area: 'data',
        column: 2,
        title: 'Bearbeitung',
        fields: ['assignee', 'priority', 'release', {field: 'dependsOn', actions: [createDependency, showAllTickets(showAllDependencies, () => setShowAllDependencies(shown => !shown))], ...TICKET_REFERENCE}],
        content: (
          <RecordHistory entries={ticket.history} variant="compact" filter="messages" limit={1} title="Letzte Mitteilung" timeZone="Europe/Berlin" now={() => EXAMPLE_NOW} />
        ),
      },
      {
        id: 'planning',
        area: 'data',
        column: 3,
        title: 'Planung',
        description: 'Gebucht und offen aus den Arbeitszeiten, gilt für den gespeicherten Stand.',
        layout: 'inline',
        fields: ['planned', 'booked', 'open', SEPARATOR, {field: 'deadline', actions: ['now', 'tomorrow', 'clear']}],
      },
      {
        id: 'billing',
        area: 'data',
        column: 3,
        title: 'Abrechnung',
        layout: 'inline',
        // The optional fields stand as one row while they are empty.
        fields: ['billing', 'rate', 'billable', 'value', {field: 'quoted', collapsed: true}, {field: 'sprint', collapsed: true}, {field: 'delivery', actions: ['clear'], collapsed: true}],
      },
      {id: 'workflow', area: 'workflow', column: 2, title: 'Statuswechsel', action: statusStepAction(ticket, handlers)},
      {id: 'booking', area: 'workflow', column: 2, title: 'Zeit buchen', action: bookTimeAction(ticket, handlers, server.dayEnd())},
      {
        id: 'bookings',
        area: 'workflow',
        column: 1,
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
  }, [ticket, bookings, handlers, server, id, keep, showAllDependencies])

  return (
    <RecordPage<TicketRecord, TicketValues, TicketOutput>
      form={form}
      identifier={id}
      title={ticket?.title ?? ''}
      titleField="title"
      framedHeader
      kpis={ticket === undefined ? undefined : ticketKpis(ticket, locale)}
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
    />
  )
}
