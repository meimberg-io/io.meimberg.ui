'use client'

// The progress of an undertaking, as its own content (R-30): the weighted
// percentage in large, a bar with one segment per objective whose width is
// its weight and whose fill is its progress, a line of stages from start to
// goal, and a legend that counts the objectives by status.

import {Badge, BadgeDot, Text, cn, formatPercent, useUiLocale} from '../../index'
import {OBJECTIVE_STATUS_OPTIONS, weightedProgress, type Objective, type ObjectiveStatus} from './detail-fields'

const FILL: Record<ObjectiveStatus, string> = {
  reached: 'bg-success',
  onTrack: 'bg-info',
  atRisk: 'bg-warning',
  open: 'bg-muted-foreground/40',
}

/** The stages the line marks, as shares of the whole. */
const STAGES = [
  {at: 0, label: 'Start'},
  {at: 0.25, label: 'Ein Viertel'},
  {at: 0.5, label: 'Hälfte'},
  {at: 0.75, label: 'Drei Viertel'},
  {at: 1, label: 'Ziel'},
]

export interface ProgressSummaryProps {
  objectives: readonly Objective[]
}

export function ProgressSummary({objectives}: ProgressSummaryProps) {
  const locale = useUiLocale()
  const progress = weightedProgress(objectives)
  const weights = objectives.reduce((total, objective) => total + objective.weight, 0)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-col">
          <span data-slot="weighted-progress" className="heading-1 text-foreground tabular-nums">
            {formatPercent(progress, {locale})}
          </span>
          <Text variant="caption" tone="neutral">
            gewichtet über {objectives.length} Ziele
          </Text>
        </div>
        <ul aria-label="Ziele nach Status" className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {OBJECTIVE_STATUS_OPTIONS.map(option => (
            <li key={option.value} className="flex items-center gap-1.5">
              <Badge variant="plain" tone={option.tone} leading={<BadgeDot className="size-2" />} className={cn(option.tone === 'neutral' && 'text-muted-foreground')}>
                {option.label}
              </Badge>
              <Text as="span" variant="body-sm" weight="semibold" numeric>
                {objectives.filter(objective => objective.status === option.value).length}
              </Text>
            </li>
          ))}
        </ul>
      </div>

      {/* The objectives stand as rows beside it; the bar repeats them as a picture. */}
      <div aria-hidden className="flex h-3 gap-0.5">
        {objectives.map(objective => (
          // Width and fill of a segment are data and have no class of their own.
          <span
            key={objective.id}
            title={`${objective.title}: ${formatPercent(objective.progress, {locale})}`}
            className="relative block h-full min-w-1 overflow-hidden rounded-sm bg-surface-2"
            style={{flex: weights === 0 ? 1 : objective.weight}}
          >
            <span className={cn('absolute inset-y-0 left-0 block', FILL[objective.status])} style={{width: `${objective.progress * 100}%`}} />
          </span>
        ))}
      </div>

      <div className="relative">
        <span aria-hidden className="absolute inset-x-1.5 top-1.5 h-px bg-border" />
        <ol aria-label="Stufen" className="relative flex items-start justify-between">
          {STAGES.map(stage => {
            const reached = progress >= stage.at
            return (
              <li key={stage.at} className="relative flex flex-col items-center gap-1 first:items-start last:items-end">
                <span aria-hidden className={cn('block size-3 rounded-full border-2', reached ? 'border-primary bg-primary' : 'border-border bg-card')} />
                <Text as="span" variant="caption" tone={reached ? undefined : 'neutral'} weight={reached ? 'medium' : 'regular'}>
                  {stage.label}
                  <span className="sr-only">{reached ? ': erreicht' : ': offen'}</span>
                </Text>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
