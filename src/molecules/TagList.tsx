// TagList — the keywords of a record in one line (E-12): each a `Tag` in the tint of its vocabulary; those beyond
// `max` are counted as "+n", named in its tooltip. The meta row of a list row or a tile and the body of a tile show
// tags this one way.

import {Tag} from '../atoms/Tag'
import {cn} from '../lib/cn'
import type {ContextTint} from '../lib/visual-language'
import {Count} from '../particles/Count'

/** How many tags stand before the rest is counted. */
export const TAG_LIST_MAX = 3

export interface TagListItem {
  label: string
  tint?: ContextTint
}

export interface TagListProps {
  tags: readonly TagListItem[]
  /** The most tags shown; the rest read "+n". Default `TAG_LIST_MAX`. */
  max?: number
  className?: string
}

export function TagList({tags, max = TAG_LIST_MAX, className}: TagListProps) {
  if (tags.length === 0) return null
  const shown = tags.slice(0, Math.max(max, 0))
  const rest = tags.slice(shown.length)
  return (
    <span data-slot="tag-list" className={cn('inline-flex min-w-0 items-center gap-1', className)}>
      {shown.map((tag, index) => (
        <Tag key={`${tag.label}-${index}`} label={tag.label} tint={tag.tint} className="min-w-0 shrink" />
      ))}
      {rest.length > 0 && <Count sign value={rest.length} title={rest.map(tag => tag.label).join(', ')} />}
    </span>
  )
}
