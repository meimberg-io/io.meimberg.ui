'use client'

// Aufgabenliste — a list page (ST-01) with a comfortable row list (AA-02):
// own rows grouped by how far their date is away, the quick choices
// "Aktuell", "Heute", "Warten" and "Alle" as shipped views, one KPI tile per
// area that sets the area filter, and creating and editing in a dialog.
//
// The page holds the tasks, since the example has no server, and which dialog
// is open. It holds nothing about the list: views, filters, search, sorting,
// grouping and density are the collection's.

import {useCallback, useMemo, useState} from 'react'
import {Badge, CollectionList, Grid, KpiTile, ListPage, Text, useCollection, useLocalStorageViews, useUiLocale, type DataTableGroupLabelContext, type UseCollectionOptions} from '../../index'
import {CONTEXT_ICONS} from '../ContextGlyph'
import {CONTEXTS} from '../contexts'
import {dueState} from '../due'
import {ExampleFrame} from '../frame'
import {TODAY} from '../today'
import {taskPageActions, taskRowActions, type TaskHandlers} from './actions'
import {tasks as initialTasks} from './data'
import {LISTS, PRIORITY_OPTIONS, getTaskId, taskFields, type Task} from './fields'
import {SegmentBar} from './SegmentBar'
import {checkTaskSave, listFor, type TaskValues} from './form'
import {TaskDialog} from './TaskDialog'
import {taskRow} from './TaskRow'
import {taskDefaults, taskViews} from './views'

/** The dialog that is open: for a new task, or for the task with this id. */
export type TaskDialogTarget = {kind: 'new'} | {kind: 'edit'; id: string}

const VIEW_TYPES = ['list']

const count = (tasks: Task[], test: (task: Task) => boolean) => tasks.filter(test).length

/** What a group of the grouping by date asks for, by the key of the group. */
const DUE_HINTS: Record<string, string> = {
  overdue: 'Der Termin ist verstrichen: erledigen oder neu planen.',
  today: 'Bis heute Abend fällig.',
  thisWeek: 'Bis Sonntag fällig.',
  nextWeek: 'In der kommenden Woche fällig.',
  later: 'Hat noch Zeit.',
}

const dueHint = ({field, key}: DataTableGroupLabelContext<Task>) => (field.id === 'due' ? DUE_HINTS[key] : undefined)

/** The urgent and the high tasks of a group, each as a small count. */
function prioritySummary({rows}: DataTableGroupLabelContext<Task>) {
  return PRIORITY_OPTIONS.slice(0, 2).map(option => {
    const tasks = count(rows, task => task.priority === option.value)
    return tasks > 0 ? (
      <Badge key={option.value} compact tone={option.tone}>
        {tasks} {option.label.toLowerCase()}
      </Badge>
    ) : null
  })
}

export interface AufgabenlisteProps {
  /** Overrides options of the collection, e.g. the snapshot kept in the address or the id its saved views are stored under. */
  options?: Partial<UseCollectionOptions<Task>>
  /** The dialog the page opens with. */
  dialog?: TaskDialogTarget
}

/** The page in the frame of the application. The frame provides language and tooltips, so the page reads them like a page of an app does. */
export function Aufgabenliste(props: AufgabenlisteProps) {
  return (
    <ExampleFrame currentPath="/aufgaben" crumbs={[{label: 'Aufgaben'}]}>
      <AufgabenlistePage {...props} />
    </ExampleFrame>
  )
}

