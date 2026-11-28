'use client'

// Loads the item list of a picker from the server. The list belongs to one open
// popover: it loads when the popover opens (empty query, no delay) and again
// for every query change (debounced). A newer request aborts the previous one
// through its `AbortSignal`; a response that arrives after its request was
// aborted is dropped. `settled` tells whether the items are the answer to the
// current query; until then (debouncing, loading, after an error) a picker must
// not act on them.

import {useCallback, useEffect, useRef, useState} from 'react'

export type AsyncItemsLoader<T> = (query: string, signal: AbortSignal) => Promise<ReadonlyArray<T>>

export type AsyncItemsStatus = 'idle' | 'loading' | 'success' | 'error'

export const DEFAULT_LOAD_DELAY = 250
export const DEFAULT_PAGE_SIZE = 50

export interface UseAsyncItemsOptions<T> {
  loadItems: AsyncItemsLoader<T> | undefined
  /** Whether the list is on screen (popover open). */
  active: boolean
  query: string
  /** Debounce for query changes in ms. */
  delay?: number
  /** Shown until the first response of an open popover arrives. */
  initialItems: ReadonlyArray<T>
}

export interface UseAsyncItemsResult<T> {
  items: ReadonlyArray<T>
  status: AsyncItemsStatus
  /** The items are the response to the current `query`. */
  settled: boolean
  /** Repeats the last query without delay. */
  retry: () => void
}

export function useAsyncItems<T>({
  loadItems,
  active,
  query,
  delay = DEFAULT_LOAD_DELAY,
  initialItems,
}: UseAsyncItemsOptions<T>): UseAsyncItemsResult<T> {
  const loaderRef = useRef(loadItems)
  // Declared before the loading effect, so the effect always sees the latest loader.
  useEffect(() => {
    loaderRef.current = loadItems
  })
  const enabled = active && loadItems !== undefined

  const [loaded, setLoaded] = useState<{query: string; items: ReadonlyArray<T>} | null>(null)
  const [status, setStatus] = useState<AsyncItemsStatus>('idle')
  const [attempt, setAttempt] = useState(0)
  // The first request after opening and every retry run without delay.
  const immediateRef = useRef(true)

  useEffect(() => {
    if (!enabled) {
      immediateRef.current = true
      setLoaded(null)
      setStatus('idle')
      return
    }
    const controller = new AbortController()
    const run = () => {
      loaderRef.current?.(query, controller.signal).then(
        result => {
          if (controller.signal.aborted) return
          setLoaded({query, items: result})
          setStatus('success')
        },
        () => {
          if (controller.signal.aborted) return
          setStatus('error')
        },
      )
    }
    setStatus('loading')
    if (immediateRef.current) {
      immediateRef.current = false
      run()
      return () => controller.abort()
    }
    const timer = setTimeout(run, delay)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [enabled, query, delay, attempt])

  const retry = useCallback(() => {
    immediateRef.current = true
    setAttempt(n => n + 1)
  }, [])

  return {items: loaded?.items ?? initialItems, status, settled: status === 'success' && loaded?.query === query, retry}
}
