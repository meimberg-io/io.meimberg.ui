// The fields of a task: one definition for the filter, the group header, the
// sum of a group and the form. Data only, so a server reads the list state
// with it. Four of them say what they mean (`role`), and the library derives
// their look everywhere: the priority colours the circle a task is ticked off
// with, the date reads as a due date, the area is a tile, and "done" ticks the
// circle.

import {defineFields, type FieldOption, type FieldReferenceGroup} from '../../collection'
import {Building2, Calculator, FileText, Globe, GraduationCap, Tent, UserPlus, Wrench} from '../../particles/icons'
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

/** The lists, each with the icon the filter, the input and the meta of a row show. */
export const LISTS: TaskList[] = [
  {value: 'relaunch', label: 'Relaunch Website', context: 'clients', icon: Globe},
  {value: 'maintenance', label: 'Wartung', context: 'clients', icon: Wrench},
  {value: 'offers', label: 'Angebote', context: 'sales', icon: FileText},
  {value: 'fair', label: 'Herbstmesse', context: 'sales', icon: Tent},
  {value: 'accounting', label: 'Buchhaltung', context: 'office', icon: Calculator},
  {value: 'premises', label: 'Büro', context: 'office', icon: Building2},
  {value: 'hiring', label: 'Bewerbungen', context: 'team', icon: UserPlus},
  {value: 'training', label: 'Weiterbildung', context: 'team', icon: GraduationCap},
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

const optionOf = ({value, label, icon}: FieldOption): FieldOption => ({value, label, ...(icon ? {icon} : {})})

/** The priorities in words, each on its level of the pressure scale. */
export const PRIORITY_OPTIONS: FieldOption[] = [
  {value: 'p1', label: 'Dringend', pressure: 1},
  {value: 'p2', label: 'Hoch', pressure: 2},
  {value: 'p3', label: 'Normal', pressure: 3},
  {value: 'p4', label: 'Niedrig', pressure: 4},
]

/** The vocabularies of the tags, in their order: every list of tags stands under their heads. */
export const TAG_GROUPS: FieldReferenceGroup[] = [
  {id: 'channel', label: 'Weg'},
  {id: 'marker', label: 'Markierung'},
]

/** The tags of the tasks; each reads in the tint of its vocabulary and stands under it. */
export const TAG_OPTIONS: FieldOption[] = [
  {value: 'call', label: 'Anruf', tint: 'sky', group: 'channel'},
  {value: 'mail', label: 'E-Mail', tint: 'sky', group: 'channel'},
  {value: 'onsite', label: 'Vor Ort', tint: 'sky', group: 'channel'},
  {value: 'quick', label: 'Kurz', tint: 'sand', group: 'marker'},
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
  // A task stands in one list: the filter chooses one of them.
  {id: 'list', label: 'Bucket', type: 'select', options: LISTS.map(optionOf), maxValues: 1},
  {id: 'priority', label: 'Priorität', type: 'select', role: 'priority', options: PRIORITY_OPTIONS},
  {
    id: 'due',
    label: 'Fälligkeit',
    type: 'date',
    role: 'due',
    filterChips: ['overdue', 'today', 'thisWeek'],
    filterChipLabels: {thisWeek: 'Woche'},
    // Groups as overdue, today, this week, next week, later and without a date.
    groupBy: 'due',
  },
  {id: 'effort', label: 'Aufwand', type: 'duration', aggregate: 'sum'},
  {id: 'waiting', label: 'Wartet', type: 'boolean', groupable: false},
  // Derived, never stored: the view "Aktuell" leaves out what waits for somebody else.
  {id: 'current', label: 'Aktuell', type: 'boolean', value: task => !task.waiting, filterValues: ['true'], sortable: false, groupable: false, column: false},
  // The shipped views fix it in their base filters, so its switch shows only under a view of the user that leaves it
  // open. Editable, so the circle of a row ticks it off.
  {id: 'done', label: 'Erledigt', type: 'boolean', role: 'done', editable: true, groupable: false},
  {
    id: 'tags',
    label: 'Tags',
    type: 'multiSelect',
    input: 'tags',
    options: TAG_OPTIONS,
    groups: TAG_GROUPS,
    sortable: false,
    groupable: false,
    // A new tag is its own label, so it reads the same wherever the options do not hold it yet.
    create: (label, group) => (label.trim() === '' ? null : {value: label.trim(), label: label.trim(), group: group ?? 'marker'}),
    createIn: ['channel', 'marker'],
  },
  {id: 'note', label: 'Eigene Notiz', type: 'richText', sortable: false, filterable: false, searchable: true},
])

export const getTaskId = (task: Task): string => task.id
