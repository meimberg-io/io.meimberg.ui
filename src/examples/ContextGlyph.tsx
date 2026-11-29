'use client'

// The mark of an area of work: its tile, in its tint with its letters.
// Navigation, task rows, tiles and the overview show the same mark.

import {ContextTile} from '../index'
import {CONTEXT_ICONS, contextOf, type ContextId} from './contexts'

export {CONTEXT_ICONS}

const SIZE = {sm: 22, md: 28, lg: 40} as const

export interface ContextGlyphProps {
  context: ContextId
  /** Edge of the tile: 22, 28 or 40 px. Default `sm`. */
  size?: keyof typeof SIZE
  className?: string
}

export function ContextGlyph({context, size = 'sm', className}: ContextGlyphProps) {
  const {label, tint, initials} = contextOf(context)
  return <ContextTile tint={tint} label={label} initials={initials} size={SIZE[size]} className={className} />
}
