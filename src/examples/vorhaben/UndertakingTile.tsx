'use client'

// One undertaking as the parts of a tile: the mark of its area as the leading
// square, the title, status and category under it; the description, the open
// tasks by priority with the curve of its progress, and the progress as a bar
// in the body; goals, lists and due date in the footer. What an undertaking
// shows is the application's (R-30); the anatomy of the tile, its menu, focus
// and grouping are the grid's.

import {Badge, PercentBar, Sparkline, Text, formatDateValue, formatPercent, useUiLocale, type MetaItem, type TileParts} from '../../index'
import {CalendarDays, ListChecks, Target} from '../../particles/icons'
import {ContextGlyph} from '../ContextGlyph'
import {CATEGORY_OPTIONS, STATUS_OPTIONS, type TaskCounts, type Undertaking} from './fields'

const PRIORITIES: {key: keyof TaskCounts; label: string; tone: 'destructive' | 'warning' | 'info' | 'neutral'}[] = [
  {key: 'urgent', label: 'Dringend', tone: 'destructive'},
  {key: 'high', label: 'Hoch', tone: 'warning'},
  {key: 'normal', label: 'Normal', tone: 'info'},
  {key: 'low', label: 'Niedrig', tone: 'neutral'},
]

/** The open tasks as entries of a meta row, one count per priority; a priority without tasks stays pale. */
export function taskCountItems(tasks: TaskCounts): MetaItem[] {
  return PRIORITIES.map(priority => ({
    kind: 'count',
    id: priority.key,
    count: tasks[priority.key],
    label: priority.label,
    tone: tasks[priority.key] > 0 ? priority.tone : 'neutral',
    solid: tasks[priority.key] > 0,
  }))
}

/** The open tasks as one count per priority; a priority without tasks stays pale. */
export function TaskDots({tasks}: {tasks: TaskCounts}) {
  return (
    <span className="flex items-center gap-1">
      {PRIORITIES.map(priority => (
        <Badge key={priority.key} compact tone={tasks[priority.key] > 0 ? priority.tone : 'neutral'} variant={tasks[priority.key] > 0 ? 'solid' : 'soft'} title={priority.label}>
          <span className="sr-only">{priority.label}: </span>
          {tasks[priority.key]}
        </Badge>
      ))}
    </span>
  )
}

function Progress({undertaking}: {undertaking: Undertaking}) {
  const locale = useUiLocale()
  return (
    <PercentBar share={undertaking.progress} label="Fortschritt">
      {formatPercent(undertaking.progress, {locale})}
    </PercentBar>
  )
}

function DueOn({due}: {due: string}) {
  const locale = useUiLocale()
  return (
    <span className="inline-flex items-center gap-1">
      <CalendarDays aria-hidden className="size-3" />
      {formatDateValue(due, locale)}
    </span>
  )
}

export interface UndertakingTileOptions {
  /** Shows the mark of the area as the leading square. Default true; a list of one area leaves it out. */
  showContext?: boolean
  /** Shows the description in the body. Default true. */
  showDescription?: boolean
}

export function undertakingTile(undertaking: Undertaking, {showContext = true, showDescription = true}: UndertakingTileOptions = {}): TileParts {
  const status = STATUS_OPTIONS.find(option => option.value === undertaking.status)
  const category = CATEGORY_OPTIONS.find(option => option.value === undertaking.category)
  return {
    leading: showContext ? <ContextGlyph context={undertaking.context} size="lg" className="size-full" /> : undefined,
    title: undertaking.title,
    meta: [
      {kind: 'badge', label: status?.label ?? undertaking.status, tone: status?.tone, dot: true},
      {kind: 'badge', label: category?.label ?? undertaking.category, outline: true},
    ],
    body: (
      <>
        {showDescription && undertaking.description !== '' && (
          <Text variant="body-sm" tone="neutral" className="line-clamp-2">
            {undertaking.description}
          </Text>
        )}
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <TaskDots tasks={undertaking.tasks} />
            <Text as="span" variant="caption" tone="neutral">
              Aufgaben
            </Text>
          </span>
          <Sparkline values={undertaking.trend} width={72} height={20} fill={false} aria-hidden className="shrink-0 text-muted-foreground" />
        </div>
        <Progress undertaking={undertaking} />
      </>
    ),
    footer: (
      <>
        <span className="inline-flex items-center gap-1">
          <Target aria-hidden className="size-3" />
          {undertaking.goals} Ziele
        </span>
        <span className="inline-flex items-center gap-1">
          <ListChecks aria-hidden className="size-3" />
          {undertaking.lists} Listen
        </span>
        {undertaking.due !== null && <DueOn due={undertaking.due} />}
      </>
    ),
  }
}
