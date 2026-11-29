// The requests as the starter keeps them: invented rows in the memory of the
// server process, with the history of each request. A change through a server
// action shows on every page until the process ends; a real application keeps
// the rows in a database. Only server code imports this module.

import type { FieldReference, RecordFieldChange, RecordHistoryEntry } from '@meimberg/ui/collection'
import { PEOPLE, type RequestValues, type ServiceRequest } from './requests'

/** Who works in which team; the server checks an assignment against it. */
const TEAM_OF: Record<string, ServiceRequest['team']> = { 'u-1': 'desk', 'u-2': 'desk', 'u-3': 'network', 'u-4': 'workplace' }

export function teamOf(person: FieldReference): ServiceRequest['team'] | undefined {
  return TEAM_OF[person.id]
}

const TASKS = [
  'Toner tauschen',
  'Router aktualisieren',
  'Arbeitsplatz einrichten',
  'Zugriff auf die Ablage zurücksetzen',
  'WLAN prüfen',
  'Lizenz verlängern',
  'Monitor ersetzen',
  'Sicherung prüfen',
  'Telefon umziehen',
  'Etikettendrucker installieren',
  'Konto entsperren',
  'Zugriffsrechte prüfen',
]
const PLACES = ['Empfang', 'Lager', 'Werkstatt', 'Besprechungsraum', 'Buchhaltung', 'Versand', 'Labor']
const STATUSES: ServiceRequest['status'][] = ['new', 'active', 'active', 'waiting', 'done']
const PRIORITIES: ServiceRequest['priority'][] = ['normal', 'low', 'high', 'normal', 'urgent', 'normal', 'high']
const TEAMS: ServiceRequest['team'][] = ['desk', 'network', 'workplace']

/** The ISO date `offset` days from 20 May 2026. */
const day = (offset: number) => new Date(Date.UTC(2026, 4, 20 + offset)).toISOString().slice(0, 10)

function makeRequest(index: number): ServiceRequest {
  const person = index % 9 === 0 ? null : PEOPLE[(index * 3) % PEOPLE.length]
  return {
    id: `A-${101 + index}`,
    title: `${TASKS[index % TASKS.length]}, ${PLACES[index % PLACES.length]}`,
    status: STATUSES[(index * 3) % STATUSES.length],
    priority: PRIORITIES[index % PRIORITIES.length],
    team: person === null ? TEAMS[index % TEAMS.length] : TEAM_OF[person.id],
    owner: person,
    due: day(((index * 7) % 45) - 14),
    estimate: 15 + ((index * 35) % 240),
    cost: 60 + ((index * 137) % 1900),
  }
}

function makeHistory(request: ServiceRequest, index: number): RecordHistoryEntry[] {
  const created: RecordHistoryEntry = {
    id: `${request.id}-created`,
    kind: 'event',
    at: `${day(-20 + (index % 6))}T08:${String(10 + (index % 40)).padStart(2, '0')}:00+02:00`,
    text: 'Über das Serviceportal angelegt',
  }
  if (request.owner === null || index % 3 !== 0) return [created]
  const message: RecordHistoryEntry = {
    id: `${request.id}-message`,
    kind: 'message',
    at: `${day(-19 + (index % 6))}T10:05:00+02:00`,
    author: request.owner,
    text: 'Ich schaue mir das an und melde mich, sobald ich vor Ort war.',
  }
  return [created, message]
}

interface Store {
  requests: ServiceRequest[]
  history: Map<string, RecordHistoryEntry[]>
}

const STORE = Symbol.for('meimberg-ui-starter.requests')

// Each route of a build may evaluate this module on its own; the rows hang on `globalThis`, so every route and
// every server action reads and writes the same ones.
function store(): Store {
  const holder = globalThis as typeof globalThis & { [STORE]?: Store }
  if (holder[STORE] === undefined) {
    const requests = Array.from({ length: 90 }, (_, index) => makeRequest(index))
    holder[STORE] = { requests, history: new Map(requests.map((request, index) => [request.id, makeHistory(request, index)])) }
  }
  return holder[STORE]
}

/** Every request, in the order they were created. */
export function listRequests(): ServiceRequest[] {
  return store().requests
}

export function loadRequest(id: string): ServiceRequest | undefined {
  return store().requests.find(request => request.id === id)
}

export function historyOf(id: string): RecordHistoryEntry[] {
  return store().history.get(id) ?? []
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Writes `changes` into the request and records the fields that changed in its history. Throws for an unknown id. */
export function updateRequest(id: string, changes: Partial<RequestValues>, author: FieldReference): ServiceRequest {
  const { requests, history } = store()
  const index = requests.findIndex(request => request.id === id)
  if (index < 0) throw new Error(`Die Anfrage ${id} gibt es nicht.`)
  const before = requests[index]
  const after: ServiceRequest = { ...before, ...changes }
  const changed: RecordFieldChange[] = Object.keys(changes)
    .filter(field => !same(before[field as keyof ServiceRequest], after[field as keyof ServiceRequest]))
    .map(field => ({ field, from: before[field as keyof ServiceRequest], to: after[field as keyof ServiceRequest] }))
  if (changed.length === 0) return before
  requests[index] = after
  const entries = history.get(id) ?? []
  history.set(id, [...entries, { id: `${id}-${entries.length + 1}`, kind: 'change', at: new Date().toISOString(), author, changes: changed }])
  return after
}

/** Adds a request with the next free number. */
export function insertRequest(values: RequestValues, author: FieldReference): ServiceRequest {
  const { requests, history } = store()
  const number = Math.max(100, ...requests.map(request => Number(request.id.slice(2)))) + 1
  const request: ServiceRequest = { id: `A-${number}`, ...values }
  requests.push(request)
  history.set(request.id, [{ id: `${request.id}-created`, kind: 'event', at: new Date().toISOString(), author, text: 'Im Starter angelegt' }])
  return request
}
