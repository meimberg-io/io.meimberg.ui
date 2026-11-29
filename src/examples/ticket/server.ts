// A simulated server for the ticket record page: it holds the tickets of one
// page in memory, validates every write with the schema the form uses and
// rejects what only the stored data can tell, answering as a server action
// does, with a `FormSaveResult`.
//
// Data only, no React: a server action of a real app would hold the same code.

import {
  formErrorsFromIssues,
  formatDuration,
  orderRows,
  resolveViewState,
  validateSchema,
  type FormSaveResult,
  type RecordFieldChange,
  type RecordHistoryEntry,
} from '../../collection'
import {CURRENT_USER} from '../directory'
import {TODAY, TODAY_ISO} from '../today'
import {tickets} from '../ticketliste/data'
import {isOpen, openTodos, ticketFields, type TicketStatus} from '../ticketliste/fields'
import {ticketDefaults, ticketViews} from '../ticketliste/views'
import {ticketRecords} from './data'
import {CLOSED_RELEASE, type TicketRecord, type TimeBooking} from './fields'
import {bookingSchema, statusStepSchema, ticketSchema, type BookingOutput, type StatusStepOutput, type TicketOutput} from './schema'

/** The moment the example counts as now: Wednesday, 20 May 2026, 17:00 in Berlin. */
export const EXAMPLE_NOW = new Date('2026-05-20T17:00:00+02:00')

/**
 * The ids of "Meine offenen", the list's default view, in the order the list shows them, group after group: what
 * the server reads from the address of the list the ticket was opened from.
 */
export function myOpenTicketIds(): string[] {
  const view = ticketViews.find(candidate => candidate.id === 'mine')!
  const state = resolveViewState(view, ticketDefaults, {fields: ticketFields})
  return orderRows(tickets, ticketFields, state, {locale: 'de-DE', today: TODAY, me: CURRENT_USER.id}).map(ticket => ticket.id)
}

/** The fields a save records as a change in the history; text and files change too often to list. */
const TRACKED: (keyof TicketOutput)[] = [
  'title',
  'customer',
  'project',
  'type',
  'discipline',
  'priority',
  'release',
  'planned',
  'quoted',
  'deadline',
  'delivery',
  'dependsOn',
  'billing',
  'rate',
  'sprint',
  'internal',
]

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
const isClosing = (status: TicketStatus) => status === 'done' || status === 'closed'

export interface TicketServer {
  load: (id: string) => TicketRecord | undefined
  /** Saves the ticket as a whole. */
  save: (id: string, values: TicketOutput) => Promise<FormSaveResult>
  /** Moves the ticket to its next status, hands it on and posts the message of the step. */
  setStatus: (id: string, step: StatusStepOutput) => Promise<FormSaveResult>
  /** Books working time of the signed-in user for today. */
  book: (id: string, booking: BookingOutput) => Promise<FormSaveResult>
  /** Posts a message to the history. */
  post: (id: string, text: string) => Promise<FormSaveResult>
  /** Subscribes the signed-in user to the messages of the ticket, or ends the subscription. */
  subscribe: (id: string, on: boolean) => Promise<FormSaveResult>
  /** Where the signed-in user's last booking of today ends, on any ticket; `null` before the first. */
  dayEnd: () => string | null
}

export interface TicketServerOptions {
  /** Milliseconds every answer takes. Default 500. */
  latency?: number
}

