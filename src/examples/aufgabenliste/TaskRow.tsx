'use client'

// One task as a row: a round checkbox for "done" in the tone of the
// priority, the title with markers for a note and for waiting, one line of
// description as plain text, then date, list and area. What a task looks like is the
// application's (R-30); the frame around the row (menu, context menu, focus,
// grouping) is the list's.

import {useId} from 'react'
import {Badge, Checkbox, Text, cn, formatDateValue, formatFieldText, getFieldTone, useUiLocale} from '../../index'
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

export interface TaskRowProps {
  task: Task
  onToggleDone: (task: Task) => void
  /** Shows the mark of the area at the end. Default true; a list of one area leaves it out. */
  showContext?: boolean
}

export function TaskRow({task, onToggleDone, showContext = true}: TaskRowProps) {
  const priority = PRIORITY_OPTIONS.find(option => option.value === task.priority)
  const list = LISTS.find(entry => entry.value === task.list)
  const locale = useUiLocale()
  const priorityId = useId()
  return (
    // The row is a container: what it shows beside the title follows its own width, not that of the screen.
    <div className="@container min-w-0">
      <div className="flex min-w-0 items-start gap-3 py-1 @md:items-center">
        {/* The first line of a narrow row is as high as the title, so the box stands beside it. */}
        <span className="flex h-6 shrink-0 items-center @md:h-auto">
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

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-start gap-2 @md:items-center">
            {/* A narrow row gives the title its whole first line and lets it break once; a wide row keeps it on one line. */}
            <Text as="span" weight="medium" className={cn('line-clamp-2 min-w-0 break-words @md:line-clamp-1', task.done && 'text-muted-foreground line-through')}>
              {task.title}
            </Text>
            {task.note !== '' && <StickyNote role="img" aria-label="Mit Notiz" className="mt-1 size-3.5 shrink-0 text-muted-foreground @md:mt-0" />}
            {task.waiting && (
              <Badge tone="warning" iconOnly leading={<Hourglass className="size-3" />} className="shrink-0">
                Wartet
              </Badge>
            )}
          </div>
          {task.description !== '' && (
            <Text variant="caption" tone="neutral" truncate>
              {formatFieldText(DESCRIPTION_FIELD, task.description, {locale})}
            </Text>
          )}
          {/* On a narrow row date and list stand under the title. */}
          <div className="mt-0.5 flex min-w-0 items-center gap-3 @md:hidden">
            <DueMark task={task} className="inline-flex shrink-0" />
            <Text as="span" variant="caption" tone="neutral" truncate>
              {list?.label}
            </Text>
          </div>
        </div>

        {/* Fixed widths, so date and list of all rows stand in columns. */}
        <DueMark task={task} className="hidden w-24 shrink-0 justify-end @md:flex" />
        <Text as="span" variant="caption" tone="neutral" truncate className="hidden w-32 shrink-0 text-right @xl:block">
          {list?.label}
        </Text>
        {showContext && <ContextGlyph context={task.context} className="hidden @md:inline-flex" />}
      </div>
    </div>
  )
}
