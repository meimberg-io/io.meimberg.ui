// The fields of an undertaking: a larger piece of work that bundles goals and
// task lists of one area. One definition for the filter, the group header and
// the sums. Data only, so a server reads the list state with it.

import {defineFields, type FieldOption} from '../../collection'
import {CONTEXTS, type ContextId} from '../contexts'

export type UndertakingStatus = 'planning' | 'active' | 'done'
export type UndertakingCategory = 'growth' | 'quality' | 'organisation'

/** The open tasks of an undertaking by priority. */
export interface TaskCounts {
  urgent: number
  high: number
  normal: number
  low: number
}

export interface Undertaking {
  id: string
  title: string
  /** Empty without a description. */
  description: string
  status: UndertakingStatus
  category: UndertakingCategory
  context: ContextId
  /** One of the few undertakings in focus; they stand first. */
  focus: boolean
  /** Share of the work that is done, 0 to 1. */
  progress: number
  /** The progress of the last weeks, oldest first. */
  trend: number[]
  tasks: TaskCounts
  goals: number
  lists: number
  /** ISO date of the next milestone, or `null`. */
  due: string | null
}

export const STATUS_OPTIONS: FieldOption[] = [
  {value: 'active', label: 'Läuft', tone: 'success'},
  {value: 'planning', label: 'Geplant', tone: 'neutral'},
  {value: 'done', label: 'Abgeschlossen', tone: 'info'},
]

export const CATEGORY_OPTIONS: FieldOption[] = [
  {value: 'growth', label: 'Wachstum'},
  {value: 'quality', label: 'Qualität'},
  {value: 'organisation', label: 'Organisation'},
]

export const openTasks = (undertaking: Undertaking): number =>
  undertaking.tasks.urgent + undertaking.tasks.high + undertaking.tasks.normal + undertaking.tasks.low

export const undertakingFields = defineFields<Undertaking>([
  {id: 'title', label: 'Titel', type: 'text', primary: true},
  {id: 'description', label: 'Beschreibung', type: 'text', sortable: false},
  {id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS},
  {id: 'context', label: 'Bereich', type: 'select', options: CONTEXTS},
  {id: 'category', label: 'Kategorie', type: 'select', options: CATEGORY_OPTIONS},
  {id: 'focus', label: 'Im Fokus', type: 'boolean', labels: {true: 'Im Fokus', false: 'Weitere Vorhaben'}},
  {id: 'progress', label: 'Fortschritt', type: 'percent', aggregate: 'average'},
  {id: 'openTasks', label: 'Offene Aufgaben', type: 'number', aggregate: 'sum', value: openTasks},
  {id: 'goals', label: 'Ziele', type: 'number'},
  {id: 'lists', label: 'Listen', type: 'number'},
  {id: 'due', label: 'Nächster Meilenstein', type: 'date', groupBy: 'month'},
])

export const getUndertakingId = (undertaking: Undertaking): string => undertaking.id
