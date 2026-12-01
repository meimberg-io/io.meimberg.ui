// The actions of the task list as data: page header, row menu and context
// menu render them from here. An action changes the tasks through the
// handlers the page passes in.

import {z} from 'zod'
import {actionInput, defineFields, toast} from '../../index'
import type {Action, RowActions} from '../../index'
import {AddIcon, CalendarClock, DeleteIcon, EditIcon, FolderInput, Hourglass, RefreshCw} from '../../particles/icons'
import {CONTEXTS, contextField, type ContextId} from '../contexts'
import {dayFromToday} from '../today'
import {LISTS, type Task} from './fields'

/** What the actions change; the page owns the tasks and the dialog. */
export interface TaskHandlers {
  create: () => void
  edit: (task: Task) => void
  update: (task: Task, patch: Partial<Task>) => void
  remove: (task: Task) => void
  /** Moves the task into the list, and with it into the area of the list. */
  move: (task: Task, list: string) => void
}

interface MoveValues {
  context: ContextId
  list: string | null
}

const moveFields = defineFields<MoveValues>([
  {...contextField<MoveValues>(), label: 'Kontext'},
  {
    id: 'list',
    label: 'Bucket',
    type: 'select',
    options: LISTS.map(({value, label}) => ({value, label})),
    dependsOn: 'context',
    optionsFor: ({context}) => LISTS.filter(list => list.context === context).map(({value, label}) => ({value, label})),
  },
])

const moveSchema = z.object({
  context: z.enum(CONTEXTS.map(context => context.value) as [ContextId, ...ContextId[]]),
  list: z.string({error: 'Wähle einen Bucket.'}).min(1, 'Wähle einen Bucket.'),
})

/**
 * The side action of the task dialog: moves the task into another list, of its area or of another one, and saves
 * the move on its own. `blocked` is the reason it waits, e.g. changes in the dialog that are not saved yet.
 */
export function taskMoveAction(task: Task, handlers: TaskHandlers, blocked?: string): Action {
  return {
    id: 'move',
    label: 'In Bucket verschieben',
    icon: FolderInput,
    disabled: blocked,
    input: actionInput<MoveValues, z.output<typeof moveSchema>>({
      title: 'In Bucket verschieben',
      description: 'Ändert sich der Kontext, verliert die Aufgabe ihr Ziel.',
      submitLabel: 'Verschieben',
      fields: moveFields,
      schema: moveSchema,
      defaultValues: () => ({context: task.context, list: task.list}),
      submit: ({list}) => {
        if (list === task.list) return {ok: false, fieldErrors: {list: ['Die Aufgabe steht schon in diesem Bucket.']}}
        handlers.move(task, list)
        toast.success(`In „${LISTS.find(entry => entry.value === list)?.label}" verschoben.`)
        return {ok: true}
      },
    }),
  }
}

export function taskPageActions(handlers: TaskHandlers): Action[] {
  return [
    {id: 'create', label: 'Neue Aufgabe', icon: AddIcon, create: true, run: handlers.create},
    {id: 'refresh', label: 'Aktualisieren', icon: RefreshCw, run: () => void toast.success('Die Buckets sind auf dem neuesten Stand.')},
  ]
}

/** The menu of a task (R-12). The one direct control of a row is its done toggle, which the row brings itself. */
export function taskRowActions(task: Task, handlers: TaskHandlers): RowActions {
  return {
    menu: [
      {id: 'edit', label: 'Bearbeiten', icon: EditIcon, run: () => handlers.edit(task)},
      {
        id: 'tomorrow',
        label: 'Auf morgen verschieben',
        icon: CalendarClock,
        hidden: task.done,
        run: () => {
          handlers.update(task, {due: dayFromToday(1)})
          toast.success('Auf morgen verschoben.')
        },
      },
      {
        id: 'waiting',
        label: task.waiting ? 'Wartet nicht mehr' : 'Wartet auf Antwort',
        icon: Hourglass,
        hidden: task.done,
        run: () => handlers.update(task, {waiting: !task.waiting}),
      },
      {
        id: 'delete',
        label: 'Löschen',
        icon: DeleteIcon,
        tone: 'destructive',
        confirm: {title: 'Aufgabe löschen?', description: `„${task.title}" ist danach nicht mehr da.`},
        run: () => {
          handlers.remove(task)
          toast.success('Aufgabe gelöscht.')
        },
      },
    ],
  }
}
