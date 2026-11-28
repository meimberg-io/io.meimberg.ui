'use client'

// The mark of an area of work: its icon on a square in its tone. Navigation,
// task rows, tiles and the overview show the same mark.

import {Badge, cn} from '../index'
import {BriefcaseBusiness, Handshake, Landmark, Users} from '../particles/icons'
import {contextOf, type ContextId} from './contexts'

export const CONTEXT_ICONS = {clients: BriefcaseBusiness, sales: Handshake, office: Landmark, team: Users} as const

const BOX = {sm: 'size-6', md: 'size-8', lg: 'size-12'} as const
const ICON = {sm: 'size-3.5', md: 'size-4', lg: 'size-6'} as const

export interface ContextGlyphProps {
  context: ContextId
  /** Edge of the square: 24, 32 or 48 px. Default `sm`. */
  size?: keyof typeof BOX
  className?: string
}

export function ContextGlyph({context, size = 'sm', className}: ContextGlyphProps) {
  const {label, tone} = contextOf(context)
  const Icon = CONTEXT_ICONS[context]
  return (
    <Badge tone={tone} shape="rounded" iconOnly leading={<Icon className={ICON[size]} />} className={cn('shrink-0 justify-center p-0', BOX[size], className)}>
      {label}
    </Badge>
  )
}
