'use client'

// One objective as a row: title and description, its progress as a bar with
// the percentage, its weight as dots, the open tasks as a count and its
// status. Bar and dots only show: the library has no slider and no rating as
// the input of a field, so progress and weight change through the actions of
// the row. What an objective looks like is the application's (R-30); the
// frame of the row (actions, focus) is the list's.

import {Badge, BadgeDot, Text, WeightDots, formatPercent, useUiLocale} from '../../index'
import {ListChecks} from '../../particles/icons'
import {Progress} from '../../ui/progress'
import {MAX_WEIGHT, OBJECTIVE_STATUS_OPTIONS, type Objective} from './detail-fields'

export interface ObjectiveRowProps {
  objective: Objective
}

export function ObjectiveRow({objective}: ObjectiveRowProps) {
  const locale = useUiLocale()
  const status = OBJECTIVE_STATUS_OPTIONS.find(option => option.value === objective.status)
  const progress = formatPercent(objective.progress, {locale})
  return (
    // The row is a container: whether bar, dots and status stand beside the title follows its own width.
    <div className="@container min-w-0">
      <div className="flex min-w-0 flex-col gap-2 py-1 @xl:flex-row @xl:items-center @xl:gap-4">
        <div className="min-w-0 flex-1">
          <Text as="span" weight="medium" className="line-clamp-2 break-words">
            {objective.title}
          </Text>
          {objective.description !== '' && (
            <Text variant="caption" tone="neutral" className="line-clamp-2">
              {objective.description}
            </Text>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="flex w-full items-center gap-2 @sm:w-36">
            <Progress value={objective.progress * 100} aria-label={`Fortschritt ${progress}`} className="h-1.5 flex-1" />
            <Text as="span" variant="caption" weight="semibold" numeric className="w-9 text-right">
              {progress}
            </Text>
          </span>
          <WeightDots value={objective.weight} max={MAX_WEIGHT} readOnly aria-label={`Gewichtung ${objective.weight} von ${MAX_WEIGHT}`} />
          <Badge compact variant="outline" leading={<ListChecks aria-hidden className="size-3" />} title="Offene Aufgaben">
            {objective.open}
            <span className="sr-only"> offene Aufgaben</span>
          </Badge>
          <Badge tone={status?.tone} leading={<BadgeDot />} className="@xl:w-24 @xl:justify-center">
            {status?.label}
          </Badge>
        </div>
      </div>
    </div>
  )
}
