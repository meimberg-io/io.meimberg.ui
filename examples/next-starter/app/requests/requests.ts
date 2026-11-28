// The collection "Anfragen": fields, views, defaults and invented data. The
// client page and the server page import this one module, so the address
// means the same on both sides. It imports from `@meimberg/ui/collection`,
// the part of the library without client code.

import { defineFields, type CollectionState, type CollectionView, type FieldOption, type FieldReference } from '@meimberg/ui/collection'

export interface ServiceRequest {
  id: string
  title: string
  status: 'new' | 'active' | 'waiting' | 'done'
  priority: 'low' | 'normal' | 'high' | 'urgent'
  team: 'desk' | 'network' | 'workplace'
  owner: FieldReference | null
  /** ISO date. */
  due: string
  /** Minutes. */
  estimate: number
  /** EUR. */
  cost: number
}

const STATUS: FieldOption[] = [
  { value: 'new', label: 'Neu', tone: 'neutral' },
  { value: 'active', label: 'In Arbeit', tone: 'primary' },
  { value: 'waiting', label: 'Wartet', tone: 'warning' },
  { value: 'done', label: 'Erledigt', tone: 'success' },
]

const PRIORITY: FieldOption[] = [
  { value: 'urgent', label: 'Dringend', tone: 'destructive' },
  { value: 'high', label: 'Hoch', tone: 'warning' },
  { value: 'normal', label: 'Normal', tone: 'info' },
  { value: 'low', label: 'Niedrig', tone: 'neutral' },
]

const TEAM: FieldOption[] = [
  { value: 'desk', label: 'Service Desk' },
  { value: 'network', label: 'Netzwerk' },
  { value: 'workplace', label: 'Arbeitsplatz' },
]

export const requestFields = defineFields<ServiceRequest>([
  { id: 'id', label: 'Nr.', type: 'text', width: 96 },
  { id: 'title', label: 'Titel', type: 'text', primary: true, width: 320 },
  { id: 'status', label: 'Status', type: 'select', options: STATUS },
  { id: 'priority', label: 'Priorität', type: 'select', options: PRIORITY },
  { id: 'team', label: 'Team', type: 'select', options: TEAM },
  { id: 'owner', label: 'Zuständig', type: 'person' },
  { id: 'due', label: 'Fällig', type: 'date' },
  { id: 'estimate', label: 'Aufwand', type: 'duration', aggregate: 'sum' },
  { id: 'cost', label: 'Kosten', type: 'currency', currency: 'EUR', aggregate: 'sum' },
])

/** The state under every view. Whoever reads the address passes the same defaults. */
export const requestDefaults: Partial<CollectionState> = {
  sort: [{ field: 'due', direction: 'asc' }],
}

/** The view types of the client page and of the server page. Whoever reads the address passes the same list. */
export const REQUEST_VIEW_TYPES = ['table', 'list']
export const SERVER_REQUEST_VIEW_TYPES = ['table']

// Shipped views carry `readonly: true`: the address names them by id and writes only what deviates from them.
export const requestViews: CollectionView[] = [
  { id: 'all', label: 'Alle', readonly: true, state: {}, pinnedFilters: ['status', 'team'] },
  {
    id: 'open',
    label: 'Offen',
    readonly: true,
    state: { filters: [{ field: 'status', operator: 'in', values: ['new', 'active', 'waiting'] }], grouping: 'team' },
    pinnedFilters: ['status', 'team', 'owner'],
  },
  {
    id: 'urgent',
    label: 'Dringend',
    readonly: true,
    state: {
      filters: [
        { field: 'priority', operator: 'in', values: ['urgent', 'high'] },
        { field: 'status', operator: 'in', values: ['new', 'active', 'waiting'] },
      ],
    },
    pinnedFilters: ['priority', 'team'],
  },
]

export const getRequestId = (request: ServiceRequest) => request.id

/** The day the invented data and the date presets of a filter count as today: 20 May 2026. */
export const TODAY = new Date(2026, 4, 20)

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
const PEOPLE: (FieldReference & { team: ServiceRequest['team'] })[] = [
  { id: 'u-1', label: 'Greta Hofmann', team: 'desk' },
  { id: 'u-2', label: 'Jonas Becker', team: 'desk' },
  { id: 'u-3', label: 'Leyla Demir', team: 'network' },
  { id: 'u-4', label: 'Paul Winter', team: 'workplace' },
]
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
    team: person?.team ?? TEAMS[index % TEAMS.length],
    owner: person === null ? null : { id: person.id, label: person.label },
    due: day(((index * 7) % 45) - 14),
    estimate: 15 + ((index * 35) % 240),
    cost: 60 + ((index * 137) % 1900),
  }
}

/** 90 invented requests, the same on every run. */
export const requests: ServiceRequest[] = Array.from({ length: 90 }, (_, index) => makeRequest(index))
