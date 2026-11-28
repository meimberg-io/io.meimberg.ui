'use client'

// Aufgabenliste — a list page (ST-01) with a comfortable row list (AA-02):
// own rows, grouped, the shortcuts "Aktuell", "Heute", "Warten" and "Alle" as
// shipped views, one KPI tile per context that sets the context filter, and
// creating and editing in a dialog.
//
// The page holds the tasks, since the example has no server, and which dialog
// is open. It holds nothing about the list: views, filters, search, sorting,
// grouping and density are the collection's.

import {useCallback, useMemo, useState} from 'react'
import {CollectionList, Grid, KpiTile, ListPage, useCollection, useLocalStorageViews, type UseCollectionOptions} from '../../index'
import {BriefcaseBusiness, Handshake, Landmark, Users} from '../../particles/icons'
import {dueBucket} from '../due'
import {ExampleFrame} from '../frame'
import {TODAY} from '../today'
import {taskPageActions, taskRowActions, type TaskHandlers} from './actions'
import {tasks as initialTasks} from './data'
import {CONTEXT_OPTIONS, getTaskId, taskFields, type Task, type TaskContext} from './fields'
import {TaskDialog, type TaskDraft} from './TaskDialog'
import {TaskRow} from './TaskRow'
import {taskDefaults, taskViews} from './views'

const CONTEXT_ICONS = {clients: BriefcaseBusiness, sales: Handshake, office: Landmark, team: Users} as const

/** The dialog that is open: for a new task, or for the task with this id. */
export type TaskDialogTarget = {kind: 'new'} | {kind: 'edit'; id: string}

const VIEW_TYPES = ['list']

export interface AufgabenlisteProps {
  /** Overrides options of the collection, e.g. the snapshot kept in the address or the id its saved views are stored under. */
  options?: Partial<UseCollectionOptions<Task>>
  /** The dialog the page opens with. */
  dialog?: TaskDialogTarget
}

export function Aufgabenliste({options, dialog: initialDialog}: AufgabenlisteProps) {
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
    ...options,
  })

  const handlers = useMemo<TaskHandlers>(
    () => ({
      create: () => setDialog({kind: 'new'}),
      edit: task => setDialog({kind: 'edit', id: task.id}),
      update: (task, patch) => setTasks(current => current.map(entry => (entry.id === task.id ? {...entry, ...patch} : entry))),
      remove: task => setTasks(current => current.filter(entry => entry.id !== task.id)),
    }),
    [],
  )
  const pageActions = useMemo(() => taskPageActions(handlers), [handlers])
  const rowActions = useCallback((task: Task) => taskRowActions(task, handlers), [handlers])
  const toggleDone = useCallback((task: Task) => handlers.update(task, {done: !task.done}), [handlers])
  const content = useMemo(
    () => ({
      list: <CollectionList<Task> aria-label="Aufgaben" renderRow={task => <TaskRow task={task} onToggleDone={toggleDone} />} />,
    }),
    [toggleDone],
  )

  const editing = dialog?.kind === 'edit' ? (tasks.find(task => task.id === dialog.id) ?? null) : null
  const save = (draft: TaskDraft) => {
    if (editing) handlers.update(editing, draft)
    else setTasks(current => [...current, {...draft, id: `task-${current.length + 1}-new`, done: false}])
    setDialog(null)
  }

  // The tiles count all open tasks of a context, whatever the list is filtered by.
  const open = tasks.filter(task => !task.done)
  const tiles = CONTEXT_OPTIONS.map(context => {
    const own = open.filter(task => task.context === context.value)
    const overdue = own.filter(task => dueBucket(task.due) === 'overdue').length
    return (
      <KpiTile
        key={context.value}
        label={context.label}
        value={own.length}
        sublabel={overdue > 0 ? `${overdue} überfällig` : 'offen'}
        icon={CONTEXT_ICONS[context.value as TaskContext]}
        tone={overdue > 0 ? 'destructive' : 'neutral'}
        filter={{field: 'context', value: context.value}}
      />
    )
  })

  return (
    <ExampleFrame currentPath="/aufgaben" crumbs={[{label: 'Aufgaben'}]}>
      <ListPage<Task>
        title="Aufgaben"
        description="Was ansteht, nach Fälligkeit."
        actions={pageActions}
        collection={collection}
        intro={
          <Grid gap="md" className="grid-cols-2 lg:grid-cols-4">
            {tiles}
          </Grid>
        }
        content={content}
        rowActions={rowActions}
        onRowOpen={handlers.edit}
        searchPlaceholder="Aufgaben durchsuchen"
      />
      {dialog !== null && <TaskDialog key={dialog.kind === 'edit' ? dialog.id : 'new'} task={editing} onSave={save} onClose={() => setDialog(null)} />}
    </ExampleFrame>
  )
}
