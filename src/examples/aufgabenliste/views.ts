// The views the task list ships (R-08): the quick choices "Aktuell", "Heute",
// "Warten" and "Alle" are read-only views of the collection and no mechanism
// of their own. The state under all of them is a comfortable row list,
// grouped by how far the date of a task is away; every view, a view the user
// saves included, pins the same quick filters, the date under "Wann" and the
// priority under "Wichtig".

import type {CollectionDefaults, CollectionView, FilterCondition} from '../../collection'

// The order of the toolbar: grouped, the filters may take two rows; what does not fit there moves into "Weitere Filter", from the end.
const PINNED = ['context', 'due', 'priority', 'done']

export const taskDefaults: CollectionDefaults = {
  pinnedFilters: PINNED,
  // The filters by the question they answer, not by their field.
  quickFilterGroups: [
    {label: 'Wann', fields: ['due']},
    {label: 'Wichtig', fields: ['priority']},
  ],
  viewType: 'list',
  density: 'comfortable',
  grouping: 'due',
  sort: [
    {field: 'due', direction: 'asc'},
    {field: 'priority', direction: 'asc'},
  ],
}

const open: FilterCondition = {field: 'done', operator: 'is', values: ['false']}

export const taskViews: CollectionView[] = [
  {
    id: 'current',
    label: 'Aktuell',
    readonly: true,
    state: {
      filters: [open, {field: 'waiting', operator: 'is', values: ['false']}, {field: 'due', operator: 'lte', values: ['@thisWeek']}],
    },
  },
  {
    id: 'today',
    label: 'Heute',
    readonly: true,
    state: {filters: [open, {field: 'due', operator: 'lte', values: ['@today']}]},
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
  },
  // Every task, the finished ones included: they stand struck through, so ticking a task off keeps it in place.
  {
    id: 'all',
    label: 'Alle',
    readonly: true,
    state: {filters: []},
  },
]
