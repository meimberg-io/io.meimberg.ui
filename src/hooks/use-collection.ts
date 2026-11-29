'use client'

// The state of one collection (R-02): active view, filters, search, sorting,
// grouping, columns, column widths, density, view type, page and selection. Every zone of a
// list page reads and writes the object this hook returns, so a second place
// for a filter cannot exist.
//
// The snapshot is the hook's own state, or controlled through `snapshot` and
// `onSnapshotChange`, e.g. by the address (`@meimberg/ui/next`). Views the
// user saves are controlled through `userViews` and `onUserViewsChange`; where
// they are stored is the app's choice (`useLocalStorageViews` for the browser).
// The selection is the hook's own state as well, or controlled through
// `selection` and `onSelectionChange`.

import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react'
import {useDateLocale, useLabels, useUiLocale, useUiTimeZone} from '../i18n/context'
import {defaultLabels as tableLabels} from '../internal/data-table/labels'
import type {DataTableServerGroup, DataTableTotals} from '../internal/data-table/types'
import {
  aggregateRows,
  DEFAULT_COLLECTION_STATE,
  defaultViewId,
  isStateDirty,
  pageCountOf,
  pageRows,
  resolveViewState,
  toggleFilterValue as toggleValue,
  weekStartOf,
} from '../lib/collection'
import {arrangeRows, matchRows} from '../lib/collection-rows'
import {pageFilterFieldIds, pinnedFiltersOf, withoutPageFilters, withPageFilters} from '../lib/collection-state'
import type {
  CollectionDefaults,
  CollectionDensity,
  CollectionSnapshot,
  CollectionSort,
  CollectionState,
  CollectionView,
  FilterCondition,
  FilterOperator,
  QuickFilterGroup,
  WeekStart,
} from '../lib/collection'
import {isoDay, startOfIsoDay} from '../lib/date-presets'
import {getFieldReference, getFieldValue, type FieldDefinition} from '../lib/fields'

export interface CollectionError {
  title?: string
  description?: string
  onRetry?: () => void
}

/** Where an uncontrolled collection starts: a view and what deviates from it. */
export interface CollectionStart {
  /**
   * Id of the view. Default: `defaultView`, else the first view. An unknown id and `null`, which a snapshot of a
   * collection without views carries, fall back to that default; a snapshot from `onSnapshotChange` is a start.
   */
  view?: string | null
  /** The part of the state that deviates from the view at the start. */
  state?: Partial<CollectionState>
  /** 1-based page. Default 1. */
  page?: number
}

/** The user a collection is shown to. */
export interface CollectionUser {
  id: string
  label: string
}

/**
 * Count and aggregates over every row that matches, for a collection whose
 * `rows` are one page: what a group header and a totals row show.
 */
export interface CollectionSummary {
  totals: DataTableTotals
  /** The groups of the grouping field in display order; absent without grouping. */
  groups?: DataTableServerGroup[]
}

export interface UseCollectionOptions<Row> {
  id: string
  /** The fields; the collection reads them and hands them on as they are. Keep the list stable across renders. */
  fields: readonly FieldDefinition<Row>[]
  /** The rows; the collection reads them and never changes the list. */
  rows: readonly Row[]
  getRowId: (row: Row) => string
  /** Views the app ships (readonly). */
  views?: readonly CollectionView[]
  /** Views the user saved; controlled. Without `onUserViewsChange` saving is not offered. */
  userViews?: readonly CollectionView[]
  onUserViewsChange?: (views: CollectionView[]) => void
  /** Id of the view the app opens the collection with, and which the address leaves out. Default: the first view. */
  defaultView?: string
  /**
   * Id of the view the user chose as default, e.g. from the user's settings; it wins over `defaultView` when it names
   * a view. Controlled: with `onUserDefaultViewChange` the view menu offers "Set as default".
   */
  userDefaultView?: string | null
  /** Reports the view the user chose as default; `null` when the choice goes back to the app's `defaultView`. */
  onUserDefaultViewChange?: (viewId: string | null) => void
  /**
   * State under every view, and the pinned filters of every view without `pinnedFilters` of its own, a view the user
   * saves included. Whoever reads the snapshot from the address passes the same defaults there.
   */
  defaults?: CollectionDefaults
  /** View types this collection offers, in order; the first is the default unless `defaults.viewType` names one. */
  viewTypes?: readonly string[]
  /**
   * Controlled snapshot, e.g. from the address. Uncontrolled when omitted. The owner decides: a change it does not
   * take over is gone, and the next change builds on the snapshot it passes.
   */
  snapshot?: CollectionSnapshot
  onSnapshotChange?: (snapshot: CollectionSnapshot) => void
  /** Uncontrolled: the snapshot the collection starts with. Read once; ignored with `snapshot`. */
  defaultSnapshot?: CollectionStart
  /** Controlled selection: the ids of the selected rows. Uncontrolled when omitted. */
  selection?: readonly string[]
  /** Reports a selection the user or a zone has set, controlled or not. */
  onSelectionChange?: (selection: string[]) => void
  /** Uncontrolled: the ids selected at the start. Read once; ignored with `selection`. */
  defaultSelection?: readonly string[]
  /**
   * Rows per page; the page itself is `snapshot.page`. Client mode: `rows` is the current page, cut from
   * `filteredRows` in display order (sorted by the state, group after group when grouped). Server mode: `rows`
   * stay as given and the size only yields `pageCount`. Without it a collection has one page. A page beyond the
   * last one becomes the last one, in the snapshot and through `onSnapshotChange`, as soon as the rows are known:
   * not while `loading`, and in server mode only with `total`.
   */
  pageSize?: number
  /** The current user: what the filter value `@me` stands for on person and reference fields. */
  currentUser?: CollectionUser
  /**
   * The label of a reference or person by field id and record id, for a filter chip whose record is not among the
   * loaded rows, e.g. after a reload in server mode. Asked first; the labels of loaded rows answer otherwise.
   */
  referenceLabel?: (fieldId: string, id: string) => string | undefined
  /** `client` (default): the hook filters and searches `rows`. `server`: `rows` are the answer to the snapshot. */
  mode?: 'client' | 'server'
  /** Server mode: number of rows that match, for footer and paging. */
  total?: number
  /**
   * Server mode: cursor paging. The cursor of the rows after the given ones, `null` when they are the last. With it
   * the footer offers "Load more", which sets `snapshot.after` (the address writes it as `after=`), and the
   * collection keeps the rows it was given before while the rest of the state stays: the rows of each cursor are
   * added to them, a row with an id it holds already replaces that one. While `loading` the rows it holds stay as they
   * are, so that the rows of the cursor before do not stand in for the answer.
   */
  nextCursor?: string | null
  /**
   * Server mode: the number of rows of the active view without the filters and the search of the state, its base
   * filters applied. A content tells with it whether nothing is there or nothing matches.
   */
  unfilteredTotal?: number
  loading?: boolean
  error?: CollectionError | null
  /**
   * The day date presets and `due` groups are resolved against. Default: now, in the time zone of the runtime. An
   * app that renders on a server passes the user's day, or the server and the browser may read two different days.
   */
  today?: Date
  /**
   * The number of rows each view shows, for the view tabs. `true`, client mode: counted over `rows` with the
   * filters and the search the view itself stores; the search typed into the toolbar and any other deviation from
   * a view do not count, so a tab says what a click on it leads to. A record by view id: the numbers of the app,
   * which is how server mode gets them; a view without an entry shows none.
   */
  viewCounts?: boolean | Record<string, number>
  /**
   * The number of rows behind each chip of a filter shown as chips (`filterAs: 'chips'` at the field). `true`,
   * client mode: counted over the rows that match the search and every filter except the one on the chip's field.
   * A record by field id, then by filter value (option value, record id, `true`, or the key of a date chip): the
   * numbers of the app, which is how server mode gets them; a field without an entry shows none.
   */
  filterCounts?: boolean | Record<string, Record<string, number>>
}

