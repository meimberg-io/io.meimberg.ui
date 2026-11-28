// The views the task list ships (R-08): the quick choices "Aktuell", "Heute",
// "Warten" and "Alle" are read-only views of the collection and no mechanism
// of their own. The state under all of them is a comfortable row list,
// grouped by how far the date of a task is away.

import type {CollectionState, CollectionView, FilterCondition} from '../../collection'

export const taskDefaults: Partial<CollectionState> = {
  viewType: 'list',
  density: 'comfortable',
  grouping: 'due',
  sort: [
    {field: 'priority', direction: 'asc'},
    {field: 'due', direction: 'asc'},
  ],
}

const open: FilterCondition = {field: 'done', operator: 'is', values: ['false']}
// The order of the toolbar: what does not fit in two rows moves behind the filter button, from the end.
const PINNED = ['priority', 'context', 'list', 'due', 'done']

export const taskViews: CollectionView[] = [
  {
    id: 'current',
    label: 'Aktuell',
    readonly: true,
    state: {
      filters: [open, {field: 'waiting', operator: 'is', values: ['false']}, {field: 'due', operator: 'lte', values: ['@thisWeek']}],
    },
    pinnedFilters: PINNED,
  },
  {
    id: 'today',
    label: 'Heute',
    readonly: true,
    state: {filters: [open, {field: 'due', operator: 'lte', values: ['@today']}]},
    pinnedFilters: PINNED,
  },
  {
    id: 'waiting',
    label: 'Warten',
    readonly: true,
    state: {
      filters: [open, {field: 'waiting', operator: 'is', values: ['true']}],
      grouping: 'context',
      sort: [{field: 'due', direction: 'asc'}],
    },
    pinnedFilters: PINNED,
  },
  {
    id: 'all',
    label: 'Alle',
    readonly: true,
    state: {filters: [open]},
    pinnedFilters: PINNED,
  },
]
