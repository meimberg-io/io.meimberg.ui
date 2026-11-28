'use client'

// The side panel of a list page (R-21): a collapsible panel for a breakdown
// of the collection, e.g. `<CollectionBreakdown field="status" />`. Closed in
// the resting state: then only its toggle is shown. From `md` it is a column
// next to the list; below it takes the full width and sits under the list.
// Inside a collection its padding follows the density of the collection's state.

import {useId, useState, type ReactNode} from 'react'
import {useOptionalCollectionContext} from '../hooks/collection-context'
import {useLabels} from '../i18n/context'
import {defaultListAsideLabels, fillLabel, type ListAsideLabels} from '../internal/collection/labels'
import {cn} from '../lib/cn'
import {ChevronDown, PanelRight} from '../particles/icons'

export type {ListAsideLabels}

export interface ListAsideProps {
  title: string
  /** Whether the panel starts open. Default false. */
  defaultOpen?: boolean
  children?: ReactNode
  className?: string
  labels?: Partial<ListAsideLabels>
}

export function ListAside({title, defaultOpen = false, children, className, labels}: ListAsideProps) {
  const l = useLabels('listAside', defaultListAsideLabels, labels)
  const [open, setOpen] = useState(defaultOpen)
  const contentId = useId()
  const density = useOptionalCollectionContext()?.state.density
  const compact = density === 'compact'
  return (
    <aside
      aria-label={title}
      data-slot="list-aside"
      data-state={open ? 'open' : 'closed'}
      data-density={density}
      className={cn(
        'flex w-full shrink-0 flex-col self-start rounded-lg border border-border bg-card',
        open ? 'md:w-72' : 'md:w-auto',
        className,
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        aria-label={fillLabel(open ? l.close : l.open, {title})}
        onClick={() => setOpen(current => !current)}
        className={cn(
          'flex w-full cursor-pointer items-center gap-2 rounded-lg text-left body-sm font-medium text-foreground transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
          compact ? 'px-2 py-1.5' : 'px-3 py-2',
        )}
      >
        <PanelRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span className={cn('min-w-0 flex-1 truncate', !open && 'md:hidden')}>{title}</span>
        <ChevronDown aria-hidden className={cn('size-4 shrink-0 text-muted-foreground motion-move md:hidden', open && 'rotate-180')} />
      </button>
      <div id={contentId} hidden={!open} data-slot="content" className={cn('border-t border-border', compact ? 'p-2' : 'p-3')}>
        {children}
      </div>
    </aside>
  )
}
