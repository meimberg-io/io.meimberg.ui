// The fields of one ticket as its record page edits it: the fields of the
// ticket list, those the page may change marked editable, and the fields only
// the record carries (text, files, follow-up, the customer's reference). Data
// only, so the simulated server validates with the same definitions.

import {defineFields, type FieldDefinition, type FieldFile, type FieldOption, type FieldReference, type FieldUploadOptions, type RecordHistoryEntry} from '../../collection'
import {CUSTOMERS, PEOPLE, customerReference} from '../directory'
import {tickets} from '../ticketliste/data'
import {isOpen, ticketFields, type Ticket} from '../ticketliste/fields'

export type TicketSource = 'mail' | 'phone' | 'portal' | 'meeting'

/** One booking of working time on a ticket. */
export interface TimeBooking {
  id: string
  /** ISO date. */
  date: string
  /** `HH:mm`. */
  from: string
  /** `HH:mm`. */
  to: string
  /** Minutes between `from` and `to`. */
  minutes: number
  person: FieldReference
  activity: string
}

/** The priority of a ticket on the page: a number from 1, the most pressing, to 5, the quietest. */
export type TicketRecordPriority = '1' | '2' | '3' | '4' | '5'

/** A ticket with everything its record page shows besides the columns of the list. */
export interface TicketRecord extends Omit<Ticket, 'priority'> {
  priority: TicketRecordPriority
  /** Markdown. */
  text: string
  files: FieldFile[]
  /** The ticket this one follows up, or `null`. */
  followUpOf: FieldReference | null
  source: TicketSource
  /** The customer's own number for the request, e.g. `NL-20417`; `''` without one. */
  externalId: string
  /** The person at the customer who asked for it. */
  contact: string
  /** ISO date-time with offset. */
  createdAt: string
  /** Minutes offered to the customer; `null` without an offer. */
  quoted: number | null
  sprint: string | null
  bookings: TimeBooking[]
  history: RecordHistoryEntry[]
  /** Who gets the messages of the ticket. */
  subscribers: FieldReference[]
}

export const SOURCE_OPTIONS: FieldOption[] = [
  {value: 'mail', label: 'E-Mail'},
  {value: 'phone', label: 'Telefon'},
  {value: 'portal', label: 'Kundenportal'},
  {value: 'meeting', label: 'Termin'},
]

export const SPRINT_OPTIONS: FieldOption[] = [
  {value: 's-20', label: 'Sprint 20'},
  {value: 's-21', label: 'Sprint 21'},
  {value: 's-22', label: 'Sprint 22'},
]

/** The release that is closed: it takes no more tickets. */
export const CLOSED_RELEASE = '2026.5'

const CUSTOMER_REFERENCES = CUSTOMERS.map(customerReference)

/** The projects of the customer the form holds, narrowed by `query`. */
export function loadCustomerProjects(query: string, context: Record<string, unknown>): Promise<FieldReference[]> {
  const chosen = context.customer as FieldReference | null | undefined
  const needle = query.trim().toLowerCase()
  const customer = CUSTOMERS.find(candidate => candidate.id === chosen?.id)
  return Promise.resolve((customer?.projects ?? []).filter(project => project.label.toLowerCase().includes(needle)))
}

/** A project holds while it belongs to the customer the form holds. */
function isProjectOfCustomer(value: unknown, context: Record<string, unknown>): boolean {
  const chosen = context.customer as FieldReference | null | undefined
  const customer = CUSTOMERS.find(candidate => candidate.id === chosen?.id)
  return customer?.projects.some(project => project.id === (value as FieldReference).id) ?? false
}

/** Tickets whose number or title contains `query`, as references; with `openOnly` only those that still need work. */
export function searchTickets(query: string, {openOnly = false}: {openOnly?: boolean} = {}): Promise<FieldReference[]> {
  const needle = query.trim().toLowerCase()
  return Promise.resolve(
    tickets
      .filter(ticket => !openOnly || isOpen(ticket))
      .filter(ticket => ticket.id.toLowerCase().includes(needle) || ticket.title.toLowerCase().includes(needle))
      .slice(0, 20)
      .map(ticket => ({id: ticket.id, label: `${ticket.id} ${ticket.title}`})),
  )
}

/** A new tag from its label; the tag's value is the label in lower case with dashes. */
export function createTag(label: string): FieldOption | null {
  const trimmed = label.trim()
  if (trimmed === '') return null
  return {value: trimmed.toLowerCase().replace(/\s+/g, '-'), label: trimmed}
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('The upload was cancelled.', 'AbortError'))
    })
  })

let uploaded = 0

