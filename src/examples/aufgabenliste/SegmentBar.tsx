'use client'

// A bar in segments, one per level of the pressure scale, with the number of
// each segment underneath: how the open tasks of an area spread over the
// priorities. Passive content of a KPI tile.

import {Text, cn, type Pressure} from '../../index'

const FILL: Record<Pressure, string> = {1: 'bg-pressure-1', 2: 'bg-pressure-2', 3: 'bg-pressure-3', 4: 'bg-pressure-4', 5: 'bg-pressure-5'}
const TEXT: Record<Pressure, string> = {1: 'text-pressure-1-text', 2: 'text-pressure-2-text', 3: 'text-pressure-3-text', 4: 'text-pressure-4-text', 5: 'text-pressure-5-text'}

export interface Segment {
  label: string
  count: number
  pressure: Pressure
}

export interface SegmentBarProps {
  segments: Segment[]
}

export function SegmentBar({segments}: SegmentBarProps) {
  const shown = segments.filter(segment => segment.count > 0)
  if (shown.length === 0) return <span aria-hidden className="block h-1.5 rounded-full bg-surface-2" />
  return (
    <div className="flex gap-0.5">
      {shown.map(segment => (
        // The width of a segment is data and has no class of its own.
        <div key={segment.label} className="flex min-w-4 flex-col gap-1" style={{flex: segment.count}}>
          <span aria-hidden className={cn('block h-1.5 rounded-full', FILL[segment.pressure])} />
          <Text as="span" variant="caption" weight="semibold" numeric title={segment.label} className={TEXT[segment.pressure]}>
            <span className="sr-only">{segment.label}: </span>
            {segment.count}
          </Text>
        </div>
      ))}
    </div>
  )
}
