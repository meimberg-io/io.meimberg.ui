// One invented, deterministic data set for the stories and tests of the list
// zones: service requests with a status, a priority, an owner, a team, a due
// date, an estimate, a cost and a billable flag. All dates are fixed around
// `STORY_TODAY`; nothing reads the clock and nothing is random.

import {createElement, useEffect, useRef, useState, type ReactNode} from 'react'
import {addDays, format} from 'date-fns'
import {CollectionProvider} from '../hooks/collection-context'
import {useCollection, type Collection, type UseCollectionOptions} from '../hooks/use-collection'
import {resolveViewState} from '../lib/collection'
import type {CollectionSnapshot, CollectionState, CollectionView} from '../lib/collection'
import {defineFields, type FieldDefinition, type FieldOption, type FieldReference} from '../lib/fields'

/** The day the stories count as today: Wednesday, 20 May 2026. */
export const STORY_TODAY = new Date(2026, 4, 20)

export interface ServiceRequest {
  id: string
  title: string
  status: 'new' | 'planned' | 'active' | 'waiting' | 'done'
  priority: 'low' | 'normal' | 'high' | 'urgent'
  owner: FieldReference | null
  team: string
  /** ISO date, or `null` while unscheduled. */
  due: string | null
  /** Minutes. */
  estimate: number
  /** EUR. */
  cost: number
  billable: boolean
}

export const STATUS_OPTIONS: FieldOption[] = [
  {value: 'new', label: 'New', tone: 'neutral'},
  {value: 'planned', label: 'Planned', tone: 'info'},
  {value: 'active', label: 'In progress', tone: 'primary'},
  {value: 'waiting', label: 'Waiting', tone: 'warning'},
  {value: 'done', label: 'Done', tone: 'success'},
]

export const PRIORITY_OPTIONS: FieldOption[] = [
  {value: 'low', label: 'Low', tone: 'neutral'},
  {value: 'normal', label: 'Normal', tone: 'info'},
  {value: 'high', label: 'High', tone: 'warning'},
  {value: 'urgent', label: 'Urgent', tone: 'destructive'},
]

export const TEAM_OPTIONS: FieldOption[] = [
  {value: 'service-desk', label: 'Service desk'},
  {value: 'infrastructure', label: 'Infrastructure'},
  {value: 'workplace', label: 'Workplace'},
  {value: 'applications', label: 'Applications'},
]

interface Person extends FieldReference {
  team: string
}

const PEOPLE: Person[] = [
  {id: 'p-01', label: 'Ada Brandt', team: 'service-desk'},
  {id: 'p-02', label: 'Jonas Keller', team: 'service-desk'},
  {id: 'p-03', label: 'Mira Solberg', team: 'infrastructure'},
  {id: 'p-04', label: 'Tariq Hale', team: 'infrastructure'},
  {id: 'p-05', label: 'Lena Voss', team: 'workplace'},
  {id: 'p-06', label: 'Noah Lindqvist', team: 'applications'},
]

const TASKS = [
  'Replace printer toner',
  'Reset access to the file share',
  'Set up a new workstation',
  'Renew the software licence',
  'Update the router firmware',
  'Restore a deleted folder',
  'Move a desk phone',
  'Order a replacement monitor',
  'Check the backup report',
  'Install the label printer',
  'Unlock a user account',
  'Review the access rights',
]

const PLACES = ['front office', 'warehouse', 'workshop', 'meeting room', 'reception']

const STATUSES: ServiceRequest['status'][] = ['new', 'planned', 'active', 'waiting', 'done']
const PRIORITIES: ServiceRequest['priority'][] = ['normal', 'low', 'high', 'normal', 'urgent', 'normal', 'high']

function makeServiceRequest(index: number): ServiceRequest {
  const person = index % 11 === 0 ? null : PEOPLE[(index * 5) % PEOPLE.length]
  return {
    id: `SR-${2001 + index}`,
    title: `${TASKS[index % TASKS.length]}, ${PLACES[index % PLACES.length]}`,
    status: STATUSES[(index * 3) % STATUSES.length],
    priority: PRIORITIES[index % PRIORITIES.length],
    owner: person === null ? null : {id: person.id, label: person.label},
    team: person === null ? TEAM_OPTIONS[index % TEAM_OPTIONS.length].value : person.team,
    due: index % 13 === 5 ? null : format(addDays(STORY_TODAY, ((index * 7) % 45) - 14), 'yyyy-MM-dd'),
    estimate: 15 + ((index * 35) % 480),
    cost: 80 + ((index * 137) % 2400) + (index % 4) * 0.25,
    billable: index % 3 !== 0,
  }
}

export const serviceRequests: ServiceRequest[] = Array.from({length: 60}, (_, index) => makeServiceRequest(index))

export const getServiceRequestId = (request: ServiceRequest) => request.id