export interface Collection<Row> {
  id: string
  fields: FieldDefinition<Row>[]
  mode: 'client' | 'server'
  snapshot: CollectionSnapshot
  /** `snapshot.state`. */
  state: CollectionState
  activeView: CollectionView | null
  /** The resolved state of the active view. */
  baseState: CollectionState
  /**
   * Field ids whose quick filters the toolbar shows: the `pinnedFilters` of the active view, else those of
   * `defaults`. They are no part of the state.
   */
  pinnedFilters: string[]
  /** `defaults.quickFilterGroups`: the captions the toolbar groups its quick filters under. */
  quickFilterGroups: readonly QuickFilterGroup[]
  /** Whether the state deviates from the active view. */
  dirty: boolean
  /** Shipped views, then the user's. Shipped views carry `readonly: true`. */
  views: CollectionView[]
  viewTypes: string[]
  /** The view the collection opens with: the user's default view when it names a view, else the app's; `null` without views. */
  defaultView: string | null
  /** The `userDefaultView` option when it names a view, else `null`. */
  userDefaultView: string | null
  /** Makes a view the user's default; `null` goes back to the app's. Absent without `onUserDefaultViewChange`. */
  setUserDefaultView?: (viewId: string | null) => void
  /**
   * The base filters of the active view: they hold beside `state.filters` and are no part of the state. Client mode
   * applies them to the rows; a server applies `appliedFilters(snapshot, views)`.
   */
  baseFilters: FilterCondition[]

  /** Activates a view and resets the state to it. An unknown id is ignored. */
  setView: (id: string) => void
  setFilters: (filters: FilterCondition[]) => void
  toggleFilterValue: (fieldId: string, value: string, operator?: FilterOperator) => void
  setSearch: (search: string) => void
  setSort: (sort: CollectionSort[]) => void
  setGrouping: (fieldId: string | null) => void
  setColumns: (columns: string[] | null) => void
  /** Sets the column widths in px by field id; a field without an entry has the width of its definition. */
  setColumnSizes: (columnSizes: Record<string, number>) => void
  setDensity: (density: CollectionDensity) => void
  setViewType: (viewType: string) => void
  /** Sets one display option; `null` removes it. */
  setDisplay: (key: string, value: string | null) => void
  setPage: (page: number) => void
  resetToView: () => void

  /** Overwrites the active view with the current state. Absent when saving is not possible; does nothing on a readonly view. */
  saveView?: () => void
  /** Saves the current state as a new view, activates it and returns its id. Absent when saving is not possible. */
  saveViewAs?: (label: string) => string
  /** Absent when saving is not possible; does nothing on a readonly view. */
  renameView?: (id: string, label: string) => void
  /** Deletes a view of the user; the default view takes over when it was active. Absent when saving is not possible. */
  deleteView?: (id: string) => void

