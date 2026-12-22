'use client'

// ListPage — the page type ST-01: one collection with fixed zones and no free
// content. From top to bottom: header and banner (from `Page`), intro, the
// view bar directly above the toolbar (the views at the left; the grouping as a
// segment group and the display menu at the right), the toolbar (a card with
// the filters and the search, whose secondary area holds the set conditions and
// the open search), the content in the active view type, bulk action bar, footer; the aside stands beside them and below `md` under them.
//
// Every zone reads the collection from context, so filters, search, sorting
// and selection have one state (R-02). A zone with nothing to show renders
// nothing (R-21); the page adds no wrapper and no gap for it. Row actions, how
// a row opens and the bulk actions reach the content through the list page
// context, so table, row list and tiles offer the same.
//
// With detail (ST-02, `ListDetailPage`): a panel stands beside every zone of
// the list, below the page header, and the content marks the open entry.
//
// Height: with `layout="fill"` the page takes the height of its container (the
// main area of the app frame), every zone keeps its own height and the content
// takes the rest and scrolls inside, so header, toolbar and footer stay in
// view. The container needs a definite height for that. The rest is at least
// `MIN_CONTENT_HEIGHT`: in a container too low for that the content keeps this
// height, the page grows below it and the container scrolls. With
// `layout="flow"`, and below `md` in either layout, the page grows and its
// container scrolls.
//
// Keyboard: the page registers its fixed keys (`/` search, F filter, J and K
// next and previous entry, X select, with detail Escape close) and the
// shortcuts of its toolbar, bulk and row actions; the command palette offers
// those actions too. See `internal/list-page/ListKeyboard`.
//
// Overlay: an element of the app floats over the lower edge of the content
// and stays there while the content scrolls, in either layout. It takes no
// space and only it, not the strip it stands in, takes the pointer.

import {useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode} from 'react'
import {CollectionProvider} from '../hooks/collection-context'
import {useListPageDetail} from '../hooks/list-detail-context'
import {ListPageProvider, type ListPageContextValue} from '../hooks/list-page-context'
import type {Collection} from '../hooks/use-collection'
import {useIsMobile} from '../hooks/use-mobile'
import {useLabels} from '../i18n/context'
import {GroupingControl} from '../internal/collection/GroupingControl'
import {useSumsClaim} from '../internal/collection/use-sums-claim'
import {defaultListPageLabels, type ListPageLabels} from '../internal/list-page/labels'
import {FacetColumn, FacetSheet, useFacetColumnWide, type FacetSurface} from '../internal/list-page/FacetColumn'
import {ListKeyboard} from '../internal/list-page/ListKeyboard'
import {isSearchableField} from '../lib/fields'
import type {Action, RowActions} from '../lib/actions'
import {cn} from '../lib/cn'
import {SlidersHorizontal} from '../particles/icons'
import {BulkActionBar} from '../organisms/BulkActionBar'
import {DisplayMenu, type DisplayOption, type DisplayViewType} from '../organisms/DisplayMenu'
import {ListAside} from '../organisms/ListAside'
import {ListFooter} from '../molecules/ListFooter'
import {Toolbar} from '../organisms/Toolbar'
import type {FilterChipForm} from '../molecules/FilterRow'
import {ViewTabs} from '../molecules/ViewTabs'
import {ViewTypeControl} from '../internal/collection/ViewTypeControl'
import {SortControl, type SortOption} from '../internal/collection/SortControl'
import {SortShownProvider} from '../internal/collection/sort-shown'
import {Page, type PageProps} from './Page'

export type {ListPageLabels}
export type {SortOption} from '../internal/collection/SortControl'

/** The views at the left, the sorting, the view types, the grouping and the display menu at the right; on a narrow screen the settings wrap below. */
interface ViewBarProps {
  viewTypes?: DisplayViewType[]
  displayOptions?: DisplayOption[]
  viewTypeControl: boolean
  sortOptions?: SortOption[]
  displayMenu: boolean
}

function ViewBar({viewTypes, displayOptions, viewTypeControl, sortOptions, displayMenu}: ViewBarProps) {
  return (
    <div data-slot="view-bar" className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
      <ViewTabs className="min-w-0 flex-1" />
      <div data-slot="view-settings" className="ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-1.5">
        {sortOptions !== undefined && sortOptions.length > 0 && <SortControl options={sortOptions} />}
        {viewTypeControl && <ViewTypeControl viewTypes={viewTypes} />}
        <GroupingControl />
        {/* The display menu in the form of the segment groups beside it: a grey circle of their height. */}
        {displayMenu && (
          <DisplayMenu viewTypes={viewTypes} options={displayOptions} className="size-8 rounded-full border-transparent bg-surface-2 text-muted-foreground hover:text-foreground" />
        )}
      </div>
    </div>
  )
}

