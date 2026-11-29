// The collection "Anfragen": fields, views, defaults and the schema of one
// request. The client pages, the server pages and the server actions import
// this one module, so the address and the checks mean the same on every side.
// It imports from `@meimberg/ui/collection`, the part of the library without
// client code. The rows themselves live in `store.ts` on the server.

import { defineFields, type CollectionState, type CollectionView, type FieldOption, type FieldReference } from '@meimberg/ui/collection'
import { z } from 'zod'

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

export const TEAMS: FieldOption[] = [
  { value: 'desk', label: 'Service Desk' },
  { value: 'network', label: 'Netzwerk' },
  { value: 'workplace', label: 'Arbeitsplatz' },
]

/** The people a request can be assigned to. Who works in which team only the server knows (`store.ts`). */
export const PEOPLE: FieldReference[] = [
  { id: 'u-1', label: 'Greta Hofmann' },
  { id: 'u-2', label: 'Jonas Becker' },
  { id: 'u-3', label: 'Leyla Demir' },
  { id: 'u-4', label: 'Paul Winter' },
]

// `editable` marks what the record page edits; the lists edit nothing, because they pass no cell handler.
export const requestFields = defineFields<ServiceRequest>([
  { id: 'id', label: 'Nr.', type: 'text', width: 96 },
  { id: 'title', label: 'Titel', type: 'text', primary: true, width: 320, editable: true },
  { id: 'status', label: 'Status', type: 'select', options: STATUS, editable: true },
  { id: 'priority', label: 'Priorität', type: 'select', options: PRIORITY, editable: true },
  { id: 'team', label: 'Team', type: 'select', options: TEAMS, editable: true },
  { id: 'owner', label: 'Zuständig', type: 'person', options: PEOPLE, editable: true },
  { id: 'due', label: 'Fällig', type: 'date', editable: true },
  { id: 'estimate', label: 'Aufwand', type: 'duration', aggregate: 'sum', editable: true },
  { id: 'cost', label: 'Kosten', type: 'currency', currency: 'EUR', aggregate: 'sum', editable: true },
])

/**
 * What a request must hold. The form checks it in the browser, the server actions check it again; what only the
 * server can know, such as who works in which team, the server actions check on top.
 */
export const requestSchema = z.object({
  title: z.string().trim().min(5, 'Beschreiben Sie die Anfrage in ein paar Worten.'),
  status: z.enum(['new', 'active', 'waiting', 'done'], { error: 'Wählen Sie einen Status.' }),
  priority: z.enum(['low', 'normal', 'high', 'urgent'], { error: 'Wählen Sie eine Priorität.' }),
  team: z.enum(['desk', 'network', 'workplace'], { error: 'Wählen Sie ein Team.' }),
  owner: z.object({ id: z.string(), label: z.string() }).nullable(),
  due: z.iso.date({ error: 'Geben Sie an, bis wann die Anfrage erledigt sein soll.' }),
  estimate: z.number({ error: 'Schätzen Sie den Aufwand.' }).min(0, 'Der Aufwand kann nicht negativ sein.'),
  cost: z.number({ error: 'Geben Sie die Kosten an.' }).min(0, 'Kosten können nicht negativ sein.'),
})

export type RequestValues = z.output<typeof requestSchema>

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

/** The user the starter's frame shows; author of every change made in the starter. */
export const CURRENT_USER: FieldReference = { id: 'u-ada', label: 'Ada Lovelace' }

/** The time zone the history of a request forms its days in, on the server and in the browser alike. */
export const TIME_ZONE = 'Europe/Berlin'
