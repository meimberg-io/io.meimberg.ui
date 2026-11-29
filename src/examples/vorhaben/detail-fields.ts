// The detail of an undertaking: the undertaking itself, its objectives, each
// with a weight, and the task lists linked to it from other tools. Data only,
// so a server reads it with the same definitions.

import {defineFields, type FieldOption} from '../../collection'
import {CATEGORY_OPTIONS, STATUS_OPTIONS, type TaskCounts, type Undertaking} from './fields'

export type ObjectiveStatus = 'reached' | 'onTrack' | 'atRisk' | 'open'

/** One goal of an undertaking. Its weight says how much it counts towards the progress of the undertaking. */
export interface Objective {
  id: string
  title: string
  description: string
  /** Share that is done, 0 to 1. */
  progress: number
  /** 1 to 5. */
  weight: number
  /** Open tasks that serve this objective. */
  open: number
  status: ObjectiveStatus
}

export const OBJECTIVE_STATUS_OPTIONS: FieldOption[] = [
  {value: 'reached', label: 'Erreicht', tone: 'success'},
  {value: 'onTrack', label: 'Im Plan', tone: 'info'},
  {value: 'atRisk', label: 'Gefährdet', tone: 'warning'},
  {value: 'open', label: 'Offen', tone: 'neutral'},
]

export const MAX_WEIGHT = 5

export const objectiveFields = defineFields<Objective>([
  {id: 'title', label: 'Ziel', type: 'text', primary: true},
  {id: 'description', label: 'Beschreibung', type: 'text', sortable: false},
  {id: 'progress', label: 'Fortschritt', type: 'percent'},
  {id: 'weight', label: 'Gewichtung', type: 'number', decimals: 0},
  {id: 'open', label: 'Offene Aufgaben', type: 'number'},
  {id: 'status', label: 'Status', type: 'select', options: OBJECTIVE_STATUS_OPTIONS},
])

export const getObjectiveId = (objective: Objective): string => objective.id

export type BucketSource = 'tasks' | 'tickets' | 'mail' | 'board'

export const SOURCE_OPTIONS: FieldOption[] = [
  {value: 'tasks', label: 'Aufgabenliste'},
  {value: 'tickets', label: 'Ticketsystem'},
  {value: 'mail', label: 'Postfach'},
  {value: 'board', label: 'Board'},
]

/** A list of tasks in another tool that is linked to the undertaking and synchronised with it. */
export interface Bucket {
  id: string
  name: string
  source: BucketSource
  /** The open tasks of the list by priority. */
  tasks: TaskCounts
  /** ISO timestamp of the last synchronisation. */
  syncedAt: string
}

export const countTasks = (tasks: TaskCounts): number => tasks.urgent + tasks.high + tasks.normal + tasks.low

export const bucketFields = defineFields<Bucket>([
  {id: 'name', label: 'Liste', type: 'text', primary: true},
  {id: 'source', label: 'Quelle', type: 'select', options: SOURCE_OPTIONS},
  {id: 'open', label: 'Offene Aufgaben', type: 'number', value: bucket => countTasks(bucket.tasks)},
  {id: 'syncedAt', label: 'Abgeglichen', type: 'date'},
])

export const getBucketId = (bucket: Bucket): string => bucket.id

/** An undertaking with what its detail page shows. */
export interface UndertakingRecord extends Undertaking {
  objectives: Objective[]
  buckets: Bucket[]
  /** Tasks created in each of the last six weeks, oldest first. */
  opened: number[]
  /** Tasks finished in each of the last six weeks, oldest first. */
  done: number[]
}

/** The fields of the undertaking itself; the action "Bearbeiten" changes them. */
export const undertakingRecordFields = defineFields<UndertakingRecord>([
  {id: 'title', label: 'Titel', type: 'text', editable: true},
  {id: 'description', label: 'Beschreibung', type: 'text', editable: true},
  {id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS, editable: true},
  {id: 'category', label: 'Kategorie', type: 'select', options: CATEGORY_OPTIONS, editable: true},
  {id: 'due', label: 'Nächster Meilenstein', type: 'date', editable: true},
  {id: 'focus', label: 'Im Fokus', type: 'boolean', editable: true},
])

/** The progress of the undertaking: the progress of its objectives, each counted by its weight. */
export function weightedProgress(objectives: readonly Objective[]): number {
  const weights = objectives.reduce((total, objective) => total + objective.weight, 0)
  if (weights === 0) return 0
  return objectives.reduce((total, objective) => total + objective.progress * objective.weight, 0) / weights
}

/** The open tasks of every week, oldest first, ending with today's: worked back from what was created and finished. */
export function openHistory(open: number, opened: readonly number[], done: readonly number[]): number[] {
  const points = [open]
  for (let index = opened.length - 1; index >= 0; index -= 1) points.unshift(Math.max(points[0]! - opened[index]! + done[index]!, 0))
  return points
}

/** The status an objective has after its progress changed: reached at 100 %, open at 0 %, otherwise as it was or in plan. */
export function statusAfterProgress(objective: Objective, progress: number): ObjectiveStatus {
  if (progress >= 1) return 'reached'
  if (progress <= 0) return 'open'
  return objective.status === 'reached' || objective.status === 'open' ? 'onTrack' : objective.status
}
