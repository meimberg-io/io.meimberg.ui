// The fields of a task: one definition for the filter, the group header, the
// sum of a group and the form. Data only, so a server reads the list state
// with it.

import {defineFields, type FieldOption} from '../../collection'
import {contextField, type ContextId} from '../contexts'
import {TODAY_ISO} from '../today'

export type TaskPriority = 'p1' | 'p2' | 'p3' | 'p4'

export interface Task {
  id: string
  title: string
  /** Markdown; empty without a description. */
  description: string
  context: ContextId
  /** Id of the goal of the area the task serves, or `null` for a task without one. */
  goal: string | null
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
  /** An own note on the task, Markdown; empty without one. */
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

export interface TaskGoal extends FieldOption {
  context: ContextId
}

export const GOALS: TaskGoal[] = [
  {value: 'satisfaction', label: 'Zufriedene Bestandskunden', context: 'clients'},
  {value: 'contracts', label: 'Mehr Wartungsverträge', context: 'clients'},
  {value: 'leads', label: 'Neue Kunden gewinnen', context: 'sales'},
  {value: 'visibility', label: 'Bekannter in der Region', context: 'sales'},
  {value: 'closing', label: 'Pünktlicher Jahresabschluss', context: 'office'},
  {value: 'costs', label: 'Bürokosten senken', context: 'office'},
  {value: 'staffing', label: 'Zwei Stellen besetzen', context: 'team'},
  {value: 'skills', label: 'Weiterbildung stärken', context: 'team'},
]

const optionOf = ({value, label}: FieldOption): FieldOption => ({value, label})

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
  {id: 'description', label: 'Beschreibung', type: 'richText', sortable: false},
  contextField<Task>(),
  {
    id: 'goal',
    label: 'Ziel',
    type: 'select',
    options: GOALS.map(optionOf),
    // The goals of one area: locked until the area is set, cleared when the area changes (R-27).
    dependsOn: 'context',
    optionsFor: ({context}) => GOALS.filter(goal => goal.context === context).map(optionOf),
  },
  {id: 'list', label: 'Liste', type: 'select', options: LISTS.map(optionOf)},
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
  // One toggle in the toolbar: pressed, it shows the finished tasks.
  {id: 'done', label: 'Erledigt', type: 'boolean'},
  {
    id: 'tags',
    label: 'Tags',
    type: 'multiSelect',
    options: TAG_OPTIONS,
    // A new tag is its own label, so it reads the same wherever the options do not hold it yet.
    create: label => (label.trim() === '' ? null : {value: label.trim(), label: label.trim()}),
  },
  {id: 'note', label: 'Eigene Notiz', type: 'richText', sortable: false, filterable: false, searchable: true},
])

export const getTaskId = (task: Task): string => task.id
