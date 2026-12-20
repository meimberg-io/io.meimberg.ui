// The change of a key figure against a reference period: arrow, signed value and the comparison text. `KpiTile` and
// the key figures of a record page show it alike.

import {ArrowDown, ArrowRight, ArrowUp} from '../particles/icons'
import {cn} from '../lib/cn'
import type {Tone} from '../lib/variants'
import type {KpiDelta} from '../molecules/KpiTile'

export const KPI_TILE_DEFAULT_LABELS = {
  comparison: 'vs. previous period',
}

const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  ai: 'text-ai-text',
  destructive: 'text-destructive-text',
}

export function KpiDeltaRow({delta, tone, comparison}: {delta: KpiDelta; tone: Tone; comparison: string}) {
  if (delta.direction === 'flat' && delta.value === 0) {
    return (
      <div className="caption text-muted-foreground tabular-nums" data-slot="delta">
        — {comparison}
      </div>
    )
  }
  const Arrow = delta.direction === 'up' ? ArrowUp : delta.direction === 'down' ? ArrowDown : ArrowRight
  const isPositive = delta.isPositive ?? delta.direction === 'up'
  const colorClass = isPositive ? 'text-success-text' : delta.direction === 'flat' ? 'text-muted-foreground' : 'text-destructive-text'
  // A figure with a tone keeps that tone instead of the delta heuristic; the arrow still tells up from down.
  const visualClass = tone === 'neutral' ? colorClass : TONE_TEXT[tone]
  const sign = delta.value > 0 ? '+' : ''
  return (
    <div className={cn('flex items-center gap-1 caption font-medium tabular-nums', visualClass)} data-slot="delta">
      <Arrow className="size-3" />
      <span>
        {sign}
        {delta.value}
      </span>
      <span className="text-muted-foreground">{comparison}</span>
    </div>
  )
}