/** The owners a filter offers: the people of the teams in `context.team`, or everyone, narrowed by `query`. */
function loadOwners(query: string, context: Record<string, unknown>): Promise<FieldReference[]> {
  const teams = Array.isArray(context.team) ? (context.team as string[]) : []
  const needle = query.trim().toLowerCase()
  return Promise.resolve(
    PEOPLE.filter(person => (teams.length === 0 || teams.includes(person.team)) && person.label.toLowerCase().includes(needle)).map(
      ({id, label}) => ({id, label}),
    ),
  )
}

function makeFields(ownerDependsOnTeam: boolean): FieldDefinition<ServiceRequest>[] {
  return defineFields<ServiceRequest>([
    {id: 'id', label: 'Number', type: 'text', width: 112},
    {id: 'title', label: 'Title', type: 'text', primary: true, width: 320},
    {id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS},
    {id: 'priority', label: 'Priority', type: 'select', options: PRIORITY_OPTIONS},
    {id: 'team', label: 'Team', type: 'select', options: TEAM_OPTIONS},
    {id: 'owner', label: 'Owner', type: 'person', loadOptions: loadOwners, ...(ownerDependsOnTeam ? {dependsOn: 'team'} : {})},
    {id: 'due', label: 'Due', type: 'date'},
    {id: 'estimate', label: 'Estimate', type: 'duration', aggregate: 'sum'},
    {id: 'cost', label: 'Cost', type: 'currency', currency: 'EUR', aggregate: 'sum'},
    {id: 'billable', label: 'Billable', type: 'boolean'},
  ])
}

export const serviceRequestFields = makeFields(false)

/** The same fields with the owner depending on the team (R-04). */
export const dependentServiceRequestFields = makeFields(true)

/** The categories of a request by team; a category field depends on the team and offers only these (R-04). */
export const CATEGORY_OPTIONS_BY_TEAM: Record<string, FieldOption[]> = {
  'service-desk': [{value: 'accounts', label: 'Accounts'}, {value: 'phones', label: 'Phones'}],
  infrastructure: [{value: 'network', label: 'Network'}, {value: 'servers', label: 'Servers'}],
  workplace: [{value: 'desks', label: 'Desks'}, {value: 'printers', label: 'Printers'}],
  applications: [{value: 'erp', label: 'ERP'}, {value: 'crm', label: 'CRM'}],
}

const ALL_CATEGORIES = Object.values(CATEGORY_OPTIONS_BY_TEAM).flat()

/**
 * Title and team with the field types of a record: notes as Markdown, the files of a request, and a category that
 * depends on the team and shows a pinned filter as chips. Billable requests carry an offer, every fifth a photo as well.
 */
export const recordServiceRequestFields: FieldDefinition<ServiceRequest>[] = defineFields<ServiceRequest>([
  ...serviceRequestFields.filter(field => field.id === 'title' || field.id === 'team'),
  {
    id: 'notes',
    label: 'Notes',
    type: 'richText',
    value: row => `**Visit** for [${row.title}](https://example.com/requests/${row.id})${row.billable ? '\n\n- Bill the *hours*' : ''}`,
  },
  {
    id: 'files',
    label: 'Files',
    type: 'files',
    value: row => [
      ...(row.billable ? [{id: `${row.id}-offer`, name: `Offer ${row.id}.pdf`}] : []),
      ...(Number(row.id.slice(3)) % 5 === 0 ? [{id: `${row.id}-photo`, name: `Photo ${row.id}.jpg`}] : []),
    ],
  },
  {
    id: 'category',
    label: 'Category',
    type: 'select',
    dependsOn: 'team',
    filterAs: 'chips',
    options: ALL_CATEGORIES,
    optionsFor: context => (Array.isArray(context.team) ? (context.team as string[]).flatMap(team => CATEGORY_OPTIONS_BY_TEAM[team] ?? []) : ALL_CATEGORIES),
    value: row => CATEGORY_OPTIONS_BY_TEAM[row.team]?.[row.billable ? 0 : 1]?.value ?? null,
  },
])

/**
 * The same fields with the filters of status, priority, owner, due date and billable shown as chips, a due date
 * that groups by how far it is from today, and titles that break into two lines.
 */
export const chipServiceRequestFields: FieldDefinition<ServiceRequest>[] = serviceRequestFields.map((field): FieldDefinition<ServiceRequest> => {
  if (field.type === 'select' && (field.id === 'status' || field.id === 'priority')) return {...field, filterAs: 'chips'}
  if (field.type === 'person') return {...field, filterAs: 'chips'}
  // "Overdue" combines with "Today" and "This week", which contain today; "Next week" and "Overdue" exclude each other.
  if (field.type === 'date') return {...field, groupBy: 'due', filterAs: 'chips', filterChips: ['overdue', 'today', 'thisWeek', 'nextWeek', 'none']}
  if (field.type === 'boolean') return {...field, filterAs: 'chips'}
  if (field.type === 'text' && field.primary) return {...field, wrap: true}
  return field
})

