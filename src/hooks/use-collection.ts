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

import {useCallback, useLayoutEffect, useMemo, useRef, useState} from 'react'
import {useDateLocale, useLabels, useUiLocale} from '../i18n/context'
import {defaultLabels as tableLabels} from '../internal/data-table/labels'
import type {DataTableServerGroup, DataTableTotals} from '../internal/data-table/types'
import {
  aggregateRows,
  applyFilters,
  applySearch,
  DEFAULT_COLLECTION_STATE,
  defaultViewId,
  fieldReferences,
  groupRows,
  isStateDirty,
  pageCountOf,
  pageRows,
  resolveViewState,
  sortRows,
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
  WeekStart,
} from '../lib/collection'
import {getFieldValue, type FieldDefinition} from '../lib/fields'

export interface CollectionError {
  title?: string
  description?: string
  onRetry?: () => void
}

/** Where an uncontrolled collection starts: a view and what deviates from it. */
export interface CollectionStart {
  /** Id of the view. Default: `defaultView`, else the first view. An unknown id falls back to that default. */
  view?: string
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
  /** Uncontrolled: the snapshot the collection starts with. Read once; ignored with `snapshot`. */
  defaultSnapshot?: CollectionStart
  /** Controlled selection: the ids of the selected rows. Uncontrolled when omitted. */
  selection?: string[]
  /** Reports a selection the user or a zone has set, controlled or not. */
  onSelectionChange?: (selection: string[]) => void
  /** Uncontrolled: the ids selected at the start. Read once; ignored with `selection`. */
  defaultSelection?: string[]
  /**
   * Rows per page; the page itself is `snapshot.page`. Client mode: `rows` is the current page, cut from
   * `filteredRows` in display order (sorted by the state, group after group when grouped). Server mode: `rows`
   * stay as given and the size only yields `pageCount`. Without it a collection has one page.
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
  /** The `pageSize` option when it is a number of at least 1. */
  pageSize: number | undefined
  /** Number of pages `total` rows fill with `pageSize`; 1 without paging. `rows` shows the last page for a page beyond it. */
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

function withoutUndefined<T extends object>(value: T | undefined): Partial<T> {
  if (value === undefined) return {}
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as Partial<T>
}

function sameIds(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index])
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
  const weekStartsOn: WeekStart = useDateLocale().options?.weekStartsOn ?? 0
  const groupLabels = useLabels('dataTable', tableLabels)

  const shippedViews = useStableData(options.views ?? NO_VIEWS)
  const userViews = useStableData(options.userViews ?? NO_VIEWS)
  const givenDefaults = useStableData(options.defaults)
  const viewTypes = useStableData(options.viewTypes ?? DEFAULT_VIEW_TYPES)
  const controlledSnapshot = useStableData(options.snapshot)
  const currentUser = useStableData(options.currentUser)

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

  const [ownSnapshot, setOwnSnapshot] = useState<CollectionSnapshot>(() => {
    const start = options.defaultSnapshot
    const startView = views.find(view => view.id === start?.view) ?? views.find(view => view.id === fallbackViewId)
    const page = start?.page
    return {
      view: startView?.id ?? fallbackViewId,
      state: {...resolveViewState(startView, defaults), ...withoutUndefined(start?.state)},
      page: page !== undefined && Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1,
    }
  })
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
    referenceLabel: options.referenceLabel,
    currentUser,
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
      referenceLabel: options.referenceLabel,
      currentUser,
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
  const today = useMemo(() => (todayTime === undefined ? undefined : new Date(todayTime)), [todayTime])
  const me = currentUser?.id
  const filteredRows = useMemo(() => {
    if (mode === 'server') return allRows
    return applySearch(applyFilters(allRows, fields, state.filters, {today, weekStartsOn, me}), fields, state.search, {locale})
  }, [mode, allRows, fields, state.filters, state.search, today, weekStartsOn, me, locale])
  const total = mode === 'server' ? (options.total ?? allRows.length) : filteredRows.length
  const rowsIgnoringFilter = useCallback(
    (fieldId: string) => {
      if (mode === 'server' || !state.filters.some(condition => condition.field === fieldId)) return filteredRows
      const others = state.filters.filter(condition => condition.field !== fieldId)
      return applySearch(applyFilters(allRows, fields, others, {today, weekStartsOn, me}), fields, state.search, {locale})
    },
    [mode, filteredRows, allRows, fields, state.filters, state.search, today, weekStartsOn, me, locale],
  )

  const pageSize = options.pageSize !== undefined && Number.isFinite(options.pageSize) && options.pageSize >= 1 ? Math.floor(options.pageSize) : undefined
  const pageCount = pageCountOf(total, pageSize)
  const paged = mode === 'client' && pageSize !== undefined
  // A page is cut from the rows in the order the content shows them, so the hook orders them itself while it pages.
  const ordered = useMemo(() => {
    if (!paged) return null
    const sorted = sortRows(filteredRows, fields, state.sort, {locale})
    const direction = state.sort.find(entry => entry.field === state.grouping)?.direction
    const groups = groupRows(sorted, fields, state.grouping, {locale, today, weekStartsOn, direction, labels: groupLabels})
    const totals: DataTableTotals = {count: filteredRows.length, aggregates: aggregateRows(filteredRows, fields)}
    if (groups.length === 0) return {rows: sorted, summary: {totals}}
    return {
      rows: groups.flatMap(group => group.rows),
      summary: {totals, groups: groups.map(({key, label, count, aggregates}) => ({key, label, count, aggregates}))},
    }
  }, [paged, filteredRows, fields, state.sort, state.grouping, locale, today, weekStartsOn, groupLabels])
  const rows = useMemo(
    () => (ordered === null || pageSize === undefined ? filteredRows : pageRows(ordered.rows, snapshot.page, pageSize)),
    [ordered, filteredRows, snapshot.page, pageSize],
  )
  const summary: CollectionSummary | undefined = ordered?.summary

  const getRowId = useCallback((row: Row) => latest.current.getRowId(row), [])
  const rowIds = useMemo(() => allRows.map(row => options.getRowId(row)), [allRows]) // eslint-disable-line react-hooks/exhaustive-deps -- an inline `getRowId` is a new function on every render and reads the same id
  const [storedSelection, setStoredSelection] = useState<string[]>(() => options.defaultSelection ?? NO_SELECTION)
  const controlledSelection = useStableData(options.selection)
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
        for (const reference of fieldReferences(getFieldValue(field, row))) labels.set(reference.id, reference.label)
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
    }),
    [
      id, fields, mode, snapshot, state, activeView, baseState, dirty, views, viewTypes, setView, setFilters,
      toggleFilterValue, setSearch, setSort, setGrouping, setColumns, setColumnSizes, setDensity, setViewType,
      setDisplay, setPage, resetToView, canSave, saveView, saveViewAs, renameView, deleteView, rows, filteredRows,
      allRows, rowsIgnoringFilter, total, pageSize, pageCount, summary, selection, setSelection, selectedRows,
      clearSelection, loading, error, getRowId, today, weekStartsOn, currentUser, referenceLabel,
    ],
  )
}