  /**
   * The rows the content shows. Client mode: `filteredRows`, or with `pageSize` the current page of them in display
   * order. Server mode: the rows as given.
   */
  rows: Row[]
  /** Client mode: `allRows` after filters and search, across all pages. Server mode: the rows as given. */
  filteredRows: Row[]
  allRows: Row[]
  /**
   * Client mode: the rows that match the search and every filter except those on `fieldId`, which is what a
   * breakdown by that field counts. Server mode: the rows as given.
   */
  rowsIgnoringFilter: (fieldId: string) => Row[]
  /** Number of rows that match: `filteredRows.length` in client mode, the `total` option in server mode. */
  total: number
  /**
   * The number of rows of the active view without the filters and the search of the state, its base filters
   * applied: counted in client mode, the `unfilteredTotal` option in server mode.
   */
  unfilteredTotal: number | undefined
  /** Cursor paging: the `nextCursor` option, `null` after the last rows; `undefined` without cursor paging. */
  nextCursor: string | null | undefined
  /** Cursor paging: the cursor the rows the collection holds start after, `null` when they start with the first row. */
  startsAfter: string | null
  /** Cursor paging: loads the rows after `nextCursor`. Does nothing without one. */
  loadMore: () => void
  /**
   * Cursor paging: shows the rows from the first one again, also to load them anew after the data changed. The rows
   * the collection holds stay while `loading`, until the rows of the first cursor replace all of them.
   */
  loadFromStart: () => void
  /**
   * Takes rows out of `allRows` by id, e.g. after they were archived, without loading the list anew; with cursor
   * paging the rows of earlier cursors stay where they are. A row stays out until the app passes new `rows`: with
   * cursor paging an answer that brings it again, otherwise the app's own list without it.
   */
  removeRows: (ids: readonly string[]) => void
  /** The `pageSize` option when it is a number of at least 1. */
  pageSize: number | undefined
  /** Number of pages `total` rows fill with `pageSize`; 1 without paging. `snapshot.page` never lies beyond it once the rows are known. */
  pageCount: number
  /**
   * Client mode with `pageSize`: count and aggregates over `filteredRows`, as a whole and per group. The content
   * passes them on (`groups` and `totals` of `DataTable`) so that a group header and the totals row speak for the
   * whole list, not for the page. `undefined` otherwise: without paging the content works them out from `rows`,
   * in server mode the app passes the server's.
   */
  summary: CollectionSummary | undefined
  /**
   * Ids of the selected rows. Filtering, searching and paging keep the selection. Client mode: an id whose row left
   * `allRows` is dropped. Server mode: `rows` is one page of the answer, so an id stays until it is deselected.
   */
  selection: string[]
  setSelection: (next: string[] | ((current: string[]) => string[])) => void
  /** The selected rows among `allRows`; in server mode the ones that are loaded. */
  selectedRows: Row[]
  clearSelection: () => void
  loading: boolean
  error: CollectionError | null
  getRowId: (row: Row) => string
  /** The day date presets and `due` groups are resolved against; `undefined` for now. Content that groups by itself passes it on. */
  today: Date | undefined
  /** First day of the week of the date locale (0 Sunday … 6 Saturday). */
  weekStartsOn: WeekStart
  currentUser: CollectionUser | undefined
  /**
   * The label of a reference or person: from the `referenceLabel` option, else from a row that is or was loaded,
   * else the label of `currentUser` for its id; `undefined` when nothing knows the record.
   */
  referenceLabel: (fieldId: string, id: string) => string | undefined
  /** The number of rows each view shows, by view id; `undefined` unless the `viewCounts` option asks for them. */
  viewCounts: Record<string, number> | undefined
  /**
   * The `filterCounts` option: `true` when a filter shown as chips counts the rows itself, a record with the
   * numbers of the app by field id, `undefined` for no numbers.
   */
  filterCounts: true | Record<string, Record<string, number>> | undefined
}

const NO_VIEWS: CollectionView[] = []
const NO_SELECTION: string[] = []
const NO_FILTERS: FilterCondition[] = []
const NO_QUICK_FILTER_GROUPS: readonly QuickFilterGroup[] = []
const DEFAULT_VIEW_TYPES = [DEFAULT_COLLECTION_STATE.viewType]

/** Keeps the previous reference while a prop that is plain data has the same content, e.g. an array literal in JSX. */
function useStableData<T>(value: T): T {
  const [stable, setStable] = useState(value)
  if (stable === value) return stable
  if (JSON.stringify(stable) === JSON.stringify(value)) return stable
  setStable(value)
  return value
}

function withoutUndefined<T extends object>(value: T | undefined): Partial<T> {
  if (value === undefined) return {}
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as Partial<T>
}

function sameIds(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index])
}

/** The view a collection opens with: the user's default when it names a view, else the app's, else the first view. */
function openingViewId(views: readonly CollectionView[], userDefault: string | null | undefined, appDefault: string | undefined): string | null {
  return userDefault != null && views.some(view => view.id === userDefault) ? userDefault : defaultViewId(views, appDefault)
}

/** The rows a cursor chain holds: those of the cursors loaded so far under the same state, by id. */
interface CursorChain<Row> {
  key: string
  start: string | null
  rows: Row[]
  ids: Map<string, number>
  /** The rows last given and the cursor they came in for. */
  answer: Row[]
  answerAfter: string | null
}

/**
 * The chain after `rows` came in for the cursor `after`: a chain that starts again from `rows` when the cursor is
 * the first one or the state changed, else the rows it holds with those of `rows` added or put in place by id.
 * `previous` itself when nothing changed, and while the answer for the cursor is still to come under the same state:
 * the rows are `pending`, or they are the ones that came in for the cursor before.
 */
