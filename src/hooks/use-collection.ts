'use client'

// The state of one collection (R-02): active view, filters, search, sorting,
// grouping, columns, density, view type, page and selection. Every zone of a
// list page reads and writes the object this hook returns, so a second place
// for a filter cannot exist.
//
// The snapshot is the hook's own state, or controlled through `snapshot` and
// `onSnapshotChange`, e.g. by the address (`@meimberg/ui/next`). Views the
// user saves are controlled through `userViews` and `onUserViewsChange`; where
// they are stored is the app's choice (`useLocalStorageViews` for the browser).

import {useCallback, useLayoutEffect, useMemo, useRef, useState} from 'react'
import {useDateLocale, useUiLocale} from '../i18n/context'
import {
  applyFilters,
  applySearch,
  DEFAULT_COLLECTION_STATE,
  defaultViewId,
  isStateDirty,
  resolveViewState,
  toggleFilterValue as toggleValue,
} from '../lib/collection'
import type {
  CollectionDensity,
  CollectionSnapshot,
  CollectionSort,
  CollectionState,
  CollectionView,
  FilterCondition,
  FilterOperator,
} from '../lib/collection'
import type {FieldDefinition} from '../lib/fields'

export interface CollectionError {
  title?: string
  description?: string
  onRetry?: () => void
}

export interface UseCollectionOptions<Row> {
  id: string
  fields: FieldDefinition<Row>[]
  rows: Row[]
  getRowId: (row: Row) => string
  /** Views the app ships (readonly). */
  views?: CollectionView[]
  /** Views the user saved; controlled. Without `onUserViewsChange` saving is not offered. */
  userViews?: CollectionView[]
  onUserViewsChange?: (views: CollectionView[]) => void
  /** Id of the view the collection opens with. Default: the first view. */
  defaultView?: string
  /** State under every view. Whoever reads the snapshot from the address passes the same defaults there. */
  defaults?: Partial<CollectionState>
  /** View types this collection offers, in order; the first is the default unless `defaults.viewType` names one. */
  viewTypes?: string[]
  /** Controlled snapshot, e.g. from the address. Uncontrolled when omitted. */
  snapshot?: CollectionSnapshot
  onSnapshotChange?: (snapshot: CollectionSnapshot) => void
  /** `client` (default): the hook filters and searches `rows`. `server`: `rows` are the answer to the snapshot. */
  mode?: 'client' | 'server'
  /** Server mode: number of rows that match, for footer and paging. */
  total?: number
  loading?: boolean
  error?: CollectionError | null
  /** The day date presets are resolved against. Default: now. */
  today?: Date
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
  /** Whether the state deviates from the active view. */
  dirty: boolean
  /** Shipped views, then the user's. Shipped views carry `readonly: true`. */
  views: CollectionView[]
  viewTypes: string[]

  /** Activates a view and resets the state to it. An unknown id is ignored. */
  setView: (id: string) => void
  setFilters: (filters: FilterCondition[]) => void
  toggleFilterValue: (fieldId: string, value: string, operator?: FilterOperator) => void
  setSearch: (search: string) => void
  setSort: (sort: CollectionSort[]) => void
  setGrouping: (fieldId: string | null) => void
  setColumns: (columns: string[] | null) => void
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

  /** Client mode: `allRows` after filters and search. Server mode: the rows as given. */
  rows: Row[]
  allRows: Row[]
  /** Number of rows that match: `rows.length` in client mode, the `total` option in server mode. */
  total: number
  /**
   * Ids of the selected rows. Filtering and searching keep the selection. Client mode: an id whose row left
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
}

const NO_VIEWS: CollectionView[] = []
const NO_SELECTION: string[] = []
const DEFAULT_VIEW_TYPES = [DEFAULT_COLLECTION_STATE.viewType]

/** Keeps the previous reference while a prop that is plain data has the same content, e.g. an array literal in JSX. */
function useStableData<T>(value: T): T {
  const [stable, setStable] = useState(value)
  if (stable === value) return stable
  if (JSON.stringify(stable) === JSON.stringify(value)) return stable
  setStable(value)
  return value
}

function createViewId(taken: Set<string>): string {
  for (;;) {
    const random = globalThis.crypto?.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10)
    const id = `view-${random}`
    if (!taken.has(id)) return id
  }
}

