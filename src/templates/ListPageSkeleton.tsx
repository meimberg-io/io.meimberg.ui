// ListPageSkeleton — the loading state of a list page before its collection
// exists, e.g. the `loading.tsx` of a route in the Next App Router: the page
// header as `Page` renders it, then the zones of `ListPage` as placeholders
// (the views as a segment group, toolbar, content in the loading state of its view type, footer)
// in the same places and heights, so the list arriving replaces it without a
// jump.
//
// It takes no collection, holds no state and uses no hook: it renders in a
// server component. Only its status line, which says in the app's language
// that the list is loading, is a client component. The placeholders are
// hidden from assistive technology; the status line stands for them.
//
// A table shows below `md` as cards, as `CollectionTable` does there. A list
// page with facets gets their column beside it (`facets`), from `xl` on as
// `ListPage` shows it, and tiles of an own form take their placeholder (`tile`).

import type {ReactNode} from 'react'
import {cn} from '../lib/cn'
import {FacetColumn, type FacetSurface} from '../internal/list-page/FacetColumn'
import {LoadingStatus} from '../internal/list-page/LoadingStatus'
import {SEGMENT_TRACK_MD} from '../internal/segment-form'
import type {ListPageLabels} from '../internal/list-page/labels'
import {Grid} from '../layout/Grid'
import {Card} from '../ui/card'
import {Skeleton} from '../ui/skeleton'
import {Page, type PageProps} from './Page'

/** The view types a skeleton can stand for: the content components of a list page. */
export type ListPageSkeletonViewType = 'table' | 'list' | 'tiles' | 'flow'

const DEFAULT_ROWS: Record<ListPageSkeletonViewType, number> = {table: 8, list: 8, tiles: 6, flow: 14}
/** Widths of the placeholders in a row, by column, so the rows do not look like one block. */
const CELL_WIDTHS = ['w-3/4', 'w-1/2', 'w-2/3', 'w-1/3', 'w-3/5', 'w-2/5']
const FLOW_WIDTHS = ['w-16', 'w-24', 'w-12', 'w-20', 'w-28', 'w-14', 'w-24']
const FRAME = 'surface-card overflow-hidden'

export interface ListPageSkeletonProps extends Omit<PageProps, 'children'> {
  /**
   * The view type whose loading state the content shows: `table` as `CollectionTable`, `list` as `CollectionList`,
   * `tiles` and `flow` as `CollectionTiles` in its two layouts. Default `table`.
   */
  viewType?: ListPageSkeletonViewType
  /** Placeholder tabs of the view tabs; 0 for a list whose view tabs stay hidden. Default 0. */
  views?: number
  /** Placeholder pills of the pinned filters in the toolbar. Default 2. */
  filters?: number
  /** Placeholder rows, tiles or entries. Default 8, for tiles 6, for a flow 14. */
  rows?: number
  /** Columns of a table. Default 5. */
  columns?: number
  /** The narrowest a tile gets, as at `CollectionTiles`. Default `16rem`. */
  minTileWidth?: string
  /**
   * The placeholder of one tile, for tiles of an own form such as a page preview over the facts; it stands in the
   * grid as it is. Default a card with three lines.
   */
  tile?: ReactNode
  /** The facet column beside the page, in the surface `ListPage` gives it (`facetsSurface`); none by default. */
  facets?: FacetSurface
  /** Placeholder sections of the facet column. Default 3. */
  facetSections?: number
  /** A placeholder of the footer under the content. Default true. */
  footer?: boolean
  /** As at `ListPage`: `fill` (default) takes the height of the container, `flow` grows with the placeholders. */
  layout?: 'fill' | 'flow'
  labels?: Partial<ListPageLabels>
}

function repeat(count: number): number[] {
  return Array.from({length: Math.max(0, Math.floor(count))}, (_, index) => index)
}

