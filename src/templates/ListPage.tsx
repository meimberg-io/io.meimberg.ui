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

import {useMemo, type ReactNode} from 'react'
import {CollectionProvider} from '../hooks/collection-context'
import {ListPageProvider, type ListPageContextValue} from '../hooks/list-page-context'
import type {Collection} from '../hooks/use-collection'
import {useLabels} from '../i18n/context'
import {durationDisplayOf} from '../internal/record-list/use-collection-records'
import type {Action, RowActions} from '../lib/actions'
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
  /** Rows per page; with it the footer pages. */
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
  pageSize,
  totals,
  searchPlaceholder,
  labels,
  ...page
}: ListPageProps<Row>) {
  const l = useLabels('listPage', defaultLabels, labels)
  const context = useMemo<ListPageContextValue<Row>>(
    () => ({rowActions, onRowOpen, bulkActions, footer: true}),
    [rowActions, onRowOpen, bulkActions],
  )
  const {viewType} = collection.state
  const activeKey = Object.hasOwn(content, viewType) ? viewType : Object.keys(content)[0]
  const hasAside = aside != null && aside !== false
  const {linkComponent} = page

  return (
    <CollectionProvider collection={collection}>
      <ListPageProvider value={context}>
        <Page {...page}>
          <div data-slot="list-page" className="flex flex-col gap-4">
            <ViewTabs />
            {intro != null && intro !== false && (
              <div data-slot="intro" className="empty:hidden">
                {intro}
              </div>
            )}
            <div data-slot="toolbar-zone" className="flex flex-col gap-2">
              <Toolbar
                actions={toolbarActions}
                viewTypes={viewTypes}
                displayOptions={displayOptions}
                searchPlaceholder={searchPlaceholder}
                linkComponent={linkComponent}
              />
              <FilterRow />
            </div>
            <div data-slot="body" className="flex flex-col gap-4 md:flex-row md:items-start">
              <div data-slot="main" className="flex min-w-0 flex-1 flex-col gap-3">
                <div data-slot="content" data-view-type={activeKey}>
                  {activeKey !== undefined ? content[activeKey] : null}
                </div>
                {bulkActions && <BulkActionBar actions={bulkActions} linkComponent={linkComponent} />}
                <ListFooter pageSize={pageSize} totals={totals} durationDisplay={durationDisplayOf(collection.state.display)} />
              </div>
              {hasAside && <ListAside title={asideTitle ?? l.aside}>{aside}</ListAside>}
            </div>
          </div>
        </Page>
      </ListPageProvider>
    </CollectionProvider>
  )
}