export function useCollection<Row>(options: UseCollectionOptions<Row>): Collection<Row> {
  const {id, fields, rows: allRows, mode = 'client', loading = false, error = null, onSnapshotChange, onUserViewsChange} = options
  const locale = useUiLocale()
  const weekStartsOn = useDateLocale().options?.weekStartsOn ?? 0

  const shippedViews = useStableData(options.views ?? NO_VIEWS)
  const userViews = useStableData(options.userViews ?? NO_VIEWS)
  const givenDefaults = useStableData(options.defaults)
  const viewTypes = useStableData(options.viewTypes ?? DEFAULT_VIEW_TYPES)
  const controlledSnapshot = useStableData(options.snapshot)

  const views = useMemo(() => {
    const shipped = shippedViews.map(view => (view.readonly ? view : {...view, readonly: true}))
    const shippedIds = new Set(shipped.map(view => view.id))
    return [...shipped, ...userViews.filter(view => !shippedIds.has(view.id))]
  }, [shippedViews, userViews])

  const defaults = useMemo<Partial<CollectionState>>(
    () => ({viewType: viewTypes[0] ?? DEFAULT_COLLECTION_STATE.viewType, ...givenDefaults}),
    [viewTypes, givenDefaults],
  )
  const fallbackViewId = defaultViewId(views, options.defaultView)

  const [ownSnapshot, setOwnSnapshot] = useState<CollectionSnapshot>(() => ({
    view: fallbackViewId,
    state: resolveViewState(views.find(view => view.id === fallbackViewId), defaults),
    page: 1,
  }))
  const given = controlledSnapshot ?? ownSnapshot

  const activeView = views.find(view => view.id === given.view) ?? views.find(view => view.id === fallbackViewId) ?? null
  const activeViewId = activeView?.id ?? null
  const snapshot = useMemo(() => (given.view === activeViewId ? given : {...given, view: activeViewId}), [given, activeViewId])
  const {state} = snapshot
  const baseState = useMemo(() => resolveViewState(activeView, defaults), [activeView, defaults])
  const dirty = useMemo(() => isStateDirty(state, baseState, {fields}), [state, baseState, fields])

  // What the setters read. They are called from events, after the commit that wrote these values.
  const latest = useRef({
    snapshot,
    views,
    userViews,
    defaults,
    defaultView: options.defaultView,
    controlled: controlledSnapshot !== undefined,
    onSnapshotChange,
    onUserViewsChange,
    getRowId: options.getRowId,
  })
  useLayoutEffect(() => {
    latest.current = {
      snapshot,
      views,
      userViews,
      defaults,
      defaultView: options.defaultView,
      controlled: controlledSnapshot !== undefined,
      onSnapshotChange,
      onUserViewsChange,
      getRowId: options.getRowId,
    }
  })

  const commit = useCallback((next: CollectionSnapshot) => {
    const current = latest.current
    // A second setter in the same event builds on this snapshot, not on the rendered one.
    current.snapshot = next
    if (!current.controlled) setOwnSnapshot(next)
    current.onSnapshotChange?.(next)
  }, [])

  const change = useCallback(
    (patch: Partial<CollectionState>, resetPage: boolean) => {
      const current = latest.current.snapshot
      const page = resetPage ? 1 : current.page
      const keys = Object.keys(patch) as (keyof CollectionState)[]
      if (page === current.page && keys.every(key => Object.is(current.state[key], patch[key]))) return
      commit({view: current.view, state: {...current.state, ...patch}, page})
    },
    [commit],
  )

  const setView = useCallback(
    (viewId: string) => {
      const {views: known, defaults: under} = latest.current
      const view = known.find(entry => entry.id === viewId)
      if (view !== undefined) commit({view: view.id, state: resolveViewState(view, under), page: 1})
    },
    [commit],
  )
  const resetToView = useCallback(() => {
    const {views: known, defaults: under, snapshot: current} = latest.current
    commit({view: current.view, state: resolveViewState(known.find(entry => entry.id === current.view), under), page: 1})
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
      current.userViews.map(view => (view === active ? {...view, state: {...current.snapshot.state}} : view)),
    )
  }, [])
  const saveViewAs = useCallback(
    (label: string) => {
      const current = latest.current
      const active = current.views.find(view => view.id === current.snapshot.view)
      const view: CollectionView = {
        id: createViewId(new Set(current.views.map(entry => entry.id))),
        label: label.trim(),
        state: {...current.snapshot.state},
        ...(active?.pinnedFilters ? {pinnedFilters: [...active.pinnedFilters]} : {}),
      }
      current.userViews = [...current.userViews, view]
      current.views = [...current.views, view]
      current.onUserViewsChange?.(current.userViews)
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
      current.userViews = current.userViews.filter(view => view !== target)
      current.views = current.views.filter(view => view !== target)
      current.onUserViewsChange?.(current.userViews)
      if (current.snapshot.view !== viewId) return
      const fallback = defaultViewId(current.views, current.defaultView)
      commit({view: fallback, state: resolveViewState(current.views.find(view => view.id === fallback), current.defaults), page: 1})
    },
    [commit],
  )
  const canSave = onUserViewsChange !== undefined

  const todayTime = options.today?.getTime()
  const rows = useMemo(() => {
    if (mode === 'server') return allRows
    const today = todayTime === undefined ? undefined : new Date(todayTime)
    return applySearch(applyFilters(allRows, fields, state.filters, {today, weekStartsOn}), fields, state.search, {locale})
  }, [mode, allRows, fields, state.filters, state.search, todayTime, weekStartsOn, locale])
  const total = mode === 'server' ? (options.total ?? allRows.length) : rows.length

  const getRowId = useCallback((row: Row) => latest.current.getRowId(row), [])
  const rowIds = useMemo(() => allRows.map(row => options.getRowId(row)), [allRows]) // eslint-disable-line react-hooks/exhaustive-deps -- an inline `getRowId` is a new function on every render and reads the same id
  const [storedSelection, setStoredSelection] = useState<string[]>(NO_SELECTION)
  const selection = useMemo(() => {
    // In server mode the rows are one page: a row on another page stays selected.
    // While rows are loading, `allRows` is not yet the full list.
    if (storedSelection.length === 0 || mode === 'server' || loading) return storedSelection
    const present = new Set(rowIds)
    const kept = storedSelection.filter(rowId => present.has(rowId))
    return kept.length === storedSelection.length ? storedSelection : kept
  }, [storedSelection, rowIds, mode, loading])
  if (selection !== storedSelection) setStoredSelection(selection)
  const selectedRows = useMemo(() => {
    if (selection.length === 0) return []
    const selected = new Set(selection)
    return allRows.filter((_, index) => selected.has(rowIds[index]))
  }, [allRows, rowIds, selection])
  const setSelection = useCallback((next: string[] | ((current: string[]) => string[])) => setStoredSelection(next), [])
  const clearSelection = useCallback(() => setStoredSelection(NO_SELECTION), [])

  return useMemo(
    () => ({
      id,
      fields,
      mode,
      snapshot,
      state,
      activeView,
      baseState,
      dirty,
      views,
      viewTypes,
      setView,
      setFilters,
      toggleFilterValue,
      setSearch,
      setSort,
      setGrouping,
      setColumns,
      setDensity,
      setViewType,
      setDisplay,
      setPage,
      resetToView,
      ...(canSave ? {saveView, saveViewAs, renameView, deleteView} : {}),
      rows,
      allRows,
      total,
      selection,
      setSelection,
      selectedRows,
      clearSelection,
      loading,
      error,
      getRowId,
    }),
    [
      id, fields, mode, snapshot, state, activeView, baseState, dirty, views, viewTypes, setView, setFilters,
      toggleFilterValue, setSearch, setSort, setGrouping, setColumns, setDensity, setViewType, setDisplay, setPage,
      resetToView, canSave, saveView, saveViewAs, renameView, deleteView, rows, allRows, total, selection,
      setSelection, selectedRows, clearSelection, loading, error, getRowId,
    ],
  )
}
