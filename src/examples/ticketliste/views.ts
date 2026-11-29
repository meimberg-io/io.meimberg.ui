// The views the ticket list ships (R-08) and the state under all of them.

import {ME_TOKEN, type CollectionDefaults, type CollectionView, type FilterCondition} from '../../collection'
import {OPEN_STATUSES} from './fields'

/**
 * The columns a view shows unless it names its own; every other field is offered in the display menu. Priority and
 * deadline follow the title, so a screen of 1280 px shows them without scrolling.
 */
const COLUMNS = [
  'id',
  'customer',
  'project',
  'title',
  'priority',
  'deadline',
  'todos',
  'discipline',
  'dependsOn',
  'delivery',
  'release',
  'tags',
  'billing',
  'booked',
  'progress',
  'open',
]

const PINNED = ['customer', 'status', 'assignee', 'type']

/** Every view without a list of its own, a view the user saves included, pins the same quick filters. */
export const ticketDefaults: CollectionDefaults = {
  pinnedFilters: PINNED,
  density: 'compact',
  columns: COLUMNS,
  grouping: 'deadline',
  sort: [{field: 'deadline', direction: 'asc'}],
}

const open = (): FilterCondition => ({field: 'status', operator: 'in', values: [...OPEN_STATUSES]})

export const ticketViews: CollectionView[] = [
  {
    id: 'mine',
    label: 'Meine offenen',
    readonly: true,
    // `@me` stands for the signed-in user, so the view carries no user id.
    state: {filters: [open(), {field: 'assignee', operator: 'in', values: [ME_TOKEN]}]},
  },
  {
    id: 'open',
    label: 'Alle offenen',
    readonly: true,
    state: {filters: [open()]},
  },
  {
    id: 'overdue',
    label: 'Überfällig',
    readonly: true,
    state: {filters: [open(), {field: 'deadline', operator: 'lt', values: ['@today']}], grouping: 'assignee'},
  },
  {
    id: 'done',
    label: 'Erledigt',
    readonly: true,
    state: {
      filters: [{field: 'status', operator: 'in', values: ['done', 'closed']}],
      grouping: null,
      sort: [{field: 'deadline', direction: 'desc'}],
      columns: ['id', 'customer', 'project', 'title', 'status', 'assignee', 'deadline', 'billing', 'planned', 'booked', 'bookedShare', 'value'],
    },
    pinnedFilters: ['customer', 'release', 'billing'],
  },
]
