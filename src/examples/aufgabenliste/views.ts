// The views the task list ships (R-08): the quick choices "Aktuell", "Heute",
// "Warten", "Alle" and "Erledigt" are read-only views of the collection and no
// mechanism of their own. What a view stands for are its base filters: no
// chip shows them, and the filters of the user narrow them further. The state
// under all of them is a comfortable row list, grouped by how far the date of
// a task is away; every view, a view the user saves included, pins the same
// quick filters.

import type {CollectionDefaults, CollectionView, FilterCondition} from '../../collection'

// The order of the filter card: the choices, the priority, the due date, the scope switch, the tags.
const PINNED = ['context', 'list', 'priority', 'due', 'done', 'tags']

export const taskDefaults: CollectionDefaults = {
  pinnedFilters: PINNED,
  // The filters by the question they answer, not by their field; a group is named for assistive technology only.
  quickFilterGroups: [
    {label: 'Auswahl', fields: ['context', 'list']},
    {label: 'Wichtig', fields: ['priority']},
    {label: 'Wann', fields: ['due']},
    {label: 'Umfang', fields: ['done']},
    {label: 'Schlagwörter', fields: ['tags']},
  ],
  viewType: 'list',
  density: 'comfortable',
  grouping: 'due',
  sort: [
    {field: 'priority', direction: 'asc'},
    {field: 'due', direction: 'asc'},
  ],
}

export const OPEN_TASK: FilterCondition = {field: 'done', operator: 'is', values: ['false']}
export const DONE_TASK: FilterCondition = {field: 'done', operator: 'is', values: ['true']}

export const taskViews: CollectionView[] = [
  {
    id: 'current',
    label: 'Aktuell',
    readonly: true,
    state: {},
    baseFilters: [OPEN_TASK, {field: 'current', operator: 'is', values: ['true']}, {field: 'due', operator: 'lte', values: ['@thisWeek']}],
  },
  {
    id: 'today',
    label: 'Heute',
    readonly: true,
    state: {},
    baseFilters: [OPEN_TASK, {field: 'due', operator: 'lte', values: ['@today']}],
  },
  {
    id: 'waiting',
    label: 'Warten',
    readonly: true,
    state: {grouping: 'context', sort: [{field: 'due', direction: 'asc'}]},
    baseFilters: [OPEN_TASK, {field: 'waiting', operator: 'is', values: ['true']}],
  },
  {id: 'all', label: 'Alle', readonly: true, state: {}, baseFilters: [OPEN_TASK]},
  {id: 'done', label: 'Erledigt', readonly: true, state: {}, baseFilters: [DONE_TASK]},
]
