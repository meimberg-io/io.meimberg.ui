'use client'

// One panel of the overview: a card with a heading, an optional line under it
// and a link, and the tasks as rows. The panel is a collection of its own
// (R-20), so its rows sort and group like those of the task list and lead
// with the same circle, which ticks a task off. The overview shows one area at
// a time: its panels leave out the tile of the area.

import {format, parseISO} from 'date-fns'
import {useCallback, useMemo} from 'react'
import {
  CollectionList,
  CollectionSection,
  Text,
  useCollection,
  useDateLocale,
  type Action,
  type CollectionDensity,
  type CollectionState,
  type DataTableGroupLabelContext,
  type FieldDefinition,
  type RowFormSpec,
} from '../../index'
import {getTaskId, taskFields, type Task} from '../aufgabenliste/fields'
import {taskRow} from '../aufgabenliste/TaskRow'
import {TODAY} from '../today'
import {panelDefaults} from './fields'

const VIEW_TYPES = ['list']

export interface TaskPanelProps {
  /** Id of the collection of the panel. */
  id: string
  title: string
  /** One line under the title. */
  description?: string
  tasks: Task[]
  /** Default: the fields of the task list. */
  fields?: FieldDefinition<Task>[]
  /** The state the panel shows; default: no grouping, the most urgent task first. */
  defaults?: Partial<CollectionState>
  /** Replaces the density of `defaults`. */
  density?: CollectionDensity
  /** Where "Alle anzeigen" leads; without it the panel has no link. */
  allHref?: string
  /** What the panel says when it has no task. */
  empty: string
  onToggleDone: (task: Task) => void
}

/** The fields of a panel: the area stays a field, without the role that shows its tile in every row. */
const withoutContextRole = (fields: FieldDefinition<Task>[]) =>
  fields.map(field => (field.id === 'context' && field.type === 'select' ? {...field, role: undefined} : field))

export function TaskPanel({id, title, description, tasks, fields = taskFields, defaults = panelDefaults, density, allHref, empty, onToggleDone}: TaskPanelProps) {
  const start = useMemo(() => (density === undefined ? defaults : {...defaults, density}), [defaults, density])
  const panelFields = useMemo(() => withoutContextRole(fields), [fields])
  const collection = useCollection<Task>({id, fields: panelFields, rows: tasks, getRowId: getTaskId, defaults: start, viewTypes: VIEW_TYPES, today: TODAY})
  const dateLocale = useDateLocale()
  // The circle of a row ticks the task off: the only field a row of a panel saves.
  const rowForm = useMemo<RowFormSpec<Task>>(
    () => ({
      save: task => {
        onToggleDone(task)
        return {ok: true}
      },
    }),
    [onToggleDone],
  )
  // A group of one day says which weekday it is.
  const weekday = useCallback(
    ({field, rows}: DataTableGroupLabelContext<Task>) => {
      const due = field.id === 'due' ? rows[0]?.due : null
      return due == null ? undefined : format(parseISO(due), 'EEEE', {locale: dateLocale})
    },
    [dateLocale],
  )
  const actions: Action[] = allHref === undefined ? [] : [{id: 'all', label: 'Alle anzeigen', href: allHref, link: true}]
  return (
    <CollectionSection<Task> framed title={title} description={description} actions={actions} collection={collection} headingLevel={2} footer={false}>
      <CollectionList<Task>
        aria-label={title}
        renderRow={taskRow}
        rowForm={rowForm}
        groupDescription={weekday}
        empty={
          <Text variant="body-sm" tone="neutral" className="px-4 py-6 text-center">
            {empty}
          </Text>
        }
      />
    </CollectionSection>
  )
}
