'use client'

// ListPage — the page type ST-01: one collection with fixed zones and no free
// content. From top to bottom: header and banner (from `Page`), view tabs,
// intro, toolbar with filter row, the content in the active view type, bulk
// action bar, footer; the aside stands beside them and below `md` under them.
//
// Every zone reads the collection from context, so filters, search, sorting
// and selection have one state (R-02). A zone with nothing to show renders
// nothing (R-21); the page adds no wrapper and no gap for it. Row actions, how
// a row opens and the bulk actions reach the content through the list page
// context, so table, row list and tiles offer the same.
//
// Density: the list area carries the density of the collection's state, and
// every zone reads it from the collection, so view tabs, toolbar, filter row,
// content, bulk action bar, footer and aside change together.
//
// Height: with `layout="fill"` the page takes the height of its container (the
// main area of the app frame), every zone keeps its own height and the content
// takes the rest and scrolls inside, so header, toolbar and footer stay in
// view. The container needs a definite height for that. With `layout="flow"`,
// and below `md` in either layout, the page grows and its container scrolls.

import {useMemo, type ReactNode} from 'react'
import {CollectionProvider} from '../hooks/collection-context'
import {ListPageProvider, type ListPageContextValue} from '../hooks/list-page-context'
import type {Collection} from '../hooks/use-collection'
import {useIsMobile} from '../hooks/use-mobile'
import {useLabels} from '../i18n/context'
import {useSumsClaim} from '../internal/collection/use-sums-claim'
import type {Action, RowActions} from '../lib/actions'
import {cn} from '../lib/cn'
import {BulkActionBar} from '../organisms/BulkActionBar'
import type {DisplayOption, DisplayViewType} from '../organisms/DisplayMenu'
import {FilterRow} from '../organisms/FilterRow'
import {ListAside} from '../organisms/ListAside'
import {ListFooter} from '../organisms/ListFooter'
import {Toolbar} from '../organisms/Toolbar'
import {ViewTabs} from '../organisms/ViewTabs'
import {Page, type PageProps} from './Page'

export interface ListPageLabels {
  /** Title of the aside when the page names none. */
  aside: string
}

const defaultLabels: ListPageLabels = {
  aside: 'Breakdown',
}

export interface ListPageProps<Row> extends Omit<PageProps, 'children' | 'content'> {
  collection: Collection<Row>
  /** KPI tiles and the like; passive (R-06): a tile filters through its `filter` binding. */
  intro?: ReactNode
  /** One content component per view type key, e.g. `{table: <CollectionTable />, list: <CollectionList … />}`. */
  content: Record<string, ReactNode>
  /** Actions on the collection in the toolbar, e.g. export. The action that creates a record belongs in `actions`. */
  toolbarActions?: Action[]
  /** Labels and icons of the view types in the display menu, by the keys of `content`. */
  viewTypes?: DisplayViewType[]
  /** Display options of the app in the display menu; they are saved with the view. */
  displayOptions?: DisplayOption[]
  /** At most one direct action per row, the rest in the menu (R-12). */
  rowActions?: (row: Row) => RowActions
  onRowOpen?: (row: Row) => void
  /** With bulk actions the content offers selection and the bulk action bar appears on a selection (R-11). */
  bulkActions?: (rows: Row[]) => Action[]
  /** Content of the side panel, e.g. `<CollectionBreakdown field="status" />`. */
  aside?: ReactNode
  asideTitle?: string
  /**
   * `fill` (default): the page takes the height of its container and the content scrolls inside; table and row
   * list virtualise against that height. `flow`: the page grows with its content. Below `md` the page always flows.
   */
  layout?: 'fill' | 'flow'
  /**
   * Server mode: rows per page for a collection that has no `pageSize` of its own; the footer pages with it.
   * Paging otherwise comes from the collection (`useCollection({pageSize})`), which also cuts the rows in client mode.
   */
  pageSize?: number
  /** Server mode: the sums of the whole result by field id. */
  totals?: Record<string, number | null>
  searchPlaceholder?: string
  labels?: Partial<ListPageLabels>
}

