// The fields of a task: one definition for the filter, the group header, the
// sum of a group and the form. Data only, so a server reads the list state
// with it.

import {defineFields, type FieldOption} from '../../collection'
import {CONTEXTS, type ContextId} from '../contexts'
import {TODAY_ISO} from '../today'

export type TaskPriority = 'p1' | 'p2' | 'p3' | 'p4'

export interface Task {
  id: string
  title: string
  description: string
  context: ContextId
  /** Id of the list the task belongs to. */
  list: string
  priority: TaskPriority
  /** ISO date, or `null` for a task without a date. */
  due: string | null
  /** Estimated effort in minutes, or `null` without an estimate. */
  effort: number | null
  /** The task waits for somebody else. */
  waiting: boolean
  done: boolean
  tags: string[]
  /** An own note on the task; empty without one. */
  note: string
}

export interface TaskList extends FieldOption {
  context: ContextId
}

export const LISTS: TaskList[] = [
  {value: 'relaunch', label: 'Relaunch Website', context: 'clients'},
  {value: 'maintenance', label: 'Wartung', context: 'clients'},
  {value: 'offers', label: 'Angebote', context: 'sales'},
  {value: 'fair', label: 'Herbstmesse', context: 'sales'},
  {value: 'accounting', label: 'Buchhaltung', context: 'office'},
  {value: 'premises', label: 'Büro', context: 'office'},
  {value: 'hiring', label: 'Bewerbungen', context: 'team'},
  {value: 'training', label: 'Weiterbildung', context: 'team'},
]

export const PRIORITY_OPTIONS: FieldOption[] = [
  {value: 'p1', label: 'Dringend', tone: 'destructive'},
  {value: 'p2', label: 'Hoch', tone: 'warning'},
  {value: 'p3', label: 'Normal', tone: 'info'},
  {value: 'p4', label: 'Niedrig', tone: 'neutral'},
]

export const TAG_OPTIONS: FieldOption[] = [
  {value: 'call', label: 'Anruf'},
  {value: 'mail', label: 'E-Mail'},
  {value: 'onsite', label: 'Vor Ort'},
  {value: 'quick', label: 'Kurz'},
]

export const taskFields = defineFields<Task>([
  {id: 'title', label: 'Titel', type: 'text', primary: true},
  {id: 'description', label: 'Beschreibung', type: 'text', sortable: false},
  {id: 'context', label: 'Bereich', type: 'select', options: CONTEXTS},
  {id: 'list', label: 'Liste', type: 'select', options: LISTS.map(({value, label}) => ({value, label}))},
  {id: 'priority', label: 'Priorität', type: 'select', options: PRIORITY_OPTIONS, filterAs: 'chips'},
  {
    id: 'due',
    label: 'Termin',
    type: 'date',
    // Groups as overdue, today, this week, next week, later and without a date.
    groupBy: 'due',
    // Overdue and one period together are one condition: up to the end of that period.
    filterAs: 'chips',
    filterChips: ['overdue', 'today', 'thisWeek'],
    tone: (due, task) => (task?.done ? undefined : due < TODAY_ISO ? 'destructive' : due === TODAY_ISO ? 'warning' : undefined),
  },
  {id: 'effort', label: 'Aufwand', type: 'duration', aggregate: 'sum'},
  {id: 'waiting', label: 'Wartet', type: 'boolean'},
  {id: 'done', label: 'Erledigt', type: 'boolean', filterAs: 'chips'},
  {id: 'tags', label: 'Tags', type: 'multiSelect', options: TAG_OPTIONS},
])

export const getTaskId = (task: Task): string => task.id
