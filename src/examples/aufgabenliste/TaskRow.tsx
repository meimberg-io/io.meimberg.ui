'use client'

// One task as the parts of a row: a round checkbox for "done" in the tone of
// the priority, the title with markers for a note and for waiting, one line of
// description as plain text, then date, list and area as meta. What a task
// shows is the application's (R-30); how the parts stand, by the width of the
// row, and the frame around it (menu, context menu, focus, grouping) are the
// list's.

import {useId} from 'react'
import {Badge, Checkbox, Text, cn, formatDateValue, formatFieldText, getFieldTone, useUiLocale, type RowParts} from '../../index'
import {Clock, Hourglass, StickyNote} from '../../particles/icons'
import {ContextGlyph} from '../ContextGlyph'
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

/** The date of a task with its tone; nothing for a task without a date. */
function DueMark({task, className}: {task: Task; className?: string}) {
  const locale = useUiLocale()
  return (
    <Text as="span" variant="caption" tone={getFieldTone(DUE_FIELD, task.due, task) ?? 'neutral'} numeric className={cn('items-center gap-1', className)}>
      {task.due !== null && (
        <>
          <Clock aria-hidden className="size-3" />
          {dueText(task.due, locale)}
        </>
      )}
    </Text>
  )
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
  /** Shows the mark of the area at the end. Default true; a list of one area leaves it out. */
  showContext?: boolean
}

export function taskRow(task: Task, {onToggleDone, showContext = true}: TaskRowOptions): RowParts {
  const list = LISTS.find(entry => entry.value === task.list)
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
    meta: (
      <>
        {/* Fixed widths in a wide row, so date and list of all rows stand in columns. */}
        <DueMark task={task} className="inline-flex @md/entry:w-24 @md/entry:justify-end" />
        <span className="truncate @md/entry:w-32 @md/entry:text-right">{list?.label}</span>
        {showContext && <ContextGlyph context={task.context} />}
      </>
    ),
  }
}
