// The views the ticket list ships (R-08) and the state under all of them.

import type {CollectionState, CollectionView} from '../../collection'
import {CURRENT_USER} from '../directory'
import {OPEN_STATUSES} from './fields'

/** The columns a view shows unless it names its own; every other field is offered in the display menu. */
const COLUMNS = ['id', 'title', 'status', 'type', 'priority', 'customer', 'project', 'assignee', 'deadline', 'planned', 'booked', 'progress']

export const ticketDefaults: Partial<CollectionState> = {
  density: 'compact',
  columns: COLUMNS,
}

const open = {field: 'status', operator: 'in', values: OPEN_STATUSES} as const

export const ticketViews: CollectionView[] = [
  {
    id: 'mine',
    label: 'Meine offenen',
    state: {
      filters: [{...open, values: [...open.values]}, {field: 'assignee', operator: 'in', values: [CURRENT_USER.id]}],
      grouping: 'deadlineBucket',
      sort: [{field: 'deadline', direction: 'asc'}],
    },
    pinnedFilters: ['status', 'customer', 'type'],
  },
  {
    id: 'open',
    label: 'Alle offenen',
    state: {
      filters: [{...open, values: [...open.values]}],
      grouping: 'deadlineBucket',
      sort: [{field: 'deadline', direction: 'asc'}],
    },
    pinnedFilters: ['status', 'assignee', 'customer'],
  },
  {
    id: 'overdue',
    label: 'Überfällig',
    state: {
      filters: [{...open, values: [...open.values]}, {field: 'deadlineBucket', operator: 'in', values: ['overdue']}],
      grouping: 'assignee',
      sort: [{field: 'deadline', direction: 'asc'}],
    },
    pinnedFilters: ['assignee', 'customer'],
  },
  {
    id: 'done',
    label: 'Erledigt',
    state: {
      filters: [{field: 'status', operator: 'in', values: ['done', 'closed']}],
      sort: [{field: 'deadline', direction: 'desc'}],
      columns: ['id', 'title', 'status', 'type', 'customer', 'project', 'assignee', 'deadline', 'planned', 'booked', 'bookedShare', 'value'],
    },
    pinnedFilters: ['customer', 'release'],
  },
]
