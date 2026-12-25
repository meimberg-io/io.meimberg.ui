'use client'

// The Next.js adapter: keeps the snapshot of a collection in the address
// (R-29). The only module of the package that imports from `next/*`.
//
// Both hooks read one configuration, so they resolve the same views with the
// same defaults:
//
//   const [userViews, setUserViews] = useLocalStorageViews('tasks')
//   const config = {fields, views, userViews, defaults, defaultView, userDefaultView, viewTypes}
//   const address = useUrlCollection(config)
//   const tasks = useCollection({...config, id: 'tasks', rows, getRowId, onUserViewsChange: setUserViews, ...address})
//
// `views` are the views the app ships, each with `readonly: true`; `userViews`
// are the ones a user saved. The address of a shipped view is its id and what
// deviates from it. A view without `readonly: true` is written with its whole
// state, so the link opens the same list for someone who does not have that
// view; a shipped view that lacks the flag gets such a long address as well.
//
// A server component reads the same address with `parseCollection` and the
// same `fields`, `views`, `defaults`, `defaultView`, `userDefaultView`, `viewTypes` and `prefix`.
// `useSearchParams` makes the calling component render on the client; Next
// asks for a `<Suspense>` boundary around it on a statically rendered page.

import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react'
import {usePathname, useRouter, useSearchParams} from 'next/navigation'
import {mergeCollectionParams, parseCollection, serializeCollection, stringifyCollectionParams} from '../lib/collection'
import type {CollectionDefaults, CollectionSnapshot, CollectionView} from '../lib/collection'
import type {FieldDefinition} from '../lib/fields'
import {requestLeave} from '../lib/leave-guard'
import type {GuardedRouter, UrlDetail, UseUrlDetailOptions} from '../lib/record-components'

export interface UseUrlCollectionOptions<Row> {
  fields: readonly FieldDefinition<Row>[]
  /**
   * The views the app ships, as passed to `useCollection`. With `readonly: true` the address writes a view as its id
   * and what deviates from it; without the flag it writes the whole state, as for a view of a user.
   */
  views?: readonly CollectionView[]
  /** The views the user saved, as passed to `useCollection`. The address writes them with their whole state. */
  userViews?: readonly CollectionView[]
  /** The defaults of the collection, as passed to `useCollection`, pinned filters included; the address does not carry those. */
  defaults?: CollectionDefaults
  defaultView?: string
  /** The view the user chose as default, as passed to `useCollection`: an address without parameters of the collection opens it. */
  userDefaultView?: string | null
  /** The view types the collection offers, as passed to `useCollection`: the first is the default view type unless `defaults.viewType` names one, and the address takes no other. */
  viewTypes?: readonly string[]
  /** Puts the collection's parameters behind `<prefix>.`, for two collections on one page. Not `f`, `d` or `w`. */
  prefix?: string
  /** `replace` (default) keeps one history entry for the page; `push` adds one per change. */
  history?: 'replace' | 'push'
}

export interface UrlCollection {
  snapshot: CollectionSnapshot
  onSnapshotChange: (snapshot: CollectionSnapshot) => void
}

/**
 * The addresses sent to the router and not yet seen. Navigation is
 * asynchronous, so the address lags behind a change, and a later navigation
 * takes the place of one that is still on its way. Every collection of a page
 * therefore builds its next address on the last one any of them sent, or the
 * change of one collection would drop the change of another.
 */
interface Dispatched {
  pathname: string
  /** The query the address had when the first of `targets` was sent. */
  from: string
  /** The queries sent and not yet seen in the address, oldest first. */
  targets: string[]
}

let dispatched: Dispatched | null = null
let mounted = 0

/** What is left of `sent` once the address reads `query`: the address has not moved, is on its way, caught up or went elsewhere. */
function settle(sent: Dispatched | null, pathname: string, query: string): Dispatched | null {
  if (sent === null || sent.pathname !== pathname) return null
  if (query === sent.from) return sent
  const index = sent.targets.lastIndexOf(query)
  if (index < 0 || index === sent.targets.length - 1) return null
  return {...sent, from: query, targets: sent.targets.slice(index + 1)}
}

