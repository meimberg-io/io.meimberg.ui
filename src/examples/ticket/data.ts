// What the record page shows of each invented ticket besides its columns in
// the list: text, files, the customer's reference, working times and history.
// A seeded generator per ticket builds it, so every run shows the same; dates
// are relative to `TODAY`.

import {differenceInCalendarDays, parseISO} from 'date-fns'
import type {FieldFile, FieldReference, RecordHistoryEntry} from '../../collection'
import {CURRENT_USER, PEOPLE} from '../directory'
import {createRandom, type Random} from '../random'
import {TODAY, dayFromToday} from '../today'
import {tickets} from '../ticketliste/data'
import type {Ticket, TicketDiscipline, TicketPriority, TicketType} from '../ticketliste/fields'
import {SPRINT_OPTIONS, type TicketRecord, type TicketRecordPriority, type TicketSource, type TimeBooking} from './fields'

const CONTACTS = ['Lena Hartmann', 'Jonas Weber', 'Petra Stein', 'Arne Lindqvist', 'Mareike Vogt', 'Yusuf Demir', 'Clara Neumann', 'Bastian Roth']

const SOURCES: TicketSource[] = ['mail', 'mail', 'portal', 'portal', 'phone', 'meeting']

const SOURCE_EVENTS: Record<TicketSource, string> = {
  mail: 'Aus einer E-Mail angelegt',
  phone: 'Nach einem Telefonat angelegt',
  portal: 'Im Kundenportal angelegt',
  meeting: 'Nach einem Termin angelegt',
}

const TEXTS: Record<TicketType, (concern: string, contact: string) => string> = {
  bug: (concern, contact) =>
    `${contact} meldet: **${concern}**.\n\nSo lässt es sich nachstellen:\n\n1. Als Sachbearbeitung anmelden\n2. Die Ansicht öffnen und speichern\n3. Der Fehler tritt beim zweiten Versuch auf\n\nErwartet wird, dass der Vorgang ohne Hinweis abschließt.`,
  feature: (concern, contact) =>
    `${contact} wünscht sich: **${concern}**.\n\n- Gilt für alle Mandanten\n- Bestehende Daten bleiben unverändert\n- Die Fachabteilung nimmt den Stand im Testsystem ab`,
  task: concern => `**${concern}**\n\nDer Stand wird im Wiki festgehalten und mit dem Team besprochen.`,
  support: (concern, contact) => `${contact} bittet: **${concern}**.\n\nRückmeldung bitte per E-Mail an die Fachabteilung.`,
  maintenance: concern => `Wiederkehrende Wartung: **${concern}**.\n\n- Vorher eine Sicherung anlegen\n- Danach das Protokoll prüfen`,
}

const MESSAGES = [
  'Ich habe mir das angesehen und beginne heute damit.',
  'Die Ursache ist gefunden, die Korrektur geht morgen ins Testsystem.',
  'Kurze Rückfrage an die Fachabteilung ist raus, ich warte auf **Antwort**.',
  'Der Stand liegt im Testsystem und kann geprüft werden.',
  'Schätzung angepasst, es ist mehr zu tun als gedacht.',
]

const ACTIVITIES: Record<TicketDiscipline, string[]> = {
  development: ['Umsetzung', 'Fehleranalyse', 'Code-Review', 'Tests ergänzt'],
  concept: ['Abstimmung mit der Fachabteilung', 'Konzept überarbeitet', 'Anforderungen geklärt'],
  design: ['Entwürfe erstellt', 'Abstimmung der Entwürfe', 'Bildschirme angepasst'],
  operations: ['Einspielen im Testsystem', 'Protokolle ausgewertet', 'Einrichtung beim Kunden'],
}

const FILES: Omit<FieldFile, 'id'>[] = [
  {name: 'Screenshot Fehlermeldung.png', size: 284_000, type: 'image/png'},
  {name: 'Protokoll Abstimmung.pdf', size: 96_000, type: 'application/pdf'},
  {name: 'Beispieldaten.xlsx', size: 41_000, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'},
  {name: 'Entwurf Ansicht.pdf', size: 1_240_000, type: 'application/pdf'},
]

const CHUNKS = [30, 45, 60, 90, 120, 180]

const pad = (value: number) => String(value).padStart(2, '0')
const clock = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
/** An ISO date-time in the summer time of Berlin, the zone the example's dates are in. */
const at = (date: string, minutes: number) => `${date}T${clock(minutes)}:00+02:00`

/** The letters a customer's references start with: the initials of its first two words. */
function referencePrefix(customer: FieldReference): string {
  return customer.label
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0]!.toUpperCase())
    .join('')
}

/**
 * The tickets the signed-in user works on today, in list order. Each has one booking of today, one after the other
 * from 08:00 on, so the day of the user holds no overlap.
 */
const WORKED_ON_TODAY = tickets.filter(ticket => ticket.assignee?.id === CURRENT_USER.id && ticket.status === 'active' && ticket.booked > 0).map(ticket => ticket.id)

