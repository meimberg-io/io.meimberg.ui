// A simulated server for the form "Ticket anlegen": it stores attachments with
// progress, creates tags, searches the open tickets of a project and creates
// the ticket. It checks the ticket against the same schema as the form and
// refuses goodwill beyond eight hours, a rule only the billing knows. Data only.

import {formErrorsFromIssues, validateSchema, type FieldFile, type FieldOption, type FieldReference, type FieldUpload} from '../../collection'
import {tickets} from '../ticketliste/data'
import {isOpen} from '../ticketliste/fields'
import type {NewTicket} from './fields'
import {newTicketSchema} from './schema'

/** Goodwill is granted up to this many minutes of planned effort. */
export const GOODWILL_LIMIT = 8 * 60

/** The number the first ticket created here gets; the list ends below it. */
const FIRST_NUMBER = 4221

/** A tag name the server takes has at most this many characters. */
export const MAX_TAG_LENGTH = 24

export type CreateTicketAnswer = {ok: true; number: string} | {ok: false; message?: string; formErrors?: string[]; fieldErrors?: Record<string, string[]>}

export interface TicketServer {
  /** Stores one file, reporting progress in ten steps. An empty file is refused halfway. */
  uploadAttachment: FieldUpload
  /** Creates a tag; `null` for a name longer than `MAX_TAG_LENGTH`. */
  createTag: (label: string) => Promise<FieldOption | null>
  /** The open tickets of the project in `context.project` whose number or title holds `query`. */
  searchTickets: (query: string, context: Record<string, unknown>) => Promise<FieldReference[]>
  createTicket: (ticket: NewTicket) => Promise<CreateTicketAnswer>
}

export interface TicketServerOptions {
  /** Scales every delay; 0 answers at once. Default 1, about the latency of a real server. */
  latency?: number
}

const UPLOAD_MS = 2400
const TAG_MS = 300
const SEARCH_MS = 250
const CREATE_MS = 700
const UPLOAD_STEPS = 10

export function createTicketServer({latency = 1}: TicketServerOptions = {}): TicketServer {
  const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms * latency))
  let stored = 0
  let created = 0

  const uploadAttachment: FieldUpload = (files, {onProgress, signal}) =>
    new Promise<FieldFile[]>((resolve, reject) => {
      let step = 0
      const timer = setInterval(() => {
        step += 1
        onProgress(step / UPLOAD_STEPS)
        if (step === UPLOAD_STEPS / 2 && files.some(file => file.size === 0)) {
          clearInterval(timer)
          reject(new Error('Die Datei ist leer.'))
        } else if (step === UPLOAD_STEPS) {
          clearInterval(timer)
          resolve(
            files.map(file => {
              stored += 1
              return {id: `att-${stored}`, name: file.name, size: file.size, type: file.type || undefined}
            }),
          )
        }
      }, (UPLOAD_MS * latency) / UPLOAD_STEPS)
      signal.addEventListener('abort', () => {
        clearInterval(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      })
    })

  const createTag = async (label: string): Promise<FieldOption | null> => {
    await wait(TAG_MS)
    const name = label.trim()
    if (name === '' || name.length > MAX_TAG_LENGTH) return null
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9äöüß]+/g, '-')
      .replace(/^-|-$/g, '')
    return {value: `tag-${slug}`, label: name}
  }

  const searchTickets = async (query: string, context: Record<string, unknown>): Promise<FieldReference[]> => {
    await wait(SEARCH_MS)
    const needle = query.trim().toLowerCase()
    return tickets
      .filter(ticket => ticket.project.id === context.project && isOpen(ticket))
      .filter(ticket => needle === '' || ticket.id.toLowerCase().includes(needle) || ticket.title.toLowerCase().includes(needle))
      .map(ticket => ({id: ticket.id, label: `${ticket.id} · ${ticket.title}`}))
  }

  const createTicket = async (ticket: NewTicket): Promise<CreateTicketAnswer> => {
    await wait(CREATE_MS)
    const parsed = await validateSchema(newTicketSchema, ticket)
    if (!parsed.ok) return {ok: false, ...formErrorsFromIssues(parsed.issues)}
    if (ticket.billing === 'goodwill' && (ticket.planned ?? 0) > GOODWILL_LIMIT) {
      return {
        ok: false,
        message: 'Die Abrechnung gibt Kulanz nur bis acht Stunden frei.',
        fieldErrors: {planned: ['Bei Kulanz höchstens 8:00 Stunden.']},
      }
    }
    created += 1
    return {ok: true, number: `TK-${FIRST_NUMBER + created - 1}`}
  }

  return {uploadAttachment, createTag, searchTickets, createTicket}
}
