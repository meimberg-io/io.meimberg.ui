'use client'

// One undertaking as a tile: status and category, the mark of its area, the
// title, an optional description, the open tasks by priority, the curve of
// its progress, the progress as a bar and a line of counts. What an
// undertaking looks like is the application's (R-30); the frame of the tile
// (menu, focus, grouping) is the grid's.

import {Badge, BadgeDot, Heading, Sparkline, Text, formatDateValue, formatPercent, useUiLocale} from '../../index'
import {CalendarDays, ListChecks, Target} from '../../particles/icons'
import {Progress} from '../../ui/progress'
import {ContextGlyph} from '../ContextGlyph'
import {CATEGORY_OPTIONS, STATUS_OPTIONS, type TaskCounts, type Undertaking} from './fields'

const PRIORITIES: {key: keyof TaskCounts; label: string; tone: 'destructive' | 'warning' | 'info' | 'neutral'}[] = [
  {key: 'urgent', label: 'Dringend', tone: 'destructive'},
  {key: 'high', label: 'Hoch', tone: 'warning'},
  {key: 'normal', label: 'Normal', tone: 'info'},
  {key: 'low', label: 'Niedrig', tone: 'neutral'},
]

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

export interface UndertakingTileProps {
  undertaking: Undertaking
  /** Shows the mark of the area. Default true; a list of one area leaves it out. */
  showContext?: boolean
  /** Shows the description under the title. Default true. */
  showDescription?: boolean
  /** The element of the title: `h4` under a group heading of the grid, which is an `h3`. Default `h3`. */
  titleAs?: 'h3' | 'h4'
}

export function UndertakingTile({undertaking, showContext = true, showDescription = true, titleAs = 'h3'}: UndertakingTileProps) {
  const locale = useUiLocale()
  const status = STATUS_OPTIONS.find(option => option.value === undertaking.status)
  const category = CATEGORY_OPTIONS.find(option => option.value === undertaking.category)
  const progress = formatPercent(undertaking.progress, {locale})
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <span className="flex min-w-0 flex-wrap items-center gap-1.5">
          <Badge tone={status?.tone} leading={<BadgeDot />}>
            {status?.label}
          </Badge>
          <Badge variant="outline">{category?.label}</Badge>
        </span>
        {showContext && <ContextGlyph context={undertaking.context} />}
      </div>

      <div className="flex flex-col gap-1">
        <Heading level={3} as={titleAs}>
          {undertaking.title}
        </Heading>
        {showDescription && undertaking.description !== '' && (
          <Text variant="body-sm" tone="neutral" className="line-clamp-2">
            {undertaking.description}
          </Text>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2">
          <TaskDots tasks={undertaking.tasks} />
          <Text as="span" variant="caption" tone="neutral">
            Aufgaben
          </Text>
        </span>
        <Sparkline values={undertaking.trend} width={72} height={20} fill={false} aria-hidden className="shrink-0 text-muted-foreground" />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <Text as="span" variant="caption" tone="neutral" weight="medium" className="uppercase tracking-wide">
            Fortschritt
          </Text>
          <Text as="span" variant="body-sm" weight="semibold" numeric>
            {progress}
          </Text>
        </div>
        <Progress value={undertaking.progress * 100} aria-label={`Fortschritt ${progress}`} className="h-1.5" />
      </div>

      <Text as="div" variant="caption" tone="neutral" className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1">
          <Target aria-hidden className="size-3" />
          {undertaking.goals} Ziele
        </span>
        <span className="inline-flex items-center gap-1">
          <ListChecks aria-hidden className="size-3" />
          {undertaking.lists} Listen
        </span>
        {undertaking.due !== null && (
          <span className="inline-flex items-center gap-1">
            <CalendarDays aria-hidden className="size-3" />
            {formatDateValue(undertaking.due, locale)}
          </span>
        )}
      </Text>
    </div>
  )
}