/** The booked minutes of a ticket in bookings of at most three hours, the latest first, ending yesterday or today. */
function makeBookings(ticket: Ticket, random: Random, daysOpen: number): TimeBooking[] {
  const person = ticket.assignee ?? ticket.creator
  const slotToday = WORKED_ON_TODAY.indexOf(ticket.id)
  const bookings: TimeBooking[] = []
  let remaining = ticket.booked
  let index = 0
  while (remaining > 0) {
    const today = index === 0 && slotToday >= 0
    const minutes = Math.min(remaining, today ? random.pick([30, 45, 60, 90]) : random.pick(CHUNKS))
    const from = today ? 8 * 60 + slotToday * 120 : 8 * 60 + (index % 4) * 120
    bookings.push({
      id: `${ticket.id}-b${index + 1}`,
      date: dayFromToday(today ? 0 : -(1 + Math.min(index * 2, Math.max(daysOpen - 1, 0)))),
      from: clock(from),
      to: clock(from + minutes),
      minutes,
      person,
      activity: random.pick(ACTIVITIES[ticket.discipline]),
    })
    remaining -= minutes
    index++
  }
  return bookings
}

function makeHistory(ticket: Ticket, source: TicketSource, createdAt: string, random: Random, daysOpen: number): RecordHistoryEntry[] {
  const day = (offset: number) => dayFromToday(-Math.max(daysOpen - offset, 0))
  const entries: RecordHistoryEntry[] = [
    {id: `${ticket.id}-h1`, kind: 'event', at: createdAt, author: ticket.creator, text: SOURCE_EVENTS[source]},
    {
      id: `${ticket.id}-h2`,
      kind: 'message',
      at: at(day(0), 10 * 60 + random.int(0, 50)),
      author: ticket.creator,
      text: ticket.deadline === null ? 'Bitte einplanen, ein Termin steht noch nicht fest.' : 'Bitte bis zur Deadline umsetzen, der Kunde wartet darauf.',
    },
  ]
  if (ticket.assignee !== null) {
    entries.push({
      id: `${ticket.id}-h3`,
      kind: 'change',
      at: at(day(1), 9 * 60 + random.int(0, 50)),
      author: ticket.creator,
      changes: [{field: 'assignee', from: null, to: ticket.assignee}],
    })
  }
  if (ticket.status !== 'new') {
    entries.push({
      id: `${ticket.id}-h4`,
      kind: 'change',
      at: at(day(2), 11 * 60 + random.int(0, 50)),
      author: ticket.assignee ?? ticket.creator,
      changes: [{field: 'status', from: 'new', to: ticket.status}],
    })
  }
  if (ticket.assignee !== null && ['active', 'feedback', 'review'].includes(ticket.status)) {
    entries.push({id: `${ticket.id}-h5`, kind: 'message', at: at(dayFromToday(0), 8 * 60 + random.int(0, 45)), author: ticket.assignee, text: random.pick(MESSAGES)})
  }
  return entries
}

/** Creator and assignee, and now and then somebody else of the team. */
function makeSubscribers(ticket: Ticket, random: Random): FieldReference[] {
  const people = [ticket.creator, ...(ticket.assignee === null ? [] : [ticket.assignee]), ...PEOPLE.filter(() => random.chance(0.15))]
  return people.filter((person, index) => people.findIndex(other => other.id === person.id) === index)
}

/** The priority of the list on the five-step scale of the page: normal and low both stand at the quiet end. */
const PRIORITY_ON_SCALE: Record<TicketPriority, TicketRecordPriority> = {urgent: '1', high: '2', normal: '5', low: '5'}

function makeRecord(ticket: Ticket, index: number): TicketRecord {
  const random = createRandom(20260601 + index)
  const daysOpen = differenceInCalendarDays(TODAY, parseISO(ticket.created))
  const source = random.pick(SOURCES)
  const contact = random.pick(CONTACTS)
  const createdAt = at(ticket.created, 8 * 60 + random.int(0, 90))
  const concern = ticket.title.split(': ').slice(1).join(': ') || ticket.title
  const earlier = index > 0 && random.chance(0.12) ? tickets[random.int(0, index - 1)] : undefined
  const files = FILES.filter(() => random.chance(0.25)).map((file, position) => ({...file, id: `${ticket.id}-f${position + 1}`}))
  const quoted =
    ticket.billing === 'fixed' ? ticket.planned + random.pick([0, 60, 120]) : ticket.billing === 'effort' && random.chance(0.5) ? ticket.planned : null
  const open = ticket.status !== 'done' && ticket.status !== 'closed'

  return {
    ...ticket,
    priority: PRIORITY_ON_SCALE[ticket.priority],
    text: TEXTS[ticket.type](concern, contact),
    files,
    followUpOf: earlier === undefined ? null : {id: earlier.id, label: `${earlier.id} ${earlier.title}`},
    source,
    externalId: random.chance(0.6) ? `${referencePrefix(ticket.customer)}-${random.int(10000, 99999)}` : '',
    contact,
    createdAt,
    quoted,
    sprint: open && random.chance(0.6) ? random.pick(SPRINT_OPTIONS).value : null,
    bookings: makeBookings(ticket, random, daysOpen),
    history: makeHistory(ticket, source, createdAt, random, daysOpen),
    subscribers: makeSubscribers(ticket, random),
  }
}

/** Every ticket of the list as its record page shows it, in the order of the list. */
export const ticketRecords: TicketRecord[] = tickets.map(makeRecord)
