// The fields of a task: one definition for the filter, the group header, the
// sum of a group and the form. Data only, so a server reads the list state
// with it. Four of them say what they mean (`role`), and the library derives
// their look everywhere: the priority colours the circle a task is ticked off
// with, the date reads as a due date, the area is a tile, and "done" ticks the
// circle.

import {defineFields, type FieldOption} from '../../collection'
import {contextField, type ContextId} from '../contexts'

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

/** The priorities in words, each on its level of the pressure scale. */
export const PRIORITY_OPTIONS: FieldOption[] = [
  {value: 'p1', label: 'Dringend', pressure: 1},
  {value: 'p2', label: 'Hoch', pressure: 2},
  {value: 'p3', label: 'Normal', pressure: 3},
  {value: 'p4', label: 'Niedrig', pressure: 4},
]

/** The tags of the tasks; each has the colour of its place in the vocabulary. */
export const TAG_OPTIONS: FieldOption[] = [
  {value: 'call', label: 'Anruf', tint: 'sky'},
  {value: 'mail', label: 'E-Mail', tint: 'violet'},
  {value: 'onsite', label: 'Vor Ort', tint: 'olive'},
  {value: 'quick', label: 'Kurz', tint: 'sand'},
]

export const taskFields = defineFields<Task>([
  {id: 'title', label: 'Titel', type: 'text', primary: true},
  {id: 'description', label: 'Beschreibung', type: 'richText', sortable: false},
  {...contextField<Task>({role: true}), label: 'Kontext'},
  {
    id: 'goal',
    label: 'Ziel',
    type: 'select',
    options: GOALS.map(optionOf),
    // The goals of one area: locked until the area is set, cleared when the area changes (R-27).
    groupable: false,
    dependsOn: 'context',
    optionsFor: ({context}) => GOALS.filter(goal => goal.context === context).map(optionOf),
  },
  {id: 'list', label: 'Bucket', type: 'select', options: LISTS.map(optionOf)},
  {id: 'priority', label: 'Priorität', type: 'select', role: 'priority', options: PRIORITY_OPTIONS},
  {
    id: 'due',
    label: 'Termin',
    type: 'date',
    role: 'due',
    // Groups as overdue, today, this week, next week, later and without a date.
    groupBy: 'due',
  },
  {id: 'effort', label: 'Aufwand', type: 'duration', aggregate: 'sum'},
  {id: 'waiting', label: 'Wartet', type: 'boolean', groupable: false},
  // Derived, never stored: one toggle in the toolbar. Pressed, "Nur aktuell" leaves out what waits for somebody else.
  {id: 'current', label: 'Nur aktuell', type: 'boolean', value: task => !task.waiting, filterValues: ['true'], sortable: false, groupable: false, column: false},
  // One toggle in the toolbar: pressed, it shows the finished tasks. Editable, so the circle of a row ticks it off.
  {id: 'done', label: 'Erledigt', type: 'boolean', role: 'done', editable: true, groupable: false},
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
