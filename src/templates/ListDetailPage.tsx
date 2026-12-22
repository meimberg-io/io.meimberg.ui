'use client'

// ListDetailPage — the page type ST-02: every zone of `ListPage`, and beside
// them, below the page header, the detail area with the open entry. From `lg`
// on the area stands beside the list at a fixed width while an entry is open;
// without one the list takes the whole width. Below `lg` the open entry is a
// sheet from the right. Beside an open entry, the columns of the table whose
// fields have `hideBesideDetail` step back.
// The list keeps a least width beside the area (`minListWidth`): where the
// page is narrower than both together, e.g. beside the app's sidebar just
// above `lg`, the entry opens as the sheet too. The page measures the width it
// has, not the window's; it is the same whether the area is open or not.
//
// With `detailBeside="content"` the area stands under the views and the
// toolbar, beside the content only, so they keep their width when it opens.
//
// The open entry is its own state, not part of the collection's (`?open=`
// with `useUrlDetail`): controlled with `openId` and `onOpenIdChange`, or the
// page's own; an entry the loaded rows do not hold, e.g. on another page in
// server mode, comes as `openRow`. A click on a row, Enter on the focused row
// and the content's `onRowOpen` open an entry; the close button and Escape
// close it and hand the
// focus back to its row. Switching or closing while the detail holds unsaved
// changes asks first, through the leave guards of the page (R-17). The list
// marks the open entry and keeps it in view.
//
// With several entries selected the area shows a hint instead of fields. In
// the work-through variant every action of the panel opens the next entry
// once it is done (`idAfter`), in the order the list showed before the
// action; the list keeps its filters, sorting and position.
//
// Keyboard: with an entry open, J and K open the next and previous entry in
// the order the list shows, X selects it and Escape closes it, wherever the
// focus is on the page (see `internal/list-page/ListKeyboard`).