/** Views that pin the filters shown as chips. Shipped views are `readonly`, which is how the address tells them from a user's. */
export const chipServiceRequestViews: CollectionView[] = [
  {id: 'all', label: 'All requests', readonly: true, state: {}, pinnedFilters: ['status', 'billable', 'team']},
  {
    id: 'open',
    label: 'Open',
    readonly: true,
    state: {filters: [{field: 'status', operator: 'in', values: ['new', 'planned', 'active', 'waiting']}]},
    pinnedFilters: ['status', 'due', 'billable'],
  },
  {id: 'by-owner', label: 'By owner', readonly: true, state: {grouping: 'owner'}, pinnedFilters: ['owner', 'priority']},
  {
    id: 'not-billable',
    label: 'Not billable',
    readonly: true,
    state: {filters: [{field: 'billable', operator: 'is', values: ['false']}]},
    pinnedFilters: ['billable', 'priority'],
  },
]

export const serviceRequestViews: CollectionView[] = [
  {id: 'all', label: 'All requests', readonly: true, state: {}, pinnedFilters: ['status', 'team']},
  {
    id: 'open',
    label: 'Open',
    readonly: true,
    state: {
      filters: [{field: 'status', operator: 'in', values: ['new', 'planned', 'active', 'waiting']}],
      sort: [{field: 'due', direction: 'asc'}],
    },
    pinnedFilters: ['status', 'priority', 'owner'],
  },
  {
    id: 'due-this-week',
    label: 'Due this week',
    readonly: true,
    state: {filters: [{field: 'due', operator: 'between', values: ['@thisWeek']}], grouping: 'status'},
    pinnedFilters: ['status'],
  },
  {
    id: 'billable',
    label: 'Billable',
    readonly: true,
    state: {filters: [{field: 'billable', operator: 'is', values: ['true']}], density: 'compact'},
  },
]

export const serviceRequestUserViews: CollectionView[] = [
  {
    id: 'view-urgent',
    label: 'Urgent and high',
    state: {filters: [{field: 'priority', operator: 'in', values: ['urgent', 'high']}], sort: [{field: 'due', direction: 'asc'}]},
    pinnedFilters: ['status', 'priority'],
  },
]

export interface StoryCollectionOptions extends Partial<UseCollectionOptions<ServiceRequest>> {
  /** The view the collection opens with. Default: the first view. */
  initialView?: string
  /** State on top of that view; anything here makes the collection dirty. */
  initialState?: Partial<CollectionState>
  initialPage?: number
  /** Cursor paging: the cursor the rows start after at the start. */
  initialAfter?: string
  /** The views of the user at the start. `null`: there is no place to save views. Default: none saved yet. */
  initialUserViews?: CollectionView[] | null
  /** Ids of the rows selected at the start. */
  initialSelection?: string[]
}

/** A collection over the service requests that keeps its snapshot and the user's views in the component. */
export function useStoryCollection(options: StoryCollectionOptions = {}): Collection<ServiceRequest> {
  const {initialView, initialState, initialPage = 1, initialAfter, initialUserViews = [], initialSelection, ...rest} = options
  const views = rest.views ?? serviceRequestViews
  const [userViews, setUserViews] = useState<CollectionView[]>(initialUserViews ?? [])
  const [snapshot, setSnapshot] = useState<CollectionSnapshot>(() => {
    const all = [...views, ...(initialUserViews ?? [])]
    const view = all.find(entry => entry.id === initialView) ?? all[0]
    const defaults = {...(rest.viewTypes?.[0] === undefined ? {} : {viewType: rest.viewTypes[0]}), ...rest.defaults}
    const start: CollectionSnapshot = {view: view?.id ?? null, state: {...resolveViewState(view, defaults), ...initialState}, page: initialPage}
    if (initialAfter !== undefined) start.after = initialAfter
    return start
  })
  const collection = useCollection<ServiceRequest>({
    id: 'service-requests',
    fields: serviceRequestFields,
    rows: serviceRequests,
    getRowId: getServiceRequestId,
    today: STORY_TODAY,
    ...rest,
    views,
    userViews,
    ...(initialUserViews === null ? {} : {onUserViewsChange: setUserViews}),
    snapshot,
    onSnapshotChange: setSnapshot,
  })

  const selected = useRef(false)
  const {setSelection} = collection
  useEffect(() => {
    if (selected.current || initialSelection === undefined) return
    selected.current = true
    setSelection(initialSelection)
  }, [initialSelection, setSelection])
  return collection
}

export interface StoryCollectionProps extends StoryCollectionOptions {
  children?: ReactNode
  /** Receives the collection after every render, e.g. for a test that asserts its state. */
  onCollection?: (collection: Collection<ServiceRequest>) => void
}

/** Provides a story collection to the zones in `children`. */
export function StoryCollection({children, onCollection, ...options}: StoryCollectionProps) {
  const collection = useStoryCollection(options)
  useEffect(() => {
    onCollection?.(collection)
  })
  return createElement(CollectionProvider<ServiceRequest>, {collection, children})
}
