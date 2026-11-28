'use client'

// One task as a row: a done toggle, the title with markers for a note and for
// waiting, then priority, list, context and date.
// What a task looks like is the application's (R-30); the frame around the
// row (menu, context menu, focus, grouping) is the list's.

import {Badge, IconButton, Text, cn, formatDateValue, useUiLocale} from '../../index'
import {Check, Hourglass, StickyNote} from '../../particles/icons'
import {daysUntil} from '../due'
import {CONTEXT_OPTIONS, LISTS, PRIORITY_OPTIONS, type Task} from './fields'

/** The date in words while it is near, as a date otherwise. */
function dueText(due: string, locale: string): string {
  const days = daysUntil(due) ?? 0
  if (days === 0) return 'Heute'
  if (days === 1) return 'Morgen'
  if (days === -1) return 'Gestern'
  if (days < 0 && days >= -14) return `Seit ${-days} Tagen`
  if (days > 1 && days <= 6) return `In ${days} Tagen`
  return formatDateValue(due, locale)
}

function dueTone(task: Task): 'destructive' | 'warning' | 'neutral' {
  const days = daysUntil(task.due)
  if (task.done || days === null || days > 0) return 'neutral'
  return days < 0 ? 'destructive' : 'warning'
}

export interface TaskRowProps {
  task: Task
  onToggleDone: (task: Task) => void
}

export function TaskRow({task, onToggleDone}: TaskRowProps) {
  const locale = useUiLocale()
  const priority = PRIORITY_OPTIONS.find(option => option.value === task.priority)
  const context = CONTEXT_OPTIONS.find(option => option.value === task.context)
  const list = LISTS.find(entry => entry.value === task.list)
  return (
    <div className="flex min-w-0 items-center gap-3 py-1">
      <IconButton
        variant="outline"
        shape="circle"
        size="xs"
        tone="success"
        pressed={task.done}
        aria-label={task.done ? 'Wieder öffnen' : 'Erledigen'}
        onClick={() => onToggleDone(task)}
      >
        <Check className={cn(!task.done && 'opacity-0')} />
      </IconButton>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <Text as="span" weight="medium" truncate className={cn(task.done && 'text-muted-foreground line-through')}>
            {task.title}
          </Text>
          {task.note !== '' && <StickyNote role="img" aria-label="Mit Notiz" className="size-3.5 shrink-0 text-muted-foreground" />}
          {task.waiting && (
            <Badge tone="warning" leading={<Hourglass className="size-3" />}>
              Wartet
            </Badge>
          )}
        </div>
        {task.description !== '' && (
          <Text variant="caption" tone="neutral" truncate>
            {task.description}
          </Text>
        )}
      </div>

      {/* Fixed widths, so the markers of all rows stand in columns. */}
      <span className="hidden w-20 shrink-0 justify-end sm:flex">
        <Badge tone={priority?.tone} variant="outline">
          {priority?.label}
        </Badge>
      </span>
      <Text as="span" variant="caption" tone="neutral" truncate className="hidden w-32 shrink-0 text-right lg:block">
        {list?.label}
      </Text>
      <span className="hidden w-28 shrink-0 md:flex">
        <Badge tone={context?.tone}>{context?.label}</Badge>
      </span>
      <Text as="span" variant="caption" tone={dueTone(task)} numeric className="w-24 shrink-0 text-right">
        {task.due === null ? '–' : dueText(task.due, locale)}
      </Text>
    </div>
  )
}