function nextCursorChain<Row>(
  previous: CursorChain<Row> | null,
  rows: Row[],
  after: string | null,
  key: string,
  idOf: (row: Row) => string,
  pending: boolean,
): CursorChain<Row> {
  if (previous !== null && previous.key === key && (pending || (rows === previous.answer && after !== previous.answerAfter))) return previous
  if (after === null || previous === null || previous.key !== key) {
    if (previous !== null && previous.key === key && previous.start === after && previous.rows === rows) return previous
    return {key, start: after, rows, ids: new Map(rows.map((row, index) => [idOf(row), index])), answer: rows, answerAfter: after}
  }
  let next: {rows: Row[]; ids: Map<string, number>} | null = null
  for (const row of rows) {
    const id = idOf(row)
    const at = (next ?? previous).ids.get(id)
    if (at !== undefined && (next ?? previous).rows[at] === row) continue
    next ??= {rows: [...previous.rows], ids: new Map(previous.ids)}
    if (at === undefined) {
      next.ids.set(id, next.rows.length)
      next.rows.push(row)
    } else next.rows[at] = row
  }
  return next === null ? previous : {...previous, ...next, answer: rows, answerAfter: after}
}

/** The chain without the rows of `ids`; `chain` itself when it holds none of them. */
function withoutRows<Row>(chain: CursorChain<Row>, ids: ReadonlySet<string>, idOf: (row: Row) => string): CursorChain<Row> {
  const rows = chain.rows.filter(row => !ids.has(idOf(row)))
  return rows.length === chain.rows.length ? chain : {...chain, rows, ids: new Map(rows.map((row, index) => [idOf(row), index]))}
}

/** Ids the app took out of the rows it passed as `given`, until it passes others. */
interface RemovedRows<Row> {
  given: Row[]
  ids: ReadonlySet<string>
}

/** The state of `view` with the conditions of the page from `current` (`filterScope: 'page'`) kept. */
function viewStateOnPage<Row>(
  view: CollectionView | undefined,
  defaults: CollectionDefaults,
  fields: readonly FieldDefinition<Row>[],
  current: CollectionState,
): CollectionState {
  const state = resolveViewState(view, defaults, {fields})
  const pageFields = pageFilterFieldIds(fields)
  return pageFields.size === 0 ? state : {...state, filters: withPageFilters(state.filters, current.filters, pageFields)}
}

/** The state a view saves: the conditions of the page are no part of it. */
function stateOfView<Row>(state: CollectionState, fields: readonly FieldDefinition<Row>[]): CollectionState {
  const pageFields = pageFilterFieldIds(fields)
  return {...state, filters: withoutPageFilters(state.filters, pageFields)}
}

function createViewId(taken: Set<string>): string {
  for (;;) {
    const random = globalThis.crypto?.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10)
    const id = `view-${random}`
    if (!taken.has(id)) return id
  }
}