function TableContent({rows, columns}: {rows: number; columns: number}) {
  const cells = repeat(Math.max(1, columns))
  return (
    <>
      <div className={cn(FRAME, 'hidden md:block')}>
        <div className="flex h-row-head items-center gap-4 border-b px-cell-x">
          {cells.map(column => (
            <div key={column} className="flex-1">
              <Skeleton className="h-3 w-20 max-w-full" />
            </div>
          ))}
        </div>
        {repeat(rows).map(row => (
          <div key={row} className="flex h-row items-center gap-4 border-b px-cell-x last:border-b-0">
            {cells.map(column => (
              <div key={column} className="flex-1">
                <Skeleton className={cn('h-4', CELL_WIDTHS[(row + column) % CELL_WIDTHS.length])} />
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3 md:hidden">
        {repeat(Math.min(rows, 4)).map(row => (
          <Card key={row} data-slot="card" className="flex flex-col gap-2 p-4">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
          </Card>
        ))}
      </div>
    </>
  )
}

function ListContent({rows}: {rows: number}) {
  return (
    <div className={FRAME}>
      {repeat(rows).map(row => (
        <div key={row} className="flex min-h-row items-center gap-3 border-b px-cell-x py-1.5 last:border-b-0">
          <Skeleton className={cn('h-4', row % 2 === 0 ? 'w-1/3' : 'w-2/5')} />
          <Skeleton className="h-4 w-1/5" />
        </div>
      ))}
    </div>
  )
}

function TilesContent({rows, minTileWidth, tile}: {rows: number; minTileWidth: string; tile?: ReactNode}) {
  return (
    <Grid minItemWidth={minTileWidth} gap="lg">
      {repeat(rows).map(entry =>
        tile === undefined ? (
          <Card key={entry} data-slot="tile" className="flex flex-col gap-2 p-4">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
          </Card>
        ) : (
          <div key={entry} data-slot="tile" className="contents">
            {tile}
          </div>
        ),
      )}
    </Grid>
  )
}

/** A section of the facet column: its title, then a few values of different widths. */
function FacetSectionSkeleton({index}: {index: number}) {
  return (
    <div data-slot="facet-section-skeleton" className="flex flex-col gap-3">
      <Skeleton className="h-4 w-24" />
      <div className="flex flex-wrap gap-1.5">
        {repeat(4 + (index % 3) * 2).map(value => (
          <Skeleton key={value} className={cn('h-7 rounded-control', FLOW_WIDTHS[(value + index) % FLOW_WIDTHS.length])} />
        ))}
      </div>
    </div>
  )
}

function FlowContent({rows}: {rows: number}) {
  return (
    <div className="flex flex-wrap gap-2">
      {repeat(rows).map(entry => (
        <Skeleton key={entry} className={cn('h-7 rounded-full', FLOW_WIDTHS[entry % FLOW_WIDTHS.length])} />
      ))}
    </div>
  )
}

export function ListPageSkeleton({
  viewType = 'table',
  views = 0,
  filters = 2,
  rows,
  columns = 5,
  minTileWidth = '16rem',
  footer = true,
  layout = 'fill',
  tile,
  facets,
  facetSections = 3,
  labels,
  className,
  ...page
}: ListPageSkeletonProps) {
  const fill = layout === 'fill'
  const count = rows ?? DEFAULT_ROWS[viewType]
  const content =
    viewType === 'list' ? (
      <ListContent rows={count} />
    ) : viewType === 'tiles' ? (
      <TilesContent rows={count} minTileWidth={minTileWidth} tile={tile} />
    ) : viewType === 'flow' ? (
      <FlowContent rows={count} />
    ) : (
      <TableContent rows={count} columns={columns} />
    )

  const pageElement = (
    <Page {...page} data-layout={layout} className={cn(fill && 'md:flex md:h-full md:flex-col', className)}>
      <div
        data-slot="list-page-skeleton"
        data-view-type={viewType}
        className={cn('flex flex-col gap-4', fill && 'md:min-h-0 md:flex-1')}
      >
        {views > 0 && (
          <div aria-hidden data-slot="view-tabs" className={cn('flex w-fit items-center gap-0.5', SEGMENT_TRACK_MD)}>
            {repeat(views).map(tab => (
              <Skeleton key={tab} className={cn('h-5', tab === 0 ? 'w-24' : 'w-16')} />
            ))}
          </div>
        )}
        <div
          aria-hidden
          data-slot="toolbar"
          // The frame of the toolbar: 48 px high, its controls 10 px from every edge.
          className="surface-card flex min-h-12 items-center gap-x-3 px-3"
        >
          {/* Pinned filters and the filter menu give way first on a narrow screen, as in the toolbar. */}
          <div className="hidden min-w-0 items-center gap-1 md:flex">
            {repeat(filters).map(filter => (
              <Skeleton key={filter} className="h-7 w-20" />
            ))}
            <Skeleton className="h-7 w-16" />
          </div>
          <Skeleton className="hidden h-7 w-7 shrink-0 md:block" />
          <Skeleton className="h-7 min-w-0 flex-1 md:hidden" />
          <Skeleton className="h-7 w-7 shrink-0 md:ml-auto" />
        </div>
        <div aria-hidden data-slot="content" className={cn(fill && 'md:min-h-80 md:flex-1 md:overflow-hidden')}>
          {content}
        </div>
        {footer && (
          <div aria-hidden data-slot="list-footer" className="flex items-center">
            <Skeleton className="h-4 w-28" />
          </div>
        )}
        <LoadingStatus labels={labels} />
      </div>
    </Page>
  )
  // As `ListPage`: the page is exactly as high as its container.
  const framed = fill ? (
    <div data-slot="list-page-frame" className={cn('md:h-full md:overflow-hidden', facets && 'min-w-0 flex-1')}>
      {pageElement}
    </div>
  ) : facets ? (
    <div className="min-w-0 flex-1">{pageElement}</div>
  ) : (
    pageElement
  )
  if (!facets) return framed
  return (
    <div data-slot="list-page-with-facets" className={cn('flex', fill ? 'items-stretch md:h-full' : 'items-start')}>
      {framed}
      {/* `contents`: the column stays a flex item of the row; the status line of the page stands for its placeholders. */}
      <div aria-hidden className="contents">
        <FacetColumn title="" fill={fill} surface={facets}>
          {repeat(facetSections).map(section => (
            <FacetSectionSkeleton key={section} index={section} />
          ))}
        </FacetColumn>
      </div>
    </div>
  )
}
