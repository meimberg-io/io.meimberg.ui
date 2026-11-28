// The actions of the task list as data: page header, row menu and context
// menu render them from here. An action changes the tasks through the
// handlers the page passes in.

import {toast} from '../../index'
import type {Action, RowActions} from '../../index'
import {AddIcon, CalendarClock, DeleteIcon, EditIcon, Hourglass, RefreshCw} from '../../particles/icons'
import {dayFromToday} from '../today'
import type {Task} from './fields'

/** What the actions change; the page owns the tasks and the dialog. */
export interface TaskHandlers {
  create: () => void
  edit: (task: Task) => void
  update: (task: Task, patch: Partial<Task>) => void
  remove: (task: Task) => void
}

export function taskPageActions(handlers: TaskHandlers): Action[] {
  return [
    {id: 'create', label: 'Neue Aufgabe', icon: AddIcon, shortcut: 'c', run: handlers.create},
    {id: 'refresh', label: 'Aktualisieren', icon: RefreshCw, run: () => void toast.success('Die Listen sind auf dem neuesten Stand.')},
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
        run: () => {
          handlers.remove(task)
          toast.success('Aufgabe gelöscht.')
        },
      },
    ],
  }
}
