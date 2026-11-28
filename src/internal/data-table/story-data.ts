// One invented, deterministic data set for the DataTable stories and tests:
// work orders with a status, an owner, a due date, hours and a budget.

import {defineFields, type FieldDefinition, type FieldReference} from '../../lib/fields'
import {aggregateFields} from './list-model'
import type {DataTableServerGroup, DataTableTotals} from './types'

export interface WorkOrder {
  id: string
  title: string
  status: 'open' | 'planned' | 'active' | 'blocked' | 'done'
  owner: FieldReference
  /** ISO date, or `null` while unscheduled. */
  due: string | null
  /** Minutes. */
  hoursPlanned: number
  /** Minutes. */
  hoursBooked: number
  /** EUR. */
  budget: number
  /** Booked divided by planned; `null` without a plan. */
  utilisation: number | null
}

export const workOrderFields = defineFields<WorkOrder>([
  {id: 'id', label: 'Number', type: 'text', width: 112},
  {id: 'title', label: 'Title', type: 'text', primary: true, width: 280},
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    width: 144,
    options: [
      {value: 'open', label: 'Open', tone: 'neutral'},
      {value: 'planned', label: 'Planned', tone: 'info'},
      {value: 'active', label: 'In progress', tone: 'primary'},
      {value: 'blocked', label: 'Blocked', tone: 'warning'},
      {value: 'done', label: 'Done', tone: 'success'},
    ],
  },
  {id: 'owner', label: 'Owner', type: 'person', width: 176},
  {id: 'due', label: 'Due', type: 'date', width: 128},
  {id: 'hoursPlanned', label: 'Planned', type: 'duration', aggregate: 'sum', width: 112},
  {id: 'hoursBooked', label: 'Booked', type: 'duration', aggregate: 'sum', width: 112},
  {id: 'budget', label: 'Budget', type: 'currency', currency: 'EUR', aggregate: 'sum', width: 128},
  {
    id: 'utilisation',
    label: 'Utilisation',
    type: 'percent',
    width: 128,
    thresholds: [
      {to: 0.6, tone: 'warning'},
      {from: 0.6, to: 1.05, tone: 'success'},
      {from: 1.05, tone: 'destructive'},
    ],
  },
])

const STATUSES: WorkOrder['status'][] = ['open', 'planned', 'active', 'blocked', 'done']

const OWNERS: FieldReference[] = [
  {id: 'p-1', label: 'Avery Fenwick'},
  {id: 'p-2', label: 'Blake Harrow'},
  {id: 'p-3', label: 'Casey Linden'},
  {id: 'p-4', label: 'Devon Marlowe'},
  {id: 'p-5', label: 'Emery Thorne'},
  {id: 'p-6', label: 'Finley Ashdown'},
]

const VERBS = ['Inspect', 'Replace', 'Calibrate', 'Repaint', 'Relocate', 'Service', 'Document', 'Test']
const OBJECTS = ['valve unit', 'loading dock', 'filter bank', 'cable tray', 'control panel', 'storage rack', 'pump house', 'sensor array', 'service door']
const SITES = ['North yard', 'Hall 2', 'Annex', 'Depot', 'Workshop']

const FIRST_DAY = Date.UTC(2026, 0, 5)
const MS_PER_DAY = 86_400_000
const MINUTES_STEP = 15

export function makeWorkOrder(index: number): WorkOrder {
  const status = STATUSES[(index * 7 + 3) % STATUSES.length]!
  const planned = (4 + ((index * 5) % 28)) * 30
  const booked = status === 'open' || status === 'planned' ? 0 : Math.round((planned * (((index * 37) % 130) + 10)) / 100 / MINUTES_STEP) * MINUTES_STEP
  const due = index % 9 === 4 ? null : new Date(FIRST_DAY + ((index * 3) % 120) * MS_PER_DAY).toISOString().slice(0, 10)
  return {
    id: `WO-${1001 + index}`,
    title: `${VERBS[index % VERBS.length]} ${OBJECTS[(index * 3) % OBJECTS.length]}, ${SITES[(index * 2) % SITES.length]}`,
    status,
    owner: OWNERS[(index * 5) % OWNERS.length]!,
    due,
    hoursPlanned: planned,
    hoursBooked: booked,
    budget: 1500 + ((index * 7919) % 90) * 250,
    utilisation: planned === 0 ? null : booked / planned,
  }
}

export function makeWorkOrders(count: number): WorkOrder[] {
  return Array.from({length: count}, (_, index) => makeWorkOrder(index))
}

export const workOrders = makeWorkOrders(40)

export const getWorkOrderId = (row: WorkOrder) => row.id

export interface ServerExample {
  rows: WorkOrder[]
  groups: DataTableServerGroup[]
  totals: DataTableTotals
}

/** What a server would send for a table grouped by status: rows in group order, group counts and sums, grand totals. */
export function makeServerExample(source: readonly WorkOrder[] = workOrders): ServerExample {
  const statusField = workOrderFields.find(field => field.id === 'status')
  const options = statusField?.type === 'select' ? statusField.options : []
  const rows: WorkOrder[] = []
  const groups: DataTableServerGroup[] = []
  for (const option of options) {
    const members = source.filter(row => row.status === option.value)
    if (members.length === 0) continue
    rows.push(...members)
    groups.push({key: option.value, label: option.label, count: members.length, aggregates: aggregateFields(workOrderFields, members)})
  }
  return {rows, groups, totals: {count: source.length, aggregates: aggregateFields(workOrderFields, source)}}
}

export interface EditableWorkOrder extends WorkOrder {
  urgent: boolean
}

export function makeEditableWorkOrders(count: number): EditableWorkOrder[] {
  return makeWorkOrders(count).map((order, index) => ({...order, urgent: index % 5 === 0}))
}

/** Owner candidates whose name contains `query`. */
export async function findOwners(query: string): Promise<FieldReference[]> {
  const needle = query.trim().toLowerCase()
  return OWNERS.filter(owner => owner.label.toLowerCase().includes(needle))
}

const EDITABLE_FIELDS: Record<string, NonNullable<FieldDefinition<EditableWorkOrder>['editable']>> = {
  title: true,
  status: true,
  owner: true,
  due: true,
  hoursPlanned: true,
  // Closed orders keep their budget.
  budget: row => row.status !== 'done',
}

/** The work order fields with editing switched on where a person may change the value, and one yes/no field. */
export const editableWorkOrderFields: FieldDefinition<EditableWorkOrder>[] = [
  ...workOrderFields.map((field): FieldDefinition<EditableWorkOrder> => {
    const editable = EDITABLE_FIELDS[field.id]
    if (editable === undefined) return field
    return field.type === 'person' ? {...field, editable, loadOptions: findOwners} : {...field, editable}
  }),
  {id: 'urgent', label: 'Urgent', type: 'boolean', width: 112, editable: true},
]
