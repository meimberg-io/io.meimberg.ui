// The fields and the state of the task panels on the overview. A panel is a
// collection of its own; the one for the week groups by the day of the date
// where the task list groups by how far it is away.

import type {CollectionState} from '../../collection'
import {taskFields} from '../aufgabenliste/fields'

/** The fields of a task with the date grouping day by day. */
export const taskFieldsByDay = taskFields.map(field => (field.id === 'due' && field.type === 'date' ? {...field, groupBy: 'day' as const} : field))

/** A panel is a row list without grouping, the most urgent task first. With the title as its one column it shows no sums. */
export const panelDefaults: Partial<CollectionState> = {
  viewType: 'list',
  columns: ['title'],
  grouping: null,
  sort: [
    {field: 'priority', direction: 'asc'},
    {field: 'due', direction: 'asc'},
  ],
}

/** The panel of the week: one group per day, in the order of the days. */
export const weekDefaults: Partial<CollectionState> = {
  viewType: 'list',
  columns: ['title'],
  grouping: 'due',
  sort: [
    {field: 'due', direction: 'asc'},
    {field: 'priority', direction: 'asc'},
  ],
}
