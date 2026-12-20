'use client'

// The facets of a list page (`ListPage facets`): from `xl` on a column beside the whole page, header included, as wide
// as the room allows between `FACET_COLUMN_MIN` and `FACET_COLUMN_MAX`, its sections one below the other. Below `xl` a
// sheet from the right, opened by an action of the toolbar. With `layout="flow"` the column grows with its sections
// and scrolls with the page; with `layout="fill"` it is as high as the page and scrolls on its own, as the list does.

import {useSyncExternalStore, type ReactNode} from 'react'
import {cn} from '../../lib/cn'
import {Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle} from '../../ui/sheet'

/** Tailwind `xl`: from here on the facets stand as a column beside the page. */
const WIDE_QUERY = '(min-width: 1280px)'

function subscribe(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {}
  const query = window.matchMedia(WIDE_QUERY)
  query.addEventListener?.('change', onChange)
  return () => query.removeEventListener?.('change', onChange)
}

function read(): boolean {
  return typeof window === 'undefined' || typeof window.matchMedia !== 'function' ? true : window.matchMedia(WIDE_QUERY).matches
}

/**
 * Whether the screen has room for the facet column beside the page. The server renders the column; CSS hides it below
 * `xl` until the client knows.
 */
export function useFacetColumnWide(): boolean {
  return useSyncExternalStore(subscribe, read, () => true)
}

interface FacetColumnProps {
  title: string
  fill: boolean
  children: ReactNode
}

/** The column beside the page; the vertical padding is the page's, so its first section starts with the page title. */
export function FacetColumn({title, fill, children}: FacetColumnProps) {
  return (
    <aside
      aria-label={title}
      data-slot="facet-column"
      className={cn(
        'hidden w-[clamp(20rem,28vw,32rem)] shrink-0 flex-col gap-3 py-8 pr-8 xl:flex',
        fill && 'xl:max-h-full xl:overflow-y-auto',
      )}
    >
      {children}
    </aside>
  )
}

interface FacetSheetProps {
  title: string
  description?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
}

/** The facets below `xl`: a sheet from the right whose sections scroll below its header. */
export function FacetSheet({title, description, open, onOpenChange, children}: FacetSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" data-slot="facet-sheet" className="flex w-[22rem] max-w-[92vw] flex-col gap-0 p-0">
        <SheetHeader className="border-b border-border px-4 py-3">
          <SheetTitle>{title}</SheetTitle>
          {description !== undefined && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">{children}</div>
      </SheetContent>
    </Sheet>
  )
}