/** The least height in px the content of a filling page keeps; below it the page grows and its container scrolls. */
const MIN_CONTENT_HEIGHT = 320
/** `MIN_CONTENT_HEIGHT` as the fixed height of the content from `md` on. */
const MIN_CONTENT_CLASS = 'md:h-[320px] md:flex-none'
/**
 * Room for a scroll bar beside the filling content, outside the column: content that stands on the page ground, such
 * as the group cards of a row list, puts its scroll bar there and stays flush with the toolbar above it.
 */
const SCROLLBAR_ROOM = 'md:-mr-4 md:pr-4'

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
  /**
   * Shows the view types as a segment group above the list, with the icons and labels of `viewTypes`; needs more than
   * one view type. Default false.
   */
  viewTypeControl?: boolean
  /**
   * Named sortings, field and direction together ("Newest first", "Title A–Z"), as a menu above the list. While it
   * shows, the filter row sets no chip for a sorting that differs from the view's: the menu already names it.
   */
  sortOptions?: SortOption[]
  /**
   * Shows the display menu above the list. Default true; `false` where the controls above the list already hold every
   * display setting the list offers, so the menu would only repeat them.
   */
  displayMenu?: boolean
  /** At most one direct action per row, the rest in the menu (R-12). */
  rowActions?: (row: Row) => RowActions
  /** Opens a row on the page itself; with `rowHref` it takes the plain click on the row's link. */
  onRowOpen?: (row: Row) => void
  /**
   * The address of a row. Table, row list and tiles render the row as a real link through `linkComponent`: the
   * primary cell of a table row, the whole entry of a row list or tile. Cmd/Ctrl-click and the middle button open
   * it in a new tab; a plain click and Enter navigate, or run `onRowOpen` when given.
   */
  rowHref?: (row: Row) => string
  /** With bulk actions the content offers selection and the bulk action bar appears on a selection (R-11). */
  bulkActions?: (rows: Row[]) => Action[]
  /** Content of the side panel, e.g. `<CollectionBreakdown field="status" />`. */
  aside?: ReactNode
  asideTitle?: string
  /**
   * Facets that narrow the list, e.g. one `CollapsibleSection framed` per field: from `xl` on a column beside the
   * whole page, below `xl` a sheet that an action of the toolbar opens.
   */
  facets?: ReactNode
  /** Name of the facet column, its sheet and the action that opens it. Default: the label `facets`. */
  facetsTitle?: string
  /**
   * How the facet column stands beside the page: `open` (default) on the page's ground, its sections e.g. framed
   * cards; `panel` as one white panel on the page's right edge, as high as the page and narrower, its sections
   * divided by hairlines, so they are passed unframed and side by side, not in a wrapper. The sheet below `xl` is the same.
   */
  facetsSurface?: FacetSurface
  /** What the facets offer, said under the title of their sheet. */
  facetsDescription?: string
  /**
   * An element of the app over the lower edge of the content, centred, that does not scroll with the content, e.g.
   * a drop target shown while a row is dragged. Takes no space; `null` shows nothing.
   */
  overlay?: ReactNode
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
  /** Shows the search in the toolbar. Default: while the search of the collection looks into a field (`searchable`). */
  search?: boolean
  /** The search stands as a field from the start instead of behind its magnifier (`Toolbar searchOpen`). Default false. */
  searchOpen?: boolean
  /** The set conditions stand in the toolbar's row before the search, not below it (`Toolbar conditionsInRow`). Default false. */
  conditionsInRow?: boolean
  /** How a chip of the set conditions reads: the condition in words (default) or the chosen values alone (`Toolbar filterChips`). */
  filterChips?: FilterChipForm
  /** Offers the filter menu ("Filter") in the toolbar for the fields the view does not pin. Default true. */
  filterMenu?: boolean
  /**
   * Where the number of matches stands: `footer` (default) at the start of the footer, `toolbar` before the search,
   * and then not in the footer.
   */
  countIn?: 'footer' | 'toolbar'
  labels?: Partial<ListPageLabels>
}