export function ListPage<Row>({
  collection,
  intro,
  content,
  toolbarActions,
  viewTypes,
  displayOptions,
  rowActions,
  onRowOpen,
  bulkActions,
  aside,
  asideTitle,
  layout = 'fill',
  pageSize,
  totals,
  searchPlaceholder,
  labels,
  className,
  ...page
}: ListPageProps<Row>) {
  const l = useLabels('listPage', defaultLabels, labels)
  const isMobile = useIsMobile()
  const fill = layout === 'fill'
  // The classes switch at `md` in CSS; the content components learn it here, at the same width.
  const contentFills = fill && !isMobile
  const {sumsInContent, claimSums} = useSumsClaim()
  const context = useMemo<ListPageContextValue<Row>>(
    () => ({rowActions, onRowOpen, bulkActions, totals, fill: contentFills, sumsInContent, claimSums}),
    [rowActions, onRowOpen, bulkActions, totals, contentFills, sumsInContent, claimSums],
  )
  const {viewType, density} = collection.state
  const compact = density === 'compact'
  const activeKey = Object.hasOwn(content, viewType) ? viewType : Object.keys(content)[0]
  const hasAside = aside != null && aside !== false
  const {linkComponent} = page

  const pageElement = (
    <Page {...page} data-layout={layout} className={cn(fill && 'md:flex md:h-full md:flex-col', className)}>
      <div data-slot="list-page" data-density={density} className={cn('flex flex-col', compact ? 'gap-3' : 'gap-4', fill && 'md:min-h-0 md:flex-1')}>
        <ViewTabs />
        {intro != null && intro !== false && (
          <div data-slot="intro" className="empty:hidden">
            {intro}
          </div>
        )}
        <div data-slot="toolbar-zone" className={cn('flex flex-col', compact ? 'gap-1.5' : 'gap-2')}>
          <Toolbar
            actions={toolbarActions}
            viewTypes={viewTypes}
            displayOptions={displayOptions}
            searchPlaceholder={searchPlaceholder}
            linkComponent={linkComponent}
          />
          <FilterRow />
        </div>
        <div data-slot="body" className={cn('flex flex-col md:flex-row', compact ? 'gap-3' : 'gap-4', fill ? 'md:min-h-0 md:flex-1' : 'md:items-start')}>
          <div data-slot="main" className={cn('flex min-w-0 flex-1 flex-col', compact ? 'gap-2' : 'gap-3', fill && 'md:min-h-0')}>
            {/*
              A table or row list shrinks to this height and scrolls itself; any other content scrolls here. The
              area is positioned, so what is positioned inside the content scrolls with it.
            */}
            <div
              data-slot="content"
              data-view-type={activeKey}
              className={cn(fill && 'md:relative md:flex md:min-h-0 md:flex-1 md:flex-col md:overflow-y-auto')}
            >
              {activeKey !== undefined ? content[activeKey] : null}
            </div>
            {bulkActions && <BulkActionBar actions={bulkActions} linkComponent={linkComponent} />}
            <ListFooter pageSize={pageSize} totals={totals} />
          </div>
          {hasAside && (
            <ListAside title={asideTitle ?? l.aside} className={cn(fill && 'md:max-h-full md:overflow-y-auto')}>
              {aside}
            </ListAside>
          )}
        </div>
      </div>
    </Page>
  )

  return (
    <CollectionProvider collection={collection}>
      <ListPageProvider value={context}>
        {/* The page is exactly as high as its container: the frame keeps the slide of its mount animation from scrolling it. */}
        {fill ? (
          <div data-slot="list-page-frame" className="md:h-full md:overflow-hidden">
            {pageElement}
          </div>
        ) : (
          pageElement
        )}
      </ListPageProvider>
    </CollectionProvider>
  )
}
