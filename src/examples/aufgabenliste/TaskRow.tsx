'use client'

// One task as the parts of a row: a round checkbox for "done" in the tone of
// the priority, the title with markers for a note and for waiting, one line of
// description as plain text, then date, list and area as meta. What a task
// shows is the application's (R-30); how the parts stand, by the width of the
// row, and the frame around it (menu, context menu, focus, grouping) are the
// list's.

import {useId} from 'react'
import {Badge, Checkbox, cn, formatDateValue, formatFieldText, getFieldTone, useUiLocale, type RowParts} from '../../index'
import {Clock, Hourglass, StickyNote} from '../../particles/icons'
import {CONTEXT_ICONS, contextOf} from '../contexts'
import {daysUntil} from '../due'
import {LISTS, PRIORITY_OPTIONS, taskFields, type Task} from './fields'

const DUE_FIELD = taskFields.find(field => field.id === 'due')!
const DESCRIPTION_FIELD = taskFields.find(field => field.id === 'description')!

/** The date in words while it is near, as a date otherwise. */
function dueText(due: string, locale: string): string {
  const days = daysUntil(due) ?? 0
  if (days === 0) return 'heute'
  if (days === 1) return 'morgen'
  if (days === -1) return 'gestern'
  if (days < 0 && days >= -14) return `seit ${-days} Tagen`
  if (days > 1 && days <= 6) return `in ${days} Tagen`
  return formatDateValue(due, locale)
}


/** The round checkbox for "done", in the tone of the priority, which it names to assistive technology. */
function DoneBox({task, onToggleDone}: {task: Task; onToggleDone: (task: Task) => void}) {
  const priority = PRIORITY_OPTIONS.find(option => option.value === task.priority)
  const priorityId = useId()
  return (
    <span className="flex h-6 items-center">
      <Checkbox
        shape="round"
        tone={priority?.tone}
        checked={task.done}
        onChange={() => onToggleDone(task)}
        aria-label={`Erledigt: ${task.title}`}
        aria-describedby={priority === undefined ? undefined : priorityId}
      />
      {priority !== undefined && (
        <span id={priorityId} hidden>
          {`Priorität: ${priority.label}`}
        </span>
      )}
    </span>
  )
}

function Description({task}: {task: Task}) {
  const locale = useUiLocale()
  return <>{formatFieldText(DESCRIPTION_FIELD, task.description, {locale})}</>
}

export interface TaskRowOptions {
  onToggleDone: (task: Task) => void
  /** The locale the date is written in, where it is not near enough for words. */
  locale: string
  /** Shows the mark of the area at the end. Default true; a list of one area leaves it out. */
  showContext?: boolean
}

export function taskRow(task: Task, {onToggleDone, locale, showContext = true}: TaskRowOptions): RowParts {
  const list = LISTS.find(entry => entry.value === task.list)
  const context = contextOf(task.context)
  return {
    leading: <DoneBox task={task} onToggleDone={onToggleDone} />,
    title: (
      <>
        <span className={cn(task.done && 'text-muted-foreground line-through')}>{task.title}</span>
        {task.note !== '' && <StickyNote role="img" aria-label="Mit Notiz" className="ml-1.5 inline size-3.5 align-[-2px] text-muted-foreground" />}
        {task.waiting && (
          <Badge tone="warning" iconOnly leading={<Hourglass className="size-3" />} className="ml-1.5 align-middle">
            Wartet
          </Badge>
        )}
      </>
    ),
    description: task.description === '' ? undefined : <Description task={task} />,
    // Fixed widths in a wide row, so date and list of all rows stand in columns.
    meta: [
      task.due === null
        ? {kind: 'text', text: '', width: 'sm'}
        : {kind: 'text', text: dueText(task.due, locale), icon: Clock, tone: getFieldTone(DUE_FIELD, task.due, task), width: 'sm', align: 'end'},
      list !== undefined && {kind: 'text', text: list.label, width: 'md', align: 'end'},
      showContext && {kind: 'mark', label: context.label, icon: CONTEXT_ICONS[task.context], tone: context.tone},
    ],
  }
}
