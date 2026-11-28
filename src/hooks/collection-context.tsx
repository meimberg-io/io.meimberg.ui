'use client'

// Hands the collection of a list page to the zones below it, so toolbar,
// filter row, content and footer need no props for it.

import {createContext, useContext, type ReactNode} from 'react'
import {ShownFiltersProvider} from '../internal/collection/shown-filters'
import type {Collection} from './use-collection'

const CollectionContext = createContext<Collection<unknown> | null>(null)

export interface CollectionProviderProps<Row> {
  collection: Collection<Row>
  children: ReactNode
}

export function CollectionProvider<Row>({collection, children}: CollectionProviderProps<Row>) {
  // The context holds collections of any row type; `useCollectionContext<Row>()` names the type again.
  return (
    <CollectionContext.Provider value={collection as unknown as Collection<unknown>}>
      <ShownFiltersProvider>{children}</ShownFiltersProvider>
    </CollectionContext.Provider>
  )
}

/** The collection of the nearest `CollectionProvider`, or `null` outside of one. */
export function useOptionalCollectionContext<Row = unknown>(): Collection<Row> | null {
  return useContext(CollectionContext) as unknown as Collection<Row> | null
}

/** The collection of the nearest `CollectionProvider`. Throws outside of one. */
export function useCollectionContext<Row = unknown>(): Collection<Row> {
  const collection = useContext(CollectionContext)
  if (collection === null) {
    throw new Error('useCollectionContext must be used inside a <CollectionProvider>: no collection was provided.')
  }
  return collection as unknown as Collection<Row>
}
