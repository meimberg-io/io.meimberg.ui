'use client'

// One panel of the overview: a card with a heading, an optional line under it
// and a link, and the tasks as rows. The panel is a collection of its own
// (R-20), so its rows sort and group like those of the task list.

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
} from '../../index'
import {getTaskId, taskFields, type Task} from '../aufgabenliste/fields'
import {TaskRow} from '../aufgabenliste/TaskRow'
import {StaticLink} from '../frame'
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

export function TaskPanel({id, title, description, tasks, fields = taskFields, defaults = panelDefaults, density, allHref, empty, onToggleDone}: TaskPanelProps) {
  const start = useMemo(() => (density === undefined ? defaults : {...defaults, density}), [defaults, density])
  const collection = useCollection<Task>({id, fields, rows: tasks, getRowId: getTaskId, defaults: start, viewTypes: VIEW_TYPES, today: TODAY})
  const dateLocale = useDateLocale()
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
    <CollectionSection<Task> framed title={title} description={description} actions={actions} linkComponent={StaticLink} collection={collection} headingLevel={2} footer={false}>
      <CollectionList<Task>
        aria-label={title}
        renderRow={task => <TaskRow task={task} onToggleDone={onToggleDone} showContext={false} />}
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
