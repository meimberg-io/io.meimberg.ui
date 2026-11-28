// The views the task list ships (R-08): the quick choices "Aktuell", "Heute",
// "Warten" and "Alle" are read-only views of the collection and no mechanism
// of their own. The state under all of them is a comfortable row list.

import type {CollectionState, CollectionView, FilterCondition} from '../../collection'

export const taskDefaults: Partial<CollectionState> = {
  viewType: 'list',
  density: 'comfortable',
  grouping: 'dueBucket',
  sort: [
    {field: 'priority', direction: 'asc'},
    {field: 'due', direction: 'asc'},
  ],
}

const notDone: FilterCondition = {field: 'done', operator: 'is', values: ['false']}
const PINNED = ['context', 'priority', 'dueBucket']

export const taskViews: CollectionView[] = [
  {
    id: 'current',
    label: 'Aktuell',
    state: {
      filters: [notDone, {field: 'waiting', operator: 'is', values: ['false']}, {field: 'dueBucket', operator: 'in', values: ['overdue', 'today', 'thisWeek']}],
    },
    pinnedFilters: PINNED,
  },
  {
    id: 'today',
    label: 'Heute',
    state: {
      filters: [notDone, {field: 'dueBucket', operator: 'in', values: ['overdue', 'today']}],
    },
    pinnedFilters: PINNED,
  },
  {
    id: 'waiting',
    label: 'Warten',
    state: {
      filters: [notDone, {field: 'waiting', operator: 'is', values: ['true']}],
      grouping: 'context',
      sort: [{field: 'due', direction: 'asc'}],
    },
    pinnedFilters: PINNED,
  },
  {
    id: 'all',
    label: 'Alle',
    state: {
      grouping: 'context',
      sort: [
        {field: 'done', direction: 'asc'},
        {field: 'due', direction: 'asc'},
      ],
    },
    pinnedFilters: PINNED,
  },
]
