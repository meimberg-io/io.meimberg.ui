'use client'

// The views a user saved for one collection, kept in the browser's local
// storage. Enough for a collection in client mode; an app with accounts
// stores views on its server and passes them to `useCollection` itself.

import {useCallback, useSyncExternalStore} from 'react'
import {sanitizeCollectionViews} from '../lib/collection'
import type {CollectionView} from '../lib/collection'

const KEY_PREFIX = 'meimberg-ui:collection-views:'
const NO_VIEWS: CollectionView[] = []

/** The storage key of a collection's views. */
export function localStorageViewsKey(collectionId: string): string {
  return `${KEY_PREFIX}${collectionId}`
}

// Same-tab subscribers: the `storage` event only reaches other tabs.
const listeners = new Set<() => void>()
// What a write holds when the storage refuses it (private mode, quota): the views then last for the session.
const unsaved = new Map<string, string>()
// `useSyncExternalStore` needs the same array for the same content.
const parsed = new Map<string, {raw: string; views: CollectionView[]}>()

function readRaw(key: string): string | null {
  const pending = unsaved.get(key)
  if (pending !== undefined) return pending
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function readViews(key: string): CollectionView[] {
  const raw = readRaw(key)
  if (raw === null) return NO_VIEWS
  const cached = parsed.get(key)
  if (cached?.raw === raw) return cached.views
  let views: CollectionView[]
  try {
    views = sanitizeCollectionViews(JSON.parse(raw))
  } catch {
    views = NO_VIEWS
  }
  parsed.set(key, {raw, views})
  return views
}

function writeViews(key: string, views: CollectionView[]): void {
  const raw = JSON.stringify(views)
  try {
    window.localStorage.setItem(key, raw)
    unsaved.delete(key)
  } catch {
    unsaved.set(key, raw)
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    // `key` is null when the whole storage was cleared.
    if (event.key === null || event.key.startsWith(KEY_PREFIX)) {
      if (event.key === null) unsaved.clear()
      else unsaved.delete(event.key)
      listener()
    }
  }
  listeners.add(listener)
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function getServerViews(): CollectionView[] {
  return NO_VIEWS
}

/**
 * Reads and writes the user's views of one collection: `[views, setViews]`
 * for the `userViews` and `onUserViewsChange` options of `useCollection`.
 *
 * Empty on the server and during hydration, filled right after; content that
 * is no list of views reads as empty; a change in another tab arrives through
 * the `storage` event.
 */
export function useLocalStorageViews(collectionId: string): [CollectionView[], (views: CollectionView[]) => void] {
  const key = localStorageViewsKey(collectionId)
  const views = useSyncExternalStore(subscribe, () => readViews(key), getServerViews)
  const setViews = useCallback((next: CollectionView[]) => writeViews(key, next), [key])
  return [views, setViews]
}