export function ListPage<Row>({
  collection,
  intro,
  content,
  toolbarActions: givenToolbarActions,
  viewTypes,
  displayOptions,
  viewTypeControl = false,
  sortOptions,
  displayMenu = true,
  rowActions,
  onRowOpen,
  rowHref,
  bulkActions,
  aside,
  asideTitle,
  facets,
  facetsTitle,
  facetsSurface,
  facetsDescription,
  overlay,
  layout = 'fill',
  pageSize,
  totals,
  searchPlaceholder,
  search,
  searchOpen,
  conditionsInRow,
  filterChips,
  filterMenu,
  countIn = 'footer',
  labels,
  className,
  ...page
}: ListPageProps<Row>) {
  const l = useLabels('listPage', defaultListPageLabels, labels)
  const detail = useListPageDetail()
  const openRowId = detail?.openRowId
  const isMobile = useIsMobile()
  const fill = layout === 'fill'
  // The classes switch at `md` in CSS; the content components learn it here, at the same width.
  const contentFills = fill && !isMobile
  const {sumsInContent, claimSums} = useSumsClaim()
  const hasAside = aside != null && aside !== false
  const hasFacets = facets != null && facets !== false
  const facetsName = facetsTitle ?? l.facets
  const facetColumnWide = useFacetColumnWide()
  const [facetsOpen, setFacetsOpen] = useState(false)
  const toolbarActions = useMemo<Action[] | undefined>(
    () =>
      hasFacets && !facetColumnWide
        ? [...(givenToolbarActions ?? []), {id: 'facets', label: facetsName, icon: SlidersHorizontal, run: () => setFacetsOpen(true)}]
        : givenToolbarActions,
    [hasFacets, facetColumnWide, givenToolbarActions, facetsName],
  )
  const title = asideTitle ?? l.aside
  const [asideOpen, setAsideOpen] = useState(false)
  const asideState = useMemo(() => (hasAside ? {title, open: asideOpen, setOpen: setAsideOpen} : undefined), [hasAside, title, asideOpen])
  const {linkComponent} = page
  const context = useMemo<ListPageContextValue<Row>>(
    // The content stands under the page title, an `h1`.
    () => ({rowActions, onRowOpen, rowHref, linkComponent, bulkActions, totals, fill: contentFills, sumsInContent, claimSums, aside: asideState, openRowId, headingLevel: 1, groupingAbove: true}),
    [rowActions, onRowOpen, rowHref, linkComponent, bulkActions, totals, contentFills, sumsInContent, claimSums, asideState, openRowId],
  )
  const {viewType} = collection.state
  const activeKey = Object.hasOwn(content, viewType) ? viewType : Object.keys(content)[0]

  const frameRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const setDetailContent = detail?.setContent
  const setContentRef = useCallback(
    (element: HTMLDivElement | null) => {
      contentRef.current = element
      setDetailContent?.(element)
    },
    [setDetailContent],
  )
  // The container leaves the content less than its least height: the page grows instead of filling.
  const [tooLow, setTooLow] = useState(false)
  useLayoutEffect(() => {
    const frame = frameRef.current
    const content = contentRef.current
    const container = frame?.parentElement
    const pageElement = frame?.firstElementChild
    if (!fill || !frame || !content || !container || !(pageElement instanceof HTMLElement)) return
    const measure = () => {
      // Nothing is laid out (jsdom): the page fills.
      if (container.clientHeight === 0) return
      // What the zones around the content take is the same whether the page fills or grows.
      const zones = pageElement.offsetHeight - content.offsetHeight
      setTooLow(container.clientHeight - zones < MIN_CONTENT_HEIGHT)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    for (const element of [container, pageElement, content]) observer.observe(element)
    return () => observer.disconnect()
  }, [fill])
  const fills = fill && !tooLow
  // When the bulk action bar goes with the focus in it: the active row of the content, else the content itself.
  const returnFocus = useCallback(() => {
    const content = contentRef.current
    return content?.querySelector<HTMLElement>('[data-key][tabindex="0"], [data-key] [tabindex="0"]') ?? content
  }, [])

  const listElement = (
    <SortShownProvider value={sortOptions !== undefined && sortOptions.length > 0}>
      <div data-slot="list-page" className={cn('flex flex-col gap-4', fill && 'md:min-h-0 md:flex-1', detail && 'min-w-0 lg:flex-1')}>
        <ListKeyboard<Row> content={contentRef} toolbarActions={toolbarActions} search={search ?? collection.fields.some(isSearchableField)} />
        {/* The intro stands apart from the views and the filters below it, which belong together. */}
        {intro != null && intro !== false && (
          <div data-slot="intro" className="mb-3 empty:hidden">
            {intro}
          </div>
        )}
        <ViewBar viewTypes={viewTypes} displayOptions={displayOptions} viewTypeControl={viewTypeControl} sortOptions={sortOptions} displayMenu={displayMenu} />
        <div data-slot="toolbar-zone" className="flex flex-col gap-2">
          <Toolbar
            actions={toolbarActions}
            display={false}
            filterMenu={filterMenu}
            searchPlaceholder={searchPlaceholder}
            search={search}
            searchOpen={searchOpen}
            conditionsInRow={conditionsInRow}
            filterChips={filterChips}
            showCount={countIn === 'toolbar'}
            linkComponent={linkComponent}
          />
        </div>
        <div data-slot="body" className={cn('flex flex-col gap-4 md:flex-row', fill ? 'md:min-h-0 md:flex-1' : 'md:items-start')}>
          <div data-slot="main" className={cn('flex min-w-0 flex-1 flex-col gap-3', fill && 'md:min-h-0')}>
            {/* Always there, so that showing the overlay keeps the content and its scroll position. */}
            <div data-slot="content-frame" className={cn('flex min-w-0 flex-col', fill && 'md:min-h-0 md:flex-1')}>
              {/*
                A table or row list shrinks to this height and scrolls itself; any other content scrolls here. The
                area is positioned, so what is positioned inside the content scrolls with it.
              */}
              <div
                ref={setContentRef}
                data-slot="content"
                data-view-type={activeKey}
                // A target for the focus, not a stop of the Tab key.
                tabIndex={-1}
                onClick={detail?.onContentClick}
                onKeyDown={detail?.onContentKeyDown}
                onKeyDownCapture={detail?.onContentKeyDownCapture}
                className={cn('outline-none', fill && cn('md:relative md:flex md:min-h-0 md:flex-1 md:flex-col md:overflow-y-auto', SCROLLBAR_ROOM), fill && tooLow && MIN_CONTENT_CLASS)}
              >
                {activeKey !== undefined ? content[activeKey] : null}
              </div>
              {overlay != null && overlay !== false && (
                <div data-slot="content-overlay" className="pointer-events-none sticky bottom-0 z-20 h-0">
                  <div className="absolute inset-x-0 bottom-3 flex justify-center px-3">
                    <div className="pointer-events-auto max-w-full">{overlay}</div>
                  </div>
                </div>
              )}
            </div>
            {bulkActions && <BulkActionBar actions={bulkActions} linkComponent={linkComponent} returnFocus={returnFocus} />}
            <ListFooter pageSize={pageSize} totals={totals} showCount={countIn === 'footer'} />
          </div>
          {detail?.beside === 'content' && detail.panel}
          {hasAside && (
            <ListAside title={title} open={asideOpen} onOpenChange={setAsideOpen} toggle="narrow" className={cn(fill && 'md:max-h-full md:overflow-y-auto')}>
              {aside}
            </ListAside>
          )}
        </div>
      </div>
    </SortShownProvider>
  )

  const pageElement = (
    <Page {...page} data-layout={layout} data-too-low={(fill && tooLow) || undefined} className={cn(fill && 'md:flex md:flex-col', fills && 'md:h-full', className)}>
      {detail ? (
        <div
          data-slot="list-detail"
          className={cn('flex flex-col gap-4 lg:flex-row', fill ? 'md:min-h-0 md:flex-1' : 'lg:items-start')}
        >
          {listElement}
          {detail.beside === 'page' && detail.panel}
        </div>
      ) : (
        listElement
      )}
    </Page>
  )

  // The page is exactly as high as its container: the frame keeps the slide of its mount animation from scrolling it.
  const framed = fill ? (
    <div ref={frameRef} data-slot="list-page-frame" className={cn(fills && 'md:h-full md:overflow-hidden', hasFacets && 'min-w-0 flex-1')}>
      {pageElement}
    </div>
  ) : hasFacets ? (
    <div className="min-w-0 flex-1">{pageElement}</div>
  ) : (
    pageElement
  )

  return (
    <CollectionProvider collection={collection}>
      <ListPageProvider value={context}>
        {hasFacets ? (
          <div data-slot="list-page-with-facets" className={cn('flex', fill ? 'items-stretch md:h-full' : 'items-start')}>
            {framed}
            {facetColumnWide ? (
              <FacetColumn title={facetsName} fill={fill} surface={facetsSurface}>
                {facets}
              </FacetColumn>
            ) : (
              <FacetSheet title={facetsName} description={facetsDescription} open={facetsOpen} onOpenChange={setFacetsOpen}>
                {facets}
              </FacetSheet>
            )}
          </div>
        ) : (
          framed
        )}
      </ListPageProvider>
    </CollectionProvider>
  )
}