function AufgabenlistePage({options, dialog: initialDialog}: AufgabenlisteProps) {
  const [tasks, setTasks] = useState(initialTasks)
  const locale = useUiLocale()
  const [dialog, setDialog] = useState<TaskDialogTarget | null>(initialDialog ?? null)
  const collectionId = options?.id ?? 'tasks'
  const [userViews, setUserViews] = useLocalStorageViews(collectionId)
  const collection = useCollection<Task>({
    id: collectionId,
    fields: taskFields,
    rows: tasks,
    getRowId: getTaskId,
    views: taskViews,
    userViews,
    onUserViewsChange: setUserViews,
    defaults: taskDefaults,
    viewTypes: VIEW_TYPES,
    today: TODAY,
    viewCounts: true,
    filterCounts: true,
    ...options,
  })

  const handlers = useMemo<TaskHandlers>(
    () => ({
      create: () => setDialog({kind: 'new'}),
      edit: task => setDialog({kind: 'edit', id: task.id}),
      update: (task, patch) => setTasks(current => current.map(entry => (entry.id === task.id ? {...entry, ...patch} : entry))),
      remove: task => setTasks(current => current.filter(entry => entry.id !== task.id)),
      move: (task, list) => {
        const context = LISTS.find(entry => entry.value === list)!.context
        // A task that changes its area loses the goal of the old one.
        const patch = {list, context, goal: context === task.context ? task.goal : null}
        setTasks(current => current.map(entry => (entry.id === task.id ? {...entry, ...patch} : entry)))
      },
    }),
    [],
  )
  const pageActions = useMemo(() => taskPageActions(handlers), [handlers])
  const rowActions = useCallback((task: Task) => taskRowActions(task, handlers), [handlers])
  const toggleDone = useCallback((task: Task) => handlers.update(task, {done: !task.done}), [handlers])
  const content = useMemo(
    () => ({
      list: (
        <CollectionList<Task>
          aria-label="Aufgaben"
          renderRow={task => taskRow(task, {onToggleDone: toggleDone, locale})}
          groupDescription={dueHint}
          groupSummary={prioritySummary}
        />
      ),
    }),
    [toggleDone, locale],
  )

  const editing = dialog?.kind === 'edit' ? (tasks.find(task => task.id === dialog.id) ?? null) : null
  // Stands in for a server action: it checks again and answers with data; the dialog closes once it went through.
  const save = async (values: TaskValues) => {
    const list = listFor(values, editing)
    const result = await checkTaskSave(values, list, tasks, editing?.id ?? null)
    if (!result.ok) return result
    if (editing) handlers.update(editing, {...values, list})
    else setTasks(current => [...current, {...values, list, id: `task-${current.length + 1}-new`}])
    return {ok: true as const}
  }

  // Header line and tiles count all open tasks, whatever the list is filtered by.
  const open = tasks.filter(task => !task.done)
  const tiles = CONTEXTS.map(context => {
    const own = open.filter(task => task.context === context.value)
    return (
      <KpiTile key={context.value} label={context.label} value={own.length} icon={CONTEXT_ICONS[context.value]} tone={context.tone} filter={{field: 'context', value: context.value}}>
        <SegmentBar
          segments={[
            {label: 'Dringend und hoch', count: count(own, task => task.priority === 'p1' || task.priority === 'p2'), tone: 'warning'},
            {label: 'Normal', count: count(own, task => task.priority === 'p3'), tone: 'info'},
            {label: 'Niedrig', count: count(own, task => task.priority === 'p4'), tone: 'neutral'},
          ]}
        />
      </KpiTile>
    )
  })

  return (
    <>
      <ListPage<Task>
        title="Aufgaben"
        description={
          <>
            {open.length} offen ·{' '}
            <Text as="span" variant="body-sm" tone="destructive" weight="medium">
              {count(open, task => dueState(task.due) === 'overdue')} überfällig
            </Text>{' '}
            ·{' '}
            <Text as="span" variant="body-sm" tone="warning" weight="medium">
              {count(open, task => dueState(task.due) === 'today')} heute
            </Text>{' '}
            · alle Bereiche
          </>
        }
        actions={pageActions}
        collection={collection}
        intro={
          <Grid columns={{base: 2, lg: 4}} gap="md">
            {tiles}
          </Grid>
        }
        content={content}
        rowActions={rowActions}
        onRowOpen={handlers.edit}
        searchPlaceholder="Aufgaben durchsuchen"
      />
      {dialog !== null && <TaskDialog key={dialog.kind === 'edit' ? dialog.id : 'new'} task={editing} onSave={save} handlers={handlers} onClose={() => setDialog(null)} />}
    </>
  )
}