export function useCollection<Row>(options: UseCollectionOptions<Row>): Collection<Row> {
  const {id, mode = 'client', loading = false, error = null, onSnapshotChange, onUserViewsChange} = options
  // The collection hands fields and rows on as the lists they are and changes neither.
  const fields = options.fields as FieldDefinition<Row>[]
  const givenRows = options.rows as Row[]
  const locale = useUiLocale()
  const weekStartsOn: WeekStart = weekStartOf(useDateLocale())
  const timeZone = useUiTimeZone()
  const groupLabels = useLabels('dataTable', tableLabels)

  const shippedViews = useStableData(options.views ?? NO_VIEWS)
  const userViews = useStableData(options.userViews ?? NO_VIEWS)
  const givenDefaults = useStableData(options.defaults)
  const viewTypes = useStableData(options.viewTypes ?? DEFAULT_VIEW_TYPES) as string[]
  const controlledSnapshot = useStableData(options.snapshot)
  const currentUser = useStableData(options.currentUser)
  const givenViewCounts = useStableData(options.viewCounts)
  const givenFilterCounts = useStableData(options.filterCounts)

  const views = useMemo(() => {
    const shipped = shippedViews.map(view => (view.readonly ? view : {...view, readonly: true}))
    const shippedIds = new Set(shipped.map(view => view.id))
    return [...shipped, ...userViews.filter(view => !shippedIds.has(view.id))]
  }, [shippedViews, userViews])

  const defaults = useMemo<CollectionDefaults>(
    () => ({viewType: viewTypes[0] ?? DEFAULT_COLLECTION_STATE.viewType, ...givenDefaults}),
    [viewTypes, givenDefaults],
  )
  const userDefaultView = options.userDefaultView != null && views.some(view => view.id === options.userDefaultView) ? options.userDefaultView : null
  const fallbackViewId = openingViewId(views, userDefaultView, options.defaultView)

  const [ownSnapshot, setOwnSnapshot] = useState<CollectionSnapshot>(() => {
    const start = options.defaultSnapshot
    const startView = views.find(view => view.id === start?.view) ?? views.find(view => view.id === fallbackViewId)
    const page = start?.page
    return {
      view: startView?.id ?? fallbackViewId,
      state: {...resolveViewState(startView, defaults, {fields}), ...withoutUndefined(start?.state)},
      page: page !== undefined && Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1,
    }
  })
  const given = controlledSnapshot ?? ownSnapshot

  const activeView = views.find(view => view.id === given.view) ?? views.find(view => view.id === fallbackViewId) ?? null
  const activeViewId = activeView?.id ?? null
  const {state} = given
  const baseState = useMemo(() => resolveViewState(activeView, defaults, {fields}), [activeView, defaults, fields])
  const baseFilters = activeView?.baseFilters ?? NO_FILTERS
  const pinnedFilters = useStableData(pinnedFiltersOf(activeView, defaults))
  const quickFilterGroups = defaults.quickFilterGroups ?? NO_QUICK_FILTER_GROUPS
  const dirty = useMemo(() => isStateDirty(state, baseState, {fields}), [state, baseState, fields])

  const todayTime = options.today?.getTime()
  const today = useMemo(() => (todayTime === undefined ? undefined : new Date(todayTime)), [todayTime])
  // The day presets and `due` groups resolve against. Without `today` it is the calendar day of this render, so
  // what is filtered and counted with a preset is worked out again once a render falls on a new day.
  const day = isoDay(today ?? new Date())
  const resolvedToday = useMemo(() => today ?? startOfIsoDay(day), [today, day])
  const me = currentUser?.id
  const stateFilters = state.filters
  const filters = useMemo(() => (baseFilters.length === 0 ? stateFilters : [...baseFilters, ...stateFilters]), [baseFilters, stateFilters])
  const search = state.search

  // Rows taken out with `removeRows` stay out of the rows they were taken from; new rows end it.
  const [removed, setRemoved] = useState<RemovedRows<Row> | null>(null)
  if (removed !== null && removed.given !== givenRows) setRemoved(null)
  const keptRows = useMemo(
    () => (removed === null || removed.given !== givenRows ? givenRows : givenRows.filter(row => !removed.ids.has(options.getRowId(row)))),
    [givenRows, removed], // eslint-disable-line react-hooks/exhaustive-deps -- an inline `getRowId` is a new function on every render and reads the same id
  )

  // Cursor paging keeps the rows of earlier cursors while the parts of the state that start the list again stay.
  const cursorPaging = mode === 'server' && options.nextCursor !== undefined
  const after = given.after ?? null
  const chainKey = JSON.stringify([given.view, stateFilters, search, state.sort, state.grouping])
  const [storedChain, setStoredChain] = useState<CursorChain<Row> | null>(null)
  const chain = cursorPaging ? nextCursorChain(storedChain, keptRows, after, chainKey, options.getRowId, loading) : null
  if (chain !== storedChain) setStoredChain(chain)
  const allRows = chain?.rows ?? keptRows
  const startsAfter = chain?.start ?? null

  const filteredRows = useMemo(() => {
    if (mode === 'server') return allRows
    return matchRows(allRows, fields, {filters, search}, {locale, today: resolvedToday, weekStartsOn, me, timeZone})
  }, [mode, allRows, fields, filters, search, resolvedToday, weekStartsOn, me, locale, timeZone])
  const total = mode === 'server' ? (options.total ?? allRows.length) : filteredRows.length
  const unfilteredTotal = useMemo(() => {
    if (mode === 'server') return options.unfilteredTotal
    if (baseFilters.length === 0) return allRows.length
    return matchRows(allRows, fields, {filters: baseFilters, search: ''}, {locale, today: resolvedToday, weekStartsOn, me, timeZone}).length
  }, [mode, options.unfilteredTotal, allRows, fields, baseFilters, resolvedToday, weekStartsOn, me, locale, timeZone])
  const pageSize = options.pageSize !== undefined && Number.isFinite(options.pageSize) && options.pageSize >= 1 ? Math.floor(options.pageSize) : undefined
  const pageCount = pageCountOf(total, pageSize)
  // The rows are known: all of them in client mode, their number in server mode.
  const rowsKnown = !loading && (mode === 'client' || options.total !== undefined)
  const page = rowsKnown && pageSize !== undefined ? Math.min(given.page, pageCount) : given.page

  const snapshot = useMemo(
    () => (given.view === activeViewId && given.page === page ? given : {...given, view: activeViewId, page}),
    [given, activeViewId, page],
  )

  // What the setters read. They are called from events, after the commit that wrote these values.
  const latest = useRef({
    snapshot,
    fields,
    views,
    userViews,
    defaults,
    defaultView: options.defaultView,
    userDefaultView,
    controlled: controlledSnapshot !== undefined,
    onSnapshotChange,
    onUserViewsChange,
    onUserDefaultViewChange: options.onUserDefaultViewChange,
    nextCursor: options.nextCursor,
    getRowId: options.getRowId,
    givenRows,
    referenceLabel: options.referenceLabel,
    currentUser,
  })
  // The snapshot as rendered. In controlled mode it is what the owner passed, whatever the setters reported since.
  const rendered = useRef(snapshot)
  useLayoutEffect(() => {
    rendered.current = snapshot
    latest.current = {
      snapshot,
      fields,
      views,
      userViews,
      defaults,
      defaultView: options.defaultView,
      userDefaultView,
      controlled: controlledSnapshot !== undefined,
      onSnapshotChange,
      onUserViewsChange,
      onUserDefaultViewChange: options.onUserDefaultViewChange,
      nextCursor: options.nextCursor,
      getRowId: options.getRowId,
      givenRows,
      referenceLabel: options.referenceLabel,
      currentUser,
    }
  })

  const commit = useCallback((next: CollectionSnapshot) => {
    const current = latest.current
    // A second setter in the same event builds on this snapshot, not on the rendered one.
    current.snapshot = next
    if (!current.controlled) setOwnSnapshot(next)
    else {
      // The owner of a controlled snapshot may not take the change over. Once the event is over, the setters build
      // on what is rendered again; a render with the new snapshot has written it there by then or does so later.
      queueMicrotask(() => {
        if (latest.current.snapshot === next) latest.current.snapshot = rendered.current
      })
    }
    current.onSnapshotChange?.(next)
  }, [])

  // A page beyond the last one: the snapshot above already reads the last page; the owner of the state hears of it.
  useEffect(() => {
    if (given.page !== page) commit(latest.current.snapshot)
  }, [given.page, page, commit])

  const change = useCallback(
    (patch: Partial<CollectionState>, resetPage: boolean) => {
      const current = latest.current.snapshot
      const page = resetPage ? 1 : current.page
      const keys = Object.keys(patch) as (keyof CollectionState)[]
      if (page === current.page && keys.every(key => Object.is(current.state[key], patch[key]))) return
      const next: CollectionSnapshot = {view: current.view, state: {...current.state, ...patch}, page}
      // What starts the list again starts cursor paging again as well.
      if (!resetPage && current.after !== undefined) next.after = current.after
      commit(next)
    },
    [commit],
  )

  const setView = useCallback(
    (viewId: string) => {
      const {views: known, defaults: under, fields: definitions, snapshot: current} = latest.current
      const view = known.find(entry => entry.id === viewId)
      if (view !== undefined) commit({view: view.id, state: viewStateOnPage(view, under, definitions, current.state), page: 1})
    },
    [commit],
  )
  const resetToView = useCallback(() => {
    const {views: known, defaults: under, snapshot: current, fields: definitions} = latest.current
    commit({view: current.view, state: viewStateOnPage(known.find(entry => entry.id === current.view), under, definitions, current.state), page: 1})
  }, [commit])

  const setFilters = useCallback((filters: FilterCondition[]) => change({filters}, true), [change])
  const toggleFilterValue = useCallback(
    (fieldId: string, value: string, operator?: FilterOperator) =>
      change({filters: toggleValue(latest.current.snapshot.state.filters, fieldId, value, operator)}, true),
    [change],
  )
  const setSearch = useCallback((search: string) => change({search}, true), [change])
  const setSort = useCallback((sort: CollectionSort[]) => change({sort}, true), [change])
  const setGrouping = useCallback((grouping: string | null) => change({grouping}, true), [change])
  const setColumns = useCallback((columns: string[] | null) => change({columns}, false), [change])
  const setColumnSizes = useCallback((columnSizes: Record<string, number>) => change({columnSizes}, false), [change])
  const setDensity = useCallback((density: CollectionDensity) => change({density}, false), [change])
  const setViewType = useCallback((viewType: string) => change({viewType}, false), [change])
  const setDisplay = useCallback(
    (key: string, value: string | null) => {
      const {display} = latest.current.snapshot.state
      if (value === null ? !Object.hasOwn(display, key) : display[key] === value) return
      const next = {...display}
      if (value === null) delete next[key]
      else next[key] = value
      change({display: next}, false)
    },
    [change],
  )
  const loadMore = useCallback(() => {
    const {snapshot: current, nextCursor} = latest.current
    if (typeof nextCursor === 'string' && nextCursor !== '' && current.after !== nextCursor) commit({...current, after: nextCursor})
  }, [commit])
  const loadFromStart = useCallback(() => {
    const current = latest.current.snapshot
    if (current.after !== undefined) commit({view: current.view, state: current.state, page: current.page})
  }, [commit])
  const removeRows = useCallback((ids: readonly string[]) => {
    if (ids.length === 0) return
    const {givenRows: from, getRowId: idOf} = latest.current
    const taken = new Set(ids)
    setRemoved(current => ({given: from, ids: current !== null && current.given === from ? new Set([...current.ids, ...taken]) : taken}))
    setStoredChain(current => (current === null ? current : withoutRows(current, taken, idOf)))
  }, [setStoredChain])
  const setUserDefaultView = useCallback((viewId: string | null) => {
    const current = latest.current
    if (viewId !== null && !current.views.some(view => view.id === viewId)) return
    if (viewId === current.userDefaultView) return
    current.userDefaultView = viewId
    current.onUserDefaultViewChange?.(viewId)
  }, [])
  const setPage = useCallback(
    (page: number) => {
      const current = latest.current.snapshot
      const next = Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1
      if (next !== current.page) commit({...current, page: next})
    },
    [commit],
  )

  const saveView = useCallback(() => {
    const current = latest.current
    const active = current.userViews.find(view => view.id === current.snapshot.view)
    if (active === undefined || active.readonly || !current.views.includes(active)) return
    current.onUserViewsChange?.(
      current.userViews.map(view => (view === active ? {...view, state: stateOfView(current.snapshot.state, current.fields)} : view)),
    )
  }, [])
  const saveViewAs = useCallback(
    (label: string) => {
      const current = latest.current
      const active = current.views.find(view => view.id === current.snapshot.view)
      const view: CollectionView = {
        id: createViewId(new Set(current.views.map(entry => entry.id))),
        label: label.trim(),
        state: stateOfView(current.snapshot.state, current.fields),
        // A view that takes the pinned filters of the defaults hands that on: the new view takes them as well.
        ...(active?.pinnedFilters ? {pinnedFilters: [...active.pinnedFilters]} : {}),
        ...(active?.baseFilters ? {baseFilters: active.baseFilters.map(condition => ({...condition, values: [...condition.values]}))} : {}),
      }
      const userViews = [...current.userViews, view]
      current.userViews = userViews
      current.views = [...current.views, view]
      current.onUserViewsChange?.(userViews)
      commit({...current.snapshot, view: view.id})
      return view.id
    },
    [commit],
  )
  const renameView = useCallback((viewId: string, label: string) => {
    const current = latest.current
    const target = current.userViews.find(view => view.id === viewId)
    if (target === undefined || target.readonly || !current.views.includes(target)) return
    current.onUserViewsChange?.(current.userViews.map(view => (view === target ? {...view, label: label.trim()} : view)))
  }, [])
  const deleteView = useCallback(
    (viewId: string) => {
      const current = latest.current
      const target = current.userViews.find(view => view.id === viewId)
      if (target === undefined || target.readonly || !current.views.includes(target)) return
      const userViews = current.userViews.filter(view => view !== target)
      current.userViews = userViews
      current.views = current.views.filter(view => view !== target)
      current.onUserViewsChange?.(userViews)
      if (current.userDefaultView === viewId) {
        current.userDefaultView = null
        current.onUserDefaultViewChange?.(null)
      }
      if (current.snapshot.view !== viewId) return
      const fallback = openingViewId(current.views, current.userDefaultView, current.defaultView)
      const state = viewStateOnPage(current.views.find(view => view.id === fallback), current.defaults, current.fields, current.snapshot.state)
      commit({view: fallback, state, page: 1})
    },
    [commit],
  )
  const canSave = onUserViewsChange !== undefined

  const rowsIgnoringFilter = useCallback(
    (fieldId: string) => {
      if (mode === 'server' || !state.filters.some(condition => condition.field === fieldId)) return filteredRows
      // The base filters of the view hold whatever is ignored.
      const others = [...baseFilters, ...state.filters.filter(condition => condition.field !== fieldId)]
      return matchRows(allRows, fields, {filters: others, search: state.search}, {locale, today: resolvedToday, weekStartsOn, me, timeZone})
    },
    [mode, filteredRows, allRows, fields, baseFilters, state.filters, state.search, resolvedToday, weekStartsOn, me, locale, timeZone],
  )

  // The conditions of the page hold in every view a click on a tab leads to.
  const pageFilters = useStableData(useMemo(() => {
    const pageFields = pageFilterFieldIds(fields)
    return pageFields.size === 0 ? NO_FILTERS : stateFilters.filter(condition => pageFields.has(condition.field))
  }, [fields, stateFilters]))
  // Each view against all rows: the work depends on rows and views, not on the state, so typing and filtering reuse it.
  const viewCounts = useMemo<Record<string, number> | undefined>(() => {
    if (givenViewCounts === undefined || givenViewCounts === false) return undefined
    if (givenViewCounts !== true) return givenViewCounts
    if (mode === 'server') return undefined
    const counts: Record<string, number> = {}
    const pageFields = pageFilterFieldIds(fields)
    for (const view of views) {
      const viewState = resolveViewState(view, defaults, {fields})
      const ownFilters = withPageFilters(viewState.filters, pageFilters, pageFields)
      const viewFilters = view.baseFilters === undefined ? ownFilters : [...view.baseFilters, ...ownFilters]
      counts[view.id] = matchRows(allRows, fields, {filters: viewFilters, search: viewState.search}, {locale, today: resolvedToday, weekStartsOn, me, timeZone}).length
    }
    return counts
  }, [givenViewCounts, mode, views, defaults, allRows, fields, pageFilters, resolvedToday, weekStartsOn, me, locale, timeZone])
  // Counting in the client needs all rows; the rows of server mode are one page.
  const countsInClient = givenFilterCounts === true && mode !== 'server'
  const filterCounts = typeof givenFilterCounts === 'object' ? givenFilterCounts : countsInClient ? true : undefined

  const paged = mode === 'client' && pageSize !== undefined
  const {sort, grouping} = state
  // A page is cut from the rows in the order the content shows them, so the hook orders them itself while it pages.
  const ordered = useMemo(() => {
    if (!paged) return null
    const {rows: arranged, groups} = arrangeRows(filteredRows, fields, {sort, grouping}, {locale, today: resolvedToday, weekStartsOn, labels: groupLabels, timeZone})
    const totals: DataTableTotals = {count: filteredRows.length, aggregates: aggregateRows(filteredRows, fields)}
    if (groups.length === 0) return {rows: arranged, summary: {totals}}
    return {
      rows: arranged,
      summary: {totals, groups: groups.map(({key, label, count, aggregates}) => ({key, label, count, aggregates}))},
    }
  }, [paged, filteredRows, fields, sort, grouping, locale, resolvedToday, weekStartsOn, groupLabels, timeZone])
  const rows = useMemo(
    () => (ordered === null || pageSize === undefined ? filteredRows : pageRows(ordered.rows, snapshot.page, pageSize)),
    [ordered, filteredRows, snapshot.page, pageSize],
  )
  const summary: CollectionSummary | undefined = ordered?.summary

  const getRowId = useCallback((row: Row) => latest.current.getRowId(row), [])
  const rowIds = useMemo(() => allRows.map(row => options.getRowId(row)), [allRows]) // eslint-disable-line react-hooks/exhaustive-deps -- an inline `getRowId` is a new function on every render and reads the same id
  const [storedSelection, setStoredSelection] = useState<string[]>(() => (options.defaultSelection ? [...options.defaultSelection] : NO_SELECTION))
  const controlledSelection = useStableData(options.selection) as string[] | undefined
  const givenSelection = controlledSelection ?? storedSelection
  const selection = useMemo(() => {
    // In server mode the rows are one page: a row on another page stays selected.
    // While rows are loading, `allRows` is not yet the full list.
    if (givenSelection.length === 0 || mode === 'server' || loading) return givenSelection
    const present = new Set(rowIds)
    const kept = givenSelection.filter(rowId => present.has(rowId))
    return kept.length === givenSelection.length ? givenSelection : kept
  }, [givenSelection, rowIds, mode, loading])
  if (controlledSelection === undefined && selection !== storedSelection) setStoredSelection(selection)
  const selectedRows = useMemo(() => {
    if (selection.length === 0) return []
    const selected = new Set(selection)
    return allRows.filter((_, index) => selected.has(rowIds[index]))
  }, [allRows, rowIds, selection])
  // What `setSelection` reads; like `latest`, written after the commit and read from events.
  const latestSelection = useRef({selection, controlled: controlledSelection !== undefined, onSelectionChange: options.onSelectionChange})
  useLayoutEffect(() => {
    latestSelection.current = {selection, controlled: controlledSelection !== undefined, onSelectionChange: options.onSelectionChange}
  })
  const setSelection = useCallback((next: string[] | ((current: string[]) => string[])) => {
    const current = latestSelection.current
    const resolved = typeof next === 'function' ? next(current.selection) : next
    if (sameIds(resolved, current.selection)) return
    // A second call in the same event builds on this selection, not on the rendered one.
    current.selection = resolved
    if (!current.controlled) setStoredSelection(resolved)
    current.onSelectionChange?.(resolved)
  }, [])
  const clearSelection = useCallback(() => setSelection(NO_SELECTION), [setSelection])

  const loadedLabels = useMemo(() => {
    const byField = new Map<string, Map<string, string>>()
    for (const field of fields) {
      if (field.type !== 'reference' && field.type !== 'person') continue
      const labels = new Map<string, string>()
      for (const row of allRows) {
        const reference = getFieldReference(getFieldValue(field, row))
        if (reference !== null) labels.set(reference.id, reference.label)
      }
      byField.set(field.id, labels)
    }
    return byField
  }, [fields, allRows])
  // Labels of rows that were loaded before: in server mode the record a filter names may be on no page that is shown.
  const seenLabels = useRef(new Map<string, Map<string, string>>())
  useLayoutEffect(() => {
    for (const [fieldId, labels] of loadedLabels) {
      const seen = seenLabels.current.get(fieldId)
      if (seen === undefined) seenLabels.current.set(fieldId, new Map(labels))
      else for (const [rowId, label] of labels) seen.set(rowId, label)
    }
  }, [loadedLabels])
  const referenceLabel = useCallback(
    (fieldId: string, recordId: string) => {
      const current = latest.current
      return (
        current.referenceLabel?.(fieldId, recordId) ??
        loadedLabels.get(fieldId)?.get(recordId) ??
        seenLabels.current.get(fieldId)?.get(recordId) ??
        (current.currentUser?.id === recordId ? current.currentUser.label : undefined)
      )
    },
    [loadedLabels],
  )

  return useMemo(
    () => ({
      id,
      fields,
      mode,
      snapshot,
      state,
      activeView,
      baseState,
      pinnedFilters,
      quickFilterGroups,
      dirty,
      views,
      viewTypes,
      defaultView: fallbackViewId,
      userDefaultView,
      ...(options.onUserDefaultViewChange !== undefined ? {setUserDefaultView} : {}),
      baseFilters,
      setView,
      setFilters,
      toggleFilterValue,
      setSearch,
      setSort,
      setGrouping,
      setColumns,
      setColumnSizes,
      setDensity,
      setViewType,
      setDisplay,
      setPage,
      resetToView,
      ...(canSave ? {saveView, saveViewAs, renameView, deleteView} : {}),
      rows,
      filteredRows,
      allRows,
      rowsIgnoringFilter,
      total,
      unfilteredTotal,
      nextCursor: cursorPaging ? options.nextCursor : undefined,
      startsAfter,
      loadMore,
      loadFromStart,
      removeRows,
      pageSize,
      pageCount,
      summary,
      selection,
      setSelection,
      selectedRows,
      clearSelection,
      loading,
      error,
      getRowId,
      today,
      weekStartsOn,
      currentUser,
      referenceLabel,
      viewCounts,
      filterCounts,
    }),
    [
      id, fields, mode, snapshot, state, activeView, baseState, pinnedFilters, quickFilterGroups, dirty, views, viewTypes, fallbackViewId, userDefaultView,
      options.onUserDefaultViewChange, setUserDefaultView, baseFilters, setView, setFilters,
      toggleFilterValue, setSearch, setSort, setGrouping, setColumns, setColumnSizes, setDensity, setViewType,
      setDisplay, setPage, resetToView, canSave, saveView, saveViewAs, renameView, deleteView, rows, filteredRows,
      allRows, rowsIgnoringFilter, total, unfilteredTotal, cursorPaging, options.nextCursor, startsAfter, loadMore, loadFromStart,
      removeRows, pageSize, pageCount, summary, selection, setSelection, selectedRows,
      clearSelection, loading, error, getRowId, today, weekStartsOn, currentUser, referenceLabel, viewCounts, filterCounts,
    ],
  )
}