export function createTicketServer({latency = 500}: TicketServerOptions = {}): TicketServer {
  const records = new Map(ticketRecords.map(record => [record.id, record]))
  let entryCount = 0
  // Every write happens one minute after the one before, from 17:00 on, so the history keeps its order.
  let clock = 17 * 60

  const answer = () => (latency > 0 ? new Promise<void>(resolve => setTimeout(resolve, latency)) : Promise.resolve())
  const stamp = () => {
    const minutes = clock++
    return `${TODAY_ISO}T${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}:00+02:00`
  }
  const entry = (fields: Omit<RecordHistoryEntry, 'id' | 'at' | 'author'>): RecordHistoryEntry => ({
    id: `server-${++entryCount}`,
    at: stamp(),
    author: CURRENT_USER,
    ...fields,
  })
  const store = (record: TicketRecord): FormSaveResult => {
    records.set(record.id, record)
    return {ok: true, record}
  }
  const missing: FormSaveResult = {ok: false, message: 'Das Ticket gibt es nicht mehr'}

  return {
    load: id => records.get(id),

    dayEnd: () => {
      let end: string | null = null
      for (const record of records.values()) {
        for (const booking of record.bookings) {
          if (booking.person.id === CURRENT_USER.id && booking.date === TODAY_ISO && (end === null || booking.to > end)) end = booking.to
        }
      }
      return end
    },

    async save(id, values) {
      await answer()
      const current = records.get(id)
      if (current === undefined) return missing
      const parsed = await validateSchema(ticketSchema, values)
      if (!parsed.ok) return {ok: false, ...formErrorsFromIssues(parsed.issues)}
      const next = parsed.value

      const fieldErrors: Record<string, string[]> = {}
      if (next.release === CLOSED_RELEASE && isOpen(current)) {
        fieldErrors.release = [`Das Release ${CLOSED_RELEASE} ist abgeschlossen und nimmt keine offenen Tickets mehr auf`]
      }
      if (next.externalId.startsWith('ALT-')) fieldErrors.externalId = ['Diese Kundenreferenz gibt es beim Kunden nicht mehr']
      if (next.deadline !== null && next.delivery !== null && next.delivery < next.deadline && (!same(next.deadline, current.deadline) || !same(next.delivery, current.delivery))) {
        fieldErrors.delivery = ['Das Lieferdatum liegt vor der Deadline']
      }
      if (next.billing === 'fixed' && next.quoted === null) fieldErrors.quoted = ['Ein Festpreis braucht den angebotenen Aufwand']
      else if (next.billing === 'fixed' && next.quoted !== null && next.planned > next.quoted) {
        fieldErrors.planned = ['Bei Festpreis darf der geplante Aufwand das Angebot nicht übersteigen']
      }
      if (next.dependsOn?.id === id) fieldErrors.dependsOn = ['Ein Ticket kann nicht von sich selbst abhängen']
      if (next.followUpOf?.id === id) fieldErrors.followUpOf = ['Ein Ticket kann nicht sein eigenes Folgeticket sein']
      if (Object.keys(fieldErrors).length > 0) return {ok: false, message: 'Das Ticket wurde nicht gespeichert', fieldErrors}

      const changes: RecordFieldChange[] = TRACKED.filter(name => !same(current[name], next[name])).map(name => ({field: name, from: current[name], to: next[name]}))
      return store({...current, ...next, history: changes.length > 0 ? [...current.history, entry({kind: 'change', changes})] : current.history})
    },

    async setStatus(id, step) {
      await answer()
      const current = records.get(id)
      if (current === undefined) return missing
      const parsed = await validateSchema(statusStepSchema, step)
      if (!parsed.ok) return {ok: false, ...formErrorsFromIssues(parsed.issues)}
      const {status, assignTo, comment, attachments} = parsed.value
      if (status === current.status) return {ok: false, fieldErrors: {status: ['Das Ticket hat diesen Status schon']}}
      const todos = openTodos(current)
      if (isClosing(status) && todos > 0) {
        return {ok: false, fieldErrors: {status: [todos === 1 ? 'Das Ticket hat noch ein offenes Todo' : `Das Ticket hat noch ${todos} offene Todos`]}}
      }
      const changes: RecordFieldChange[] = [{field: 'status', from: current.status, to: status}]
      if (assignTo !== null && assignTo.id !== current.assignee?.id) changes.push({field: 'assignee', from: current.assignee, to: assignTo})
      const history = [...current.history, entry({kind: 'change', changes})]
      if (comment.trim() !== '') history.push(entry({kind: 'message', text: comment}))
      return store({
        ...current,
        status,
        assignee: assignTo ?? current.assignee,
        progress: isClosing(status) ? 1 : current.progress,
        files: [...current.files, ...attachments],
        history,
      })
    },

    async book(id, booking) {
      await answer()
      const current = records.get(id)
      if (current === undefined) return missing
      if (!isOpen(current)) return {ok: false, message: 'Auf ein erledigtes Ticket wird nicht gebucht'}
      const parsed = await validateSchema(bookingSchema, booking)
      if (!parsed.ok) return {ok: false, ...formErrorsFromIssues(parsed.issues)}
      const {from, to, activity, remaining} = parsed.value
      const start = minutesOf(from)
      const end = minutesOf(to)
      for (const record of records.values()) {
        const clash = record.bookings.find(
          other => other.person.id === CURRENT_USER.id && other.date === TODAY_ISO && minutesOf(other.from) < end && start < minutesOf(other.to),
        )
        if (clash !== undefined) return {ok: false, fieldErrors: {from: [`Du hast von ${clash.from} bis ${clash.to} schon auf ${record.id} gebucht`]}}
      }
      const minutes = end - start
      const added: TimeBooking = {id: `${id}-b${current.bookings.length + 1}`, date: TODAY_ISO, from, to, minutes, person: CURRENT_USER, activity}
      const booked = current.booked + minutes
      const planned = remaining === null ? current.planned : booked + remaining
      const history = [...current.history, entry({kind: 'event', text: `${formatDuration(minutes, {locale: 'de-DE'})} gebucht: ${activity}`})]
      if (planned !== current.planned) history.push(entry({kind: 'change', changes: [{field: 'planned', from: current.planned, to: planned}]}))
      return store({...current, booked, planned, bookings: [added, ...current.bookings], history})
    },

    async post(id, text) {
      await answer()
      const current = records.get(id)
      if (current === undefined) return missing
      if (text.trim() === '') return {ok: false, message: 'Die Mitteilung ist leer'}
      return store({...current, history: [...current.history, entry({kind: 'message', text})]})
    },

    async subscribe(id, on) {
      await answer()
      const current = records.get(id)
      if (current === undefined) return missing
      const others = current.subscribers.filter(person => person.id !== CURRENT_USER.id)
      return store({...current, subscribers: on ? [...others, CURRENT_USER] : others})
    },
  }
}