/**
 * A snapshot on its way into the address. Until the address has caught up
 * with `target` the hook answers with the snapshot it was given, and a text
 * field bound to it loses no keystroke.
 */
interface Pending {
  snapshot: CollectionSnapshot
  /** The query this collection sent last. */
  target: string
}

const NO_VIEWS: readonly CollectionView[] = []

/**
 * Reads the snapshot of a collection from the address and writes changes back
 * with `router.replace` (or `router.push`), without scrolling and without
 * touching the parameters of anything else on the page.
 */
export function useUrlCollection<Row>(options: UseUrlCollectionOptions<Row>): UrlCollection {
  const {fields, defaultView, prefix, history = 'replace'} = options
  const userDefaultView = options.userDefaultView ?? null
  const shippedViews = options.views ?? NO_VIEWS
  const userViews = options.userViews ?? NO_VIEWS
  // The views in the order `useCollection` lists them: shipped views first, an id is taken once.
  const views = useMemo(() => {
    const shippedIds = new Set(shippedViews.map(view => view.id))
    return [...shippedViews, ...userViews.filter(view => !shippedIds.has(view.id))]
  }, [shippedViews, userViews])
  const viewTypes = options.viewTypes
  const firstViewType = viewTypes?.[0]
  const givenDefaults = options.defaults
  // The same defaults `useCollection` resolves, so the address leaves out the view type the collection opens with.
  const defaults = useMemo(
    () => (firstViewType === undefined ? givenDefaults : {viewType: firstViewType, ...givenDefaults}),
    [firstViewType, givenDefaults],
  )
  const router = useRouter()
  const pathname = usePathname() ?? ''
  const query = useSearchParams()?.toString() ?? ''

  const viewTypeKeys = viewTypes?.join('\n')
  const parsed = useMemo(
    () =>
      parseCollection(new URLSearchParams(query), {
        fields,
        views,
        defaults,
        defaultView,
        userDefaultView,
        prefix,
        viewTypes: viewTypeKeys === undefined ? undefined : viewTypeKeys.split('\n'),
      }),
    [query, fields, views, defaults, defaultView, userDefaultView, prefix, viewTypeKeys],
  )

  const [stored, setStored] = useState<Pending | null>(null)
  const sent = settle(dispatched, pathname, query)
  const pending = stored !== null && sent !== null && sent.targets.includes(stored.target) ? stored : null
  if (pending !== stored) setStored(pending)
  // When the target is what the address reads, the address is the fresher source.
  const snapshot = pending !== null && pending.target !== query ? pending.snapshot : parsed

  const latest = useRef({router, pathname, query, fields, views, defaults, defaultView, userDefaultView, prefix, history})
  useLayoutEffect(() => {
    latest.current = {router, pathname, query, fields, views, defaults, defaultView, userDefaultView, prefix, history}
    // What the address has caught up with is no longer on its way, for any collection of the page.
    dispatched = settle(dispatched, pathname, query)
  })
  // Without a collection on the page nothing waits for an address: a navigation that never arrived is forgotten.
  useEffect(() => {
    mounted += 1
    return () => {
      mounted -= 1
      if (mounted === 0) dispatched = null
    }
  }, [])

  const onSnapshotChange = useCallback((next: CollectionSnapshot) => {
    const current = latest.current
    const live = settle(dispatched, current.pathname, current.query)
    const base = live?.targets.at(-1) ?? current.query
    const merged = mergeCollectionParams(
      new URLSearchParams(base),
      serializeCollection(next, {
        fields: current.fields,
        views: current.views,
        defaults: current.defaults,
        defaultView: current.defaultView,
        userDefaultView: current.userDefaultView,
        prefix: current.prefix,
      }),
      current.prefix,
    )
    const target = merged.toString()
    // Nothing to send: the address says it already, or the navigation on its way does.
    if (target === base) return
    // A second change in the same event, of this collection or another one, builds on this one.
    dispatched = {pathname: current.pathname, from: live?.from ?? current.query, targets: [...(live?.targets ?? []), target]}
    setStored({snapshot: next, target})
    const text = stringifyCollectionParams(merged)
    const hash = typeof window === 'undefined' ? '' : window.location.hash
    current.router[current.history](`${current.pathname}${text === '' ? '' : `?${text}`}${hash}`, {scroll: false})
  }, [])

  return useMemo(() => ({snapshot, onSnapshotChange}), [snapshot, onSnapshotChange])
}