import {
  Fragment,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import * as SheetPrimitive from '@radix-ui/react-dialog'
import {AnimatePresence} from 'motion/react'
import * as m from 'motion/react-m'
import {IconButton} from '../atoms/IconButton'
import {ListDetailProvider, ListPageDetailProvider, type ListPageDetail, type TileFit} from '../hooks/list-detail-context'
import type {Collection} from '../hooks/use-collection'
import {useLabels, useUiLocale} from '../i18n/context'
import {fillLabel} from '../internal/collection/labels'
import {MOTION_DURATION, MOTION_EASE, MotionScope} from '../internal/motion'
import {rowItemKey} from '../internal/data-table/list-model'
import {arrangeRows} from '../lib/collection-rows'
import {cn} from '../lib/cn'
import {requestLeave} from '../lib/leave-guard'
import {idAfter} from '../lib/record'
import type {ListDetailContextValue, ListDetailPageLabels, ListDetailPageProps} from '../lib/record-components'
import type {IconComponent} from '../lib/variants'
import {DEFAULT_DETAIL_PANEL_LABELS} from '../organisms/DetailPanel'
import {CloseIcon, ListChecks, SearchX} from '../particles/icons'
import {Skeleton} from '../ui/skeleton'
import {SheetOverlay, SheetPortal} from '../ui/sheet'
import {ListPage} from './ListPage'

export type {ListDetailContextValue, ListDetailPageLabels, ListDetailPageProps} from '../lib/record-components'

const defaultLabels: ListDetailPageLabels = {
  selected: '{count} selected',
  selectedHint: 'Choose a single entry to see its details.',
  notFound: 'This entry could not be found.',
}

/**
 * Without a fixed `panelWidth` the area takes the minor part of the golden section of the row (38.2 %), held between
 * 360 and 560 px, so list and detail keep the same proportion on every screen.
 */
const GOLDEN_MINOR = 0.382
const PANEL_MIN = 360
const PANEL_MAX = 560
const GOLDEN_PANEL_WIDTH = `clamp(${PANEL_MIN}px, ${GOLDEN_MINOR * 100}%, ${PANEL_MAX}px)`

function goldenPanelWidth(rowWidth: number): number {
  return Math.min(PANEL_MAX, Math.max(PANEL_MIN, rowWidth * GOLDEN_MINOR))
}

/**
 * Beside tiles that hold their width, the area takes the width that leaves the list room for whole columns at their
 * usual gap, so the row beside it is spaced as without it: of the column counts that leave the area its least width,
 * the one whose area is nearest the golden width. A column is wider than the span between least and largest width,
 * so the area may grow past the largest. `inset`: what of the list's width its grid does not take. Rounded down, so
 * the columns always fit.
 */
export function fittedPanelWidth(rowWidth: number, rowGap: number, fit: TileFit, inset: number): number {
  const golden = goldenPanelWidth(rowWidth)
  const room = rowWidth - rowGap - inset
  let best: number | null = null
  for (let columns = 1; ; columns++) {
    const width = Math.floor(room - (columns * fit.tile + (columns - 1) * fit.gap))
    if (width < PANEL_MIN) break
    if (best === null || Math.abs(width - golden) < Math.abs(best - golden)) best = width
  }
  return best ?? golden
}

/**
 * The least width of the list beside the area: the toolbar keeps search, filter, display and an action in one line,
 * and a row keeps its title beside two or three properties.
 */
const DEFAULT_MIN_LIST_WIDTH = 480

/** Tailwind `lg`: from here on the detail stands beside the list. */
const WIDE_QUERY = '(min-width: 1024px)'

function subscribeWide(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {}
  const query = window.matchMedia(WIDE_QUERY)
  query.addEventListener?.('change', onChange)
  return () => query.removeEventListener?.('change', onChange)
}

function readWide(): boolean {
  return typeof window === 'undefined' || typeof window.matchMedia !== 'function' ? true : window.matchMedia(WIDE_QUERY).matches
}

/** Whether the screen is wide enough for the detail beside the list. The server renders it beside; CSS hides it below `lg` until the client knows. */
function useWide(): boolean {
  return useSyncExternalStore(subscribeWide, readWide, () => true)
}

/**
 * Whether the row of list and area is wide enough for the list's least width beside the area: measured on the row,
 * whose width does not change with the area beside the list or in a sheet. Without layout (no width) it is.
 */
function useRoom(content: HTMLElement | null, panelWidth: number | undefined, minListWidth: number): {roomy: boolean; rowWidth: number; rowGap: number} {
  const [room, setRoom] = useState({roomy: true, rowWidth: 0, rowGap: 0})
  useLayoutEffect(() => {
    const row = content?.closest<HTMLElement>('[data-slot="list-detail"]')
    if (row == null) return
    const measure = () => {
      const width = row.clientWidth
      const gap = Number.parseFloat(getComputedStyle(row).columnGap) || 0
      const roomy = width === 0 || width >= minListWidth + gap + (panelWidth ?? goldenPanelWidth(width))
      setRoom(current => (current.roomy === roomy && current.rowWidth === width && current.rowGap === gap ? current : {roomy, rowWidth: width, rowGap: gap}))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(row)
    return () => observer.disconnect()
  }, [content, panelWidth, minListWidth])
  return room
}

/**
 * The ids of the rows in the order the content shows them: sorted by the state and group after group, as table, row
 * list and tiles order them. Server mode and a collection that pages in the client hand the rows out in that order.
 */
function displayOrder<Row>(collection: Collection<Row>, locale: string): string[] {
  const {rows, fields, state, getRowId} = collection
  if (collection.mode === 'server' || collection.pageSize !== undefined) return rows.map(getRowId)
  return arrangeRows(rows, fields, state, {locale, today: collection.today, weekStartsOn: collection.weekStartsOn}).rows.map(getRowId)
}

/** What a click inside a row belongs to rather than to the row. */
const INTERACTIVE = 'a[href], button, input, select, textarea, label, [role="button"], [role="checkbox"], [role="menuitem"], [contenteditable="true"]'

/** Where Escape belongs to the control that has the focus, e.g. to restore an input's value. */
const KEEPS_ESCAPE = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="combobox"], [role="listbox"], [role="menu"]'

/** The row element of the content around `target`: a table row or a card of the table; `null` elsewhere. */
function rowElementOf(target: EventTarget | null, content: HTMLElement): HTMLElement | null {
  if (!(target instanceof Element)) return null
  const element = target.closest<HTMLElement>('[data-key^="row:"]')
  return element !== null && content.contains(element) ? element : null
}

function findRowElement(content: HTMLElement | null, id: string): HTMLElement | undefined {
  const key = rowItemKey(id)
  return Array.from(content?.querySelectorAll<HTMLElement>('[data-key]') ?? []).find(element => element.dataset.key === key)
}

type PendingFocus = {kind: 'row'; id: string} | {kind: 'panel'} | {kind: 'content'}

export function ListDetailPage<Row>({
  detail,
  openId: givenOpenId,
  openRow: givenOpenRow,
  defaultOpenId = null,
  onOpenIdChange,
  fullHref,
  onOpenFull,
  workThrough = false,
  panelWidth,
  minListWidth = DEFAULT_MIN_LIST_WIDTH,
  detailBeside = 'page',
  labels,
  ...list
}: ListDetailPageProps<Row>) {
  const l = useLabels('listDetailPage', defaultLabels, labels)
  const panelLabels = useLabels('detailPanel', DEFAULT_DETAIL_PANEL_LABELS)
  const {collection} = list
  const fill = (list.layout ?? 'fill') === 'fill'
  const [contentElement, setContentElement] = useState<HTMLDivElement | null>(null)
  const {roomy, rowWidth, rowGap} = useRoom(contentElement, panelWidth, minListWidth)
  // The tiles of the list as they fill the row, with what of the list's width their grid did not take.
  const [tileFit, setTileFit] = useState<{fit: TileFit; inset: number} | null>(null)
  const rowWidthNow = useRef(rowWidth)
  useLayoutEffect(() => {
    rowWidthNow.current = rowWidth
  })
  const fitTiles = useCallback((fit: TileFit) => {
    const inset = Math.max(0, rowWidthNow.current - fit.grid)
    setTileFit(current =>
      current !== null && current.inset === inset && current.fit.tile === fit.tile && current.fit.gap === fit.gap && current.fit.grid === fit.grid ? current : {fit, inset},
    )
  }, [])
  const wide = useWide() && roomy
  // The area stands beside the list until it has driven out, not only while an entry is open: the list keeps its
  // layout meanwhile and changes it once the area is gone.
  const [leaving, setLeaving] = useState(false)
  const locale = useUiLocale()

  const [ownOpenId, setOwnOpenId] = useState<string | null>(defaultOpenId)
  const controlled = givenOpenId !== undefined
  const openId = controlled ? givenOpenId : ownOpenId
  const [shownId, setShownId] = useState(openId)
  if (openId !== shownId) {
    setShownId(openId)
    if (openId === null && wide) setLeaving(true)
  }
  const {allRows, getRowId} = collection
  const openRow = useMemo(() => {
    if (openId === null) return undefined
    const loaded = allRows.find(row => getRowId(row) === openId)
    if (loaded !== undefined) return loaded
    // Server mode: the entry may lie on a page that is not loaded; the app hands it in.
    return givenOpenRow != null && getRowId(givenOpenRow) === openId ? givenOpenRow : undefined
  }, [openId, allRows, getRowId, givenOpenRow])
  const order = useMemo(() => displayOrder(collection, locale), [collection, locale])

  const contentRef = useRef<HTMLDivElement | null>(null)
  const setContent = useCallback((element: HTMLDivElement | null) => {
    contentRef.current = element
    setContentElement(element)
  }, [])
  const panelRef = useRef<HTMLDivElement | null>(null)
  const pendingFocus = useRef<PendingFocus | null>(null)

  // What the callbacks read; they run from events and promises after the commit that wrote these values.
  const latest = useRef({openId, order, controlled, onOpenIdChange, allRows, getRowId, fullHref, onOpenFull})
  // The order the list had the last time it held the open entry: the order before an action took the entry out.
  const orderWithOpen = useRef<readonly string[]>(order)
  useLayoutEffect(() => {
    latest.current = {openId, order, controlled, onOpenIdChange, allRows, getRowId, fullHref, onOpenFull}
    if (openId !== null && order.includes(openId)) orderWithOpen.current = order
  })

  const commit = useCallback((id: string | null, focus: PendingFocus | null) => {
    const current = latest.current
    pendingFocus.current = focus
    // A second change in the same event builds on this one.
    current.openId = id
    if (!current.controlled) setOwnOpenId(id)
    current.onOpenIdChange?.(id)
  }, [])

  /** Opens `id`, or closes with `null`, once every leave guard of the page lets the user go. */
  const change = useCallback(
    async (id: string | null, focus: PendingFocus | null): Promise<boolean> => {
      if (id === latest.current.openId) return true
      if (!(await requestLeave())) return false
      commit(id, focus)
      return true
    },
    [commit],
  )

  const open = useCallback((id: string) => void change(id, null), [change])
  const close = useCallback(() => {
    const previous = latest.current.openId
    void change(null, previous === null ? null : {kind: 'row', id: previous})
  }, [change])
  const advance = useCallback(() => {
    const current = latest.current.openId
    if (current === null) return
    const base = orderWithOpen.current.includes(current) ? orderWithOpen.current : latest.current.order
    const next = idAfter(base, current, latest.current.order)
    const panel = panelRef.current
    const focusInPanel = panel !== null && panel.contains(document.activeElement)
    void change(next, next === null ? {kind: 'content'} : focusInPanel ? {kind: 'panel'} : null)
  }, [change])

  const step = useCallback(
    (direction: 1 | -1) => {
      const current = latest.current
      if (current.openId === null) return
      const index = current.order.indexOf(current.openId)
      const next = index < 0 ? undefined : current.order[index + direction]
      if (next === undefined) return
      const content = contentRef.current
      const focusInList = content !== null && content.contains(document.activeElement)
      void change(next, focusInList ? {kind: 'row', id: next} : null)
    },
    [change],
  )
  const closeOpen = useCallback(() => {
    if (latest.current.openId === null) return false
    close()
    return true
  }, [close])

  const returnFocus = useCallback(() => {
    const pending = pendingFocus.current
    pendingFocus.current = null
    if (pending === null) return
    if (pending.kind === 'panel') {
      const panel = panelRef.current
      if (panel !== null && !panel.contains(document.activeElement)) panel.focus()
      return
    }
    const content = contentRef.current
    const row = pending.kind === 'row' ? findRowElement(content, pending.id) : undefined
    row?.focus()
    // A card of the narrow table takes no focus itself; the button that opens it does.
    if (row !== undefined && document.activeElement !== row) row.querySelector<HTMLElement>('button, a[href]')?.focus()
    if (row === undefined || !row.contains(document.activeElement)) content?.focus()
  }, [])

  // The sheet hands the focus back itself once it has gone (`onCloseAutoFocus`); the area beside the list stays.
  useLayoutEffect(() => {
    if (wide || pendingFocus.current?.kind !== 'row') returnFocus()
  }, [openId, wide, returnFocus])

  const openFullRow = useCallback((row: Row) => {
    const current = latest.current
    if (current.onOpenFull) {
      current.onOpenFull(row)
      return
    }
    const href = current.fullHref?.(row)
    if (href === undefined) return
    void requestLeave().then(leave => {
      if (leave) window.location.assign(href)
    })
  }, [])

  const rowOf = useCallback((element: HTMLElement): Row | undefined => {
    const id = element.dataset.key?.slice('row:'.length)
    const current = latest.current
    return id === undefined ? undefined : current.allRows.find(row => current.getRowId(row) === id)
  }, [])

  const onContentClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      const element = rowElementOf(event.target, event.currentTarget)
      // An entry of a row list or of tiles opens on its own click.
      if (element === null || element.dataset.slot === 'entry' || event.defaultPrevented) return
      const target = event.target as Element
      if (target.closest(INTERACTIVE) || target.closest('td')?.querySelector('[role="checkbox"]')) return
      if (window.getSelection()?.toString()) return
      const id = element.dataset.key?.slice('row:'.length)
      if (id !== undefined) open(id)
    },
    [open],
  )

  const onContentKeyDownCapture = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return
      const current = latest.current
      if (current.onOpenFull === undefined && current.fullHref === undefined) return
      const element = rowElementOf(event.target, event.currentTarget)
      const row = element === null ? undefined : rowOf(element)
      if (row === undefined) return
      event.preventDefault()
      event.stopPropagation()
      openFullRow(row)
    },
    [rowOf, openFullRow],
  )

  const onContentKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== 'Escape' || event.defaultPrevented || latest.current.openId === null) return
      if (rowElementOf(event.target, event.currentTarget) !== event.target) return
      event.preventDefault()
      close()
    },
    [close],
  )

  /** Escape inside the detail closes it, unless a control holds the focus that takes Escape itself. */
  const closesOnEscape = (target: EventTarget | null) => !(target instanceof Element && target.closest(KEEPS_ESCAPE))

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || event.defaultPrevented || !event.currentTarget.contains(event.target as Node)) return
    if (latest.current.openId === null || !closesOnEscape(event.target)) return
    event.preventDefault()
    close()
  }

  const context = useMemo<ListDetailContextValue>(
    () => ({
      openId,
      open,
      close,
      advance,
      workThrough,
      fullHref: openRow !== undefined && fullHref ? fullHref(openRow) : undefined,
      onOpenFull: openRow !== undefined && onOpenFull ? () => onOpenFull(openRow) : undefined,
    }),
    [openId, open, close, advance, workThrough, openRow, fullHref, onOpenFull],
  )

  const several = collection.selection.length > 1
  let area: ReactNode
  if (several) {
    area = <AreaMessage icon={ListChecks} title={fillLabel(l.selected, {count: collection.selection.length})} description={l.selectedHint} />
  } else if (openRow !== undefined) {
    // Keyed by the entry: a form in the detail starts over for every entry. It changes in place, without a fade: a
    // header that blinks between two entries reads as flicker.
    area = <Fragment key={openId}>{detail(openRow)}</Fragment>
  } else if (collection.loading) {
    area = <AreaLoading />
  } else {
    area = <AreaMessage icon={SearchX} description={l.notFound} onClose={close} closeLabel={panelLabels.close} />
  }

  let panel: ReactNode = null
  if (wide) {
    // Without an open entry there is no area: the list takes the whole width. The layout changes once, to its final
    // state, and only the area moves, by transform: it drives in from the right, and the list takes its columns at
    // once. Closing runs the other way, the layout changing once the area is out. An animated width would lay out the
    // whole page in every frame. A Bézier curve, not a spring (which becomes a `linear()` curve): every browser hands
    // it to the compositor, so the slide stays even while opening the entry keeps the main thread busy.
    const width =
      panelWidth ?? (rowWidth > 0 ? (tileFit === null ? goldenPanelWidth(rowWidth) : fittedPanelWidth(rowWidth, rowGap, tileFit.fit, tileFit.inset)) : undefined)
    panel = (
      <MotionScope>
        <AnimatePresence initial={false} onExitComplete={() => setLeaving(false)}>
          {openId !== null && (
            <m.div
              key="detail-area"
              ref={panelRef}
              data-slot="detail-area"
              tabIndex={-1}
              style={{width: width ?? GOLDEN_PANEL_WIDTH}}
              initial={{transform: 'translateX(100%)', opacity: 0}}
              animate={{transform: 'translateX(0%)', opacity: 1, transition: {duration: MOTION_DURATION.slow, ease: MOTION_EASE.out}}}
              exit={{transform: 'translateX(100%)', opacity: 0, transition: {duration: MOTION_DURATION.base, ease: MOTION_EASE.in}}}
              className={cn(
                'surface-card hidden shrink-0 flex-col overflow-hidden outline-none lg:flex',
                fill ? 'lg:min-h-0' : 'lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)]',
              )}
              onKeyDown={onPanelKeyDown}
            >
              <div data-slot="detail-frame" className="flex min-h-0 flex-1 flex-col">
                {area}
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </MotionScope>
    )
  } else {
    // A sheet for the entry; a selection of several has the bulk action bar and needs no sheet.
    const sheetOpen = openId !== null && !several
    panel = (
      <SheetPrimitive.Root
        open={sheetOpen}
        onOpenChange={next => {
          if (!next) close()
        }}
      >
        <SheetPortal>
          <SheetOverlay />
          <SheetPrimitive.Content
            ref={panelRef}
            data-slot="detail-sheet"
            aria-describedby={undefined}
            className="fixed inset-y-0 right-0 z-50 flex h-full w-full flex-col border-l bg-card shadow-modal outline-none motion-panel data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:animate-in data-[state=open]:slide-in-from-right sm:max-w-md"
            onEscapeKeyDown={event => {
              // Radix hears Escape before the controls do; a control that takes Escape itself keeps it.
              event.preventDefault()
              if (closesOnEscape(event.target)) close()
            }}
            onCloseAutoFocus={event => {
              event.preventDefault()
              returnFocus()
            }}
          >
            <SheetPrimitive.Title className="sr-only">{panelLabels.region}</SheetPrimitive.Title>
            <MotionScope>{area}</MotionScope>
          </SheetPrimitive.Content>
        </SheetPortal>
      </SheetPrimitive.Root>
    )
  }

  const pageDetail: ListPageDetail = {
    panel,
    beside: detailBeside,
    openRowId: openId,
    besideOpen: wide && (openId !== null || leaving),
    setContent,
    onContentClick,
    onContentKeyDown,
    onContentKeyDownCapture,
    step,
    closeOpen,
    opensFully: fullHref !== undefined || onOpenFull !== undefined,
    fitTiles,
  }

  const onRowOpen = useCallback((row: Row) => open(getRowId(row)), [open, getRowId])

  return (
    <ListDetailProvider value={context}>
      <ListPageDetailProvider value={pageDetail}>
        <ListPage<Row> {...list} labels={labels} onRowOpen={onRowOpen} />
      </ListPageDetailProvider>
    </ListDetailProvider>
  )
}

interface AreaMessageProps {
  icon: IconComponent
  title?: string
  description: string
  onClose?: () => void
  closeLabel?: string
}

/** What the detail area says in place of a record: nothing open, several selected, not found. */
function AreaMessage({icon: Icon, title, description, onClose, closeLabel}: AreaMessageProps) {
  return (
    <div data-slot="detail-message" className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
      {onClose && (
        <IconButton aria-label={closeLabel} title={closeLabel} className="absolute top-3 right-3" onClick={onClose}>
          <CloseIcon aria-hidden />
        </IconButton>
      )}
      <Icon aria-hidden className="size-8 text-faint" />
      {title !== undefined && <p className="body font-medium text-foreground">{title}</p>}
      <p className="caption max-w-xs text-muted-foreground">{description}</p>
    </div>
  )
}

function AreaLoading() {
  return (
    <div data-slot="detail-loading" aria-busy className="flex flex-col gap-3 p-4">
      <Skeleton className="h-3 w-16" />
      <Skeleton className="h-5 w-2/3" />
      <div className="mt-4 flex flex-col gap-3">
        {[0, 1, 2, 3].map(index => (
          <Skeleton key={index} className="h-4 w-full" />
        ))}
      </div>
    </div>
  )
}