/** Stores files as an upload to the ticket would, in four steps; a file named like an executable is refused. */
export async function uploadTicketFiles(files: File[], {onProgress, signal}: FieldUploadOptions): Promise<FieldFile[]> {
  for (const step of [0.25, 0.5, 0.75, 1]) {
    await wait(150, signal)
    onProgress(step)
  }
  for (const file of files) {
    if (/\.(exe|bat|sh)$/i.test(file.name)) throw new Error('Ausführbare Dateien nimmt das Ticket nicht an')
  }
  return files.map(file => ({id: `upload-${++uploaded}`, name: file.name, size: file.size, type: file.type}))
}

/** The fields of the list the record page may change. */
const EDITABLE = new Set(['title', 'type', 'priority', 'discipline', 'deadline', 'delivery', 'release', 'billing', 'internal', 'planned', 'rate'])

/** The five priorities of the page, each on its level of the pressure scale: it colours the priority wherever the page shows it. */
export const PRIORITY_SCALE: FieldOption[] = ([1, 2, 3, 4, 5] as const).map(level => ({value: String(level), label: String(level), pressure: level}))

function recordField(field: FieldDefinition<TicketRecord>): FieldDefinition<TicketRecord> {
  if (field.type === 'reference' || field.type === 'person') {
    switch (field.id) {
      case 'customer':
        return {...field, editable: true, options: CUSTOMER_REFERENCES}
      case 'project':
        return {...field, editable: true, dependsOn: 'customer', loadOptions: loadCustomerProjects, isValidFor: isProjectOfCustomer}
      case 'assignee':
        return {...field, options: PEOPLE}
      case 'dependsOn':
        return {...field, editable: true, loadOptions: query => searchTickets(query, {openOnly: true})}
    }
  }
  if (field.type === 'multiSelect' && field.id === 'tags') return {...field, editable: true, create: createTag}
  if (field.type === 'select' && field.id === 'priority') {
    return {...field, editable: true, role: 'priority', input: 'scale', options: PRIORITY_SCALE}
  }
  if (field.type === 'date' && field.id === 'deadline') return {...field, editable: true, role: 'due'}
  if (field.type === 'percent' && field.id === 'bookedShare') return {...field, display: 'bar'}
  return EDITABLE.has(field.id) ? {...field, editable: true} : field
}

export const ticketRecordFields = defineFields<TicketRecord>([
  // The list's fields read the priority as a word; the page reads it as a number, which `recordField` sets.
  ...(ticketFields as unknown as FieldDefinition<TicketRecord>[]).map(recordField),
  {id: 'text', label: 'Text', type: 'richText', editable: true},
  {id: 'files', label: 'Dateien', type: 'files', editable: true, upload: uploadTicketFiles, maxSize: 10 * 1024 * 1024},
  {id: 'followUpOf', label: 'Folgeticket von', type: 'reference', editable: true, loadOptions: searchTickets},
  {id: 'source', label: 'Eingang', type: 'select', options: SOURCE_OPTIONS, editable: true},
  {id: 'externalId', label: 'Kundenreferenz', type: 'text', editable: true},
  {id: 'contact', label: 'Ansprechpartner', type: 'text', editable: true},
  {id: 'createdAt', label: 'Erzeugt', type: 'datetime', timeZone: 'Europe/Berlin', suffix: (_, ticket) => (ticket === undefined ? null : `· ${ticket.creator.label}`)},
  {id: 'quoted', label: 'Aufwand angeboten', shortLabel: 'Angebot', type: 'duration', editable: true},
  {id: 'sprint', label: 'Sprint', type: 'select', options: SPRINT_OPTIONS, editable: true},
  {
    id: 'billable',
    label: 'Abrechenbar',
    description: 'Gebuchter Aufwand, der dem Kunden berechnet wird.',
    type: 'duration',
    value: ticket => (ticket.billing === 'effort' || ticket.billing === 'fixed' ? ticket.booked : 0),
  },
  {
    id: 'todoShare',
    label: 'Todos erledigt',
    description: 'Erledigte Einträge der Checkliste.',
    type: 'percent',
    display: 'bar',
    value: ticket => (ticket.checklist === 0 ? null : ticket.checklistDone / ticket.checklist),
    suffix: (_, ticket) => (ticket === undefined ? null : ticket.checklist === 0 ? 'Keine Checkliste' : `${ticket.checklistDone} von ${ticket.checklist}`),
  },
])

/** The columns of the working times of a ticket. */
export const bookingFields = defineFields<TimeBooking>([
  {id: 'date', label: 'Datum', type: 'date', width: 112},
  {id: 'from', label: 'Von', type: 'time', width: 72},
  {id: 'to', label: 'Bis', type: 'time', width: 72},
  {id: 'person', label: 'Person', type: 'person', width: 160},
  {id: 'activity', label: 'Tätigkeit', type: 'text', wrap: true, width: 200},
  {id: 'minutes', label: 'Dauer', type: 'duration', aggregate: 'sum', width: 88},
])

export const getBookingId = (booking: TimeBooking): string => booking.id