export type {GuardedRouter, UrlDetail, UseUrlDetailOptions} from '../lib/record-components'

/**
 * Next's router whose `push`, `replace`, `back` and `forward` ask the leave guards of the page first (R-17). Each
 * resolves `true` when it navigated and `false` when the user stayed.
 */
export function useGuardedRouter(): GuardedRouter {
  const router = useRouter()
  return useMemo(
    () => ({
      push: async (href, options) => {
        if (!(await requestLeave())) return false
        router.push(href, options)
        return true
      },
      replace: async (href, options) => {
        if (!(await requestLeave())) return false
        router.replace(href, options)
        return true
      },
      back: async () => {
        if (!(await requestLeave())) return false
        router.back()
        return true
      },
      forward: async () => {
        if (!(await requestLeave())) return false
        router.forward()
        return true
      },
    }),
    [router],
  )
}

/**
 * The open entry of a `ListDetailPage` in the address, e.g. `?open=T-1042`, beside the parameters of every
 * collection of the page. It builds on the address a collection sent last, so opening an entry while a filter
 * change is on its way keeps both. It does not ask the leave guards; the page decides whether closing the
 * detail asks.
 *
 * Opening an entry is the client's own state: the address is written through the browser's history, which Next takes
 * into its router, so no server request is made and the page does not render anew. Only while a collection change
 * is on its way does it go through the router, whose navigation would otherwise overwrite it. The entry chosen
 * counts at once, before the address has caught up; once the address moves, it alone counts again.
 */
export function useUrlDetail(options: UseUrlDetailOptions = {}): UrlDetail {
  const {param = 'open', history = 'replace'} = options
  const router = useRouter()
  const pathname = usePathname() ?? ''
  const query = useSearchParams()?.toString() ?? ''
  const addressed = new URLSearchParams(query).get(param)
  // The id chosen last and the query the address had then; it stands for the address until the address moves.
  const [chosen, setChosen] = useState<{id: string | null; while: string} | null>(null)
  const openId = chosen !== null && chosen.while === query ? chosen.id : addressed
  // A choice the address has moved past is over: kept, it would count again once back or forward returns to its query.
  if (chosen !== null && chosen.while !== query) setChosen(null)

  const latest = useRef({router, pathname, query, param, history})
  useLayoutEffect(() => {
    latest.current = {router, pathname, query, param, history}
  })
  useEffect(() => {
    mounted += 1
    return () => {
      mounted -= 1
      if (mounted === 0) dispatched = null
    }
  }, [])

  const onOpenIdChange = useCallback((id: string | null) => {
    const current = latest.current
    const live = settle(dispatched, current.pathname, current.query)
    // Without a collection change on its way the history takes the address; it is ahead of the query, which follows
    // in a transition.
    const native = live === null && typeof window !== 'undefined'
    const base = live?.targets.at(-1) ?? (native ? new URLSearchParams(window.location.search).toString() : current.query)
    const params = new URLSearchParams(base)
    if (id === null || id === '') params.delete(current.param)
    else params.set(current.param, id)
    const target = params.toString()
    if (target === base) return
    setChosen({id: id === '' ? null : id, while: current.query})
    const text = stringifyCollectionParams(params)
    const hash = typeof window === 'undefined' ? '' : window.location.hash
    const href = `${current.pathname}${text === '' ? '' : `?${text}`}${hash}`
    if (native) {
      // Without a state of its own: Next takes an address into its router, and adds the router's state to the entry,
      // only when the state does not carry the router's mark. With `window.history.state` the router would keep the
      // old address and return to it with the next refresh.
      window.history[current.history === 'push' ? 'pushState' : 'replaceState'](null, '', href)
      return
    }
    dispatched = {pathname: current.pathname, from: live?.from ?? current.query, targets: [...(live?.targets ?? []), target]}
    current.router[current.history](href, {scroll: false})
  }, [])

  return useMemo(() => ({openId, onOpenIdChange}), [openId, onOpenIdChange])
}
