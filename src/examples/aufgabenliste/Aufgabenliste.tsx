'use client'

// Aufgabenliste — a list page (ST-01) with a comfortable row list (AA-02):
// own rows grouped by how far their date is away, the quick choices
// "Aktuell", "Heute", "Warten", "Alle" and "Erledigt" as shipped views, one KPI tile per
// area that sets the area filter, and creating and editing in a dialog. The
// fields say what priority, due date, area and "done" mean; the list, the
// group heads and the toolbar derive their look from that. A task is ticked
// off through its row's form, which saves the field "done".
//
// The page holds the tasks, since the example has no server, and which dialog
// is open. It holds nothing about the list: views, filters, search, sorting,
// grouping and density are the collection's.

import {useCallback, useMemo, useState} from 'react'
import {CollectionList, ContextTile, Grid, KpiTile, ListPage, useCollection, useLocalStorageViews, type RowFormSpec, type UseCollectionOptions} from '../../index'
import {CONTEXTS} from '../contexts'
import {dueState} from '../due'
import {ExampleFrame} from '../frame'
import {TODAY} from '../today'
import {taskPageActions, taskRowActions, type TaskHandlers} from './actions'
import {tasks as initialTasks} from './data'
import {LISTS, getTaskId, taskFields, type Task} from './fields'
import {SegmentBar} from './SegmentBar'
import {checkTaskSave, listFor, type TaskValues} from './form'
import {TaskDialog} from './TaskDialog'
import {taskRow} from './TaskRow'
import {taskDefaults, taskViews} from './views'

/** The dialog that is open: for a new task, or for the task with this id. */
export type TaskDialogTarget = {kind: 'new'} | {kind: 'edit'; id: string}

const VIEW_TYPES = ['list']

const count = (tasks: Task[], test: (task: Task) => boolean) => tasks.filter(test).length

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
  // A row saves the field it changes, the circle that ticks a task off among them.
  const rowForm = useMemo<RowFormSpec<Task>>(
    () => ({
      save: (task, {name, value}) => {
        handlers.update(task, {[name]: value})
        return {ok: true}
      },
    }),
    [handlers],
  )
  const content = useMemo(() => ({list: <CollectionList<Task> aria-label="Aufgaben" renderRow={taskRow} rowForm={rowForm} />}), [rowForm])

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
      <KpiTile
        key={context.value}
        label={context.label}
        value={own.length}
        accent={<ContextTile tint={context.tint} label={context.label} initials={context.initials} decorative className="size-5" />}
        filter={{field: 'context', value: context.value}}
      >
        <SegmentBar
          segments={[
            {label: 'Dringend', count: count(own, task => task.priority === 'p1'), pressure: 1},
            {label: 'Hoch', count: count(own, task => task.priority === 'p2'), pressure: 2},
            {label: 'Normal', count: count(own, task => task.priority === 'p3'), pressure: 3},
            {label: 'Niedrig', count: count(own, task => task.priority === 'p4'), pressure: 4},
          ]}
        />
      </KpiTile>
    )
  })

  return (
    <>
      <ListPage<Task>
        title="Aufgaben"
        // The pinned quick filters reach every filter that matters here; no generic filter menu.
        filterMenu={false}
        description={
          <>
            {open.length} offen ·{' '}
            <span className="font-semibold text-pressure-1-text">{count(open, task => dueState(task.due) === 'overdue')} überfällig</span> ·{' '}
            <span className="font-semibold text-pressure-2-text">{count(open, task => dueState(task.due) === 'today')} heute</span> · alle Kontexte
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
