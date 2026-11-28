'use client'

// The Next.js adapter: keeps the snapshot of a collection in the address
// (R-29). The only module of the package that imports from `next/*`.
//
//   const address = useUrlCollection({fields, views})
//   const tasks = useCollection({id: 'tasks', fields, views, rows, getRowId, ...address})
//
// A server component reads the same address with `parseCollection` and the
// same `fields`, `views`, `defaults`, `defaultView` and `prefix`.
// `useSearchParams` makes the calling component render on the client; Next
// asks for a `<Suspense>` boundary around it on a statically rendered page.

import {useCallback, useLayoutEffect, useMemo, useRef, useState} from 'react'
import {usePathname, useRouter, useSearchParams} from 'next/navigation'
import {mergeCollectionParams, parseCollection, serializeCollection, stringifyCollectionParams} from '../lib/collection'
import type {CollectionSnapshot, CollectionState, CollectionView} from '../lib/collection'
import type {FieldDefinition} from '../lib/fields'

export interface UseUrlCollectionOptions<Row> {
  fields: FieldDefinition<Row>[]
  /** Every view the address may name: the shipped views and the user's. */
  views: CollectionView[]
  defaults?: Partial<CollectionState>
  defaultView?: string
  /** The view types the collection offers, as passed to `useCollection`: the first is the default view type unless `defaults.viewType` names one. */
  viewTypes?: string[]
  /** Puts the collection's parameters behind `<prefix>.`, for two collections on one page. */
  prefix?: string
  /** `replace` (default) keeps one history entry for the page; `push` adds one per change. */
  history?: 'replace' | 'push'
}

export interface UrlCollection {
  snapshot: CollectionSnapshot
  onSnapshotChange: (snapshot: CollectionSnapshot) => void
}

/**
 * A snapshot on its way into the address. Navigation is asynchronous, so the
 * address lags behind a change; until it has caught up the hook answers with
 * the snapshot it was given, and a text field bound to it loses no keystroke.
 */
interface Pending {
  snapshot: CollectionSnapshot
  pathname: string
  /** The query the address had when the first of `targets` was sent. */
  from: string
  /** The queries sent and not yet seen in the address, oldest first. */
  targets: string[]
}

/** What is left of `pending` once the address reads `query`: the address has not moved, is on its way, caught up or went elsewhere. */
function settle(pending: Pending | null, pathname: string, query: string): Pending | null {
  if (pending === null || pending.pathname !== pathname) return null
  if (query === pending.from) return pending
  const index = pending.targets.lastIndexOf(query)
  if (index < 0 || index === pending.targets.length - 1) return null
  return {...pending, from: query, targets: pending.targets.slice(index + 1)}
}

/**
 * Reads the snapshot of a collection from the address and writes changes back
 * with `router.replace` (or `router.push`), without scrolling and without
 * touching the parameters of anything else on the page.
 */
export function useUrlCollection<Row>(options: UseUrlCollectionOptions<Row>): UrlCollection {
  const {fields, views, defaultView, prefix, history = 'replace'} = options
  const firstViewType = options.viewTypes?.[0]
  const givenDefaults = options.defaults
  // The same defaults `useCollection` resolves, so the address leaves out the view type the collection opens with.
  const defaults = useMemo(
    () => (firstViewType === undefined ? givenDefaults : {viewType: firstViewType, ...givenDefaults}),
    [firstViewType, givenDefaults],
  )
  const router = useRouter()
  const pathname = usePathname() ?? ''
  const query = useSearchParams()?.toString() ?? ''

  const parsed = useMemo(
    () => parseCollection(new URLSearchParams(query), {fields, views, defaults, defaultView, prefix}),
    [query, fields, views, defaults, defaultView, prefix],
  )

  const [stored, setStored] = useState<Pending | null>(null)
  const pending = settle(stored, pathname, query)
  if (pending !== stored) setStored(pending)
  // When the last target is what the address reads, the address is the fresher source.
  const snapshot = pending !== null && pending.targets.at(-1) !== query ? pending.snapshot : parsed

  const latest = useRef({router, pathname, query, pending, views, defaults, defaultView, prefix, history})
  useLayoutEffect(() => {
    latest.current = {router, pathname, query, pending, views, defaults, defaultView, prefix, history}
  })

  const onSnapshotChange = useCallback((next: CollectionSnapshot) => {
    const current = latest.current
    const base = current.pending?.targets.at(-1) ?? current.query
    const merged = mergeCollectionParams(
      new URLSearchParams(base),
      serializeCollection(next, {
        views: current.views,
        defaults: current.defaults,
        defaultView: current.defaultView,
        prefix: current.prefix,
      }),
      current.prefix,
    )
    const target = merged.toString()
    if (current.pending === null && target === current.query) return
    // A second change in the same event builds on this one.
    current.pending = {
      snapshot: next,
      pathname: current.pathname,
      from: current.pending?.from ?? current.query,
      targets: [...(current.pending?.targets ?? []), target],
    }
    setStored(current.pending)
    const text = stringifyCollectionParams(merged)
    const hash = typeof window === 'undefined' ? '' : window.location.hash
    current.router[current.history](`${current.pathname}${text === '' ? '' : `?${text}`}${hash}`, {scroll: false})
  }, [])

  return useMemo(() => ({snapshot, onSnapshotChange}), [snapshot, onSnapshotChange])
}
