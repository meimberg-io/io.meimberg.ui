'use client'

// A bar in segments with the number of each segment underneath: how the open
// tasks of an area spread over the priorities. Passive content of a KPI tile.

import {Text, cn} from '../../index'

const FILL = {destructive: 'bg-destructive', warning: 'bg-warning', info: 'bg-info', neutral: 'bg-muted-foreground/40'} as const

export interface Segment {
  label: string
  count: number
  tone: keyof typeof FILL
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
          <span aria-hidden className={cn('block h-1.5 rounded-full', FILL[segment.tone])} />
          <Text as="span" variant="caption" tone={segment.tone} weight="semibold" numeric title={segment.label}>
            <span className="sr-only">{segment.label}: </span>
            {segment.count}
          </Text>
        </div>
      ))}
    </div>
  )
}
