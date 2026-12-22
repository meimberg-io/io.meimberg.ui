'use client'

// The list with detail (ST-02) hands two things down. To the panel and its
// content: which entry is open and how to open, close, advance and open fully
// (`useListDetail`). To the list page it is built on: the panel beside the
// zones of the list, the open entry the content marks, and the handlers the
// content area takes for row clicks and keys (`ListPageDetailProvider`).

import {createContext, useContext, type KeyboardEventHandler, type MouseEventHandler, type ReactNode} from 'react'
import type {ListDetailContextValue} from '../lib/record-components'

export type {ListDetailContextValue} from '../lib/record-components'

const ListDetailContext = createContext<ListDetailContextValue | null>(null)

export interface ListDetailProviderProps {
  value: ListDetailContextValue
  children: ReactNode
}

export function ListDetailProvider({value, children}: ListDetailProviderProps) {
  return <ListDetailContext.Provider value={value}>{children}</ListDetailContext.Provider>
}

/** The open entry of the surrounding `ListDetailPage` and what moves it; `null` outside one. */
export function useListDetail(): ListDetailContextValue | null {
  return useContext(ListDetailContext)
}

/** Tiles that hold their width beside the area: the width of a tile and the gap between two, and the width of their grid at the moment it was taken, in px. */
export interface TileFit {
  tile: number
  gap: number
  grid: number
}

/** What `ListDetailPage` gives the `ListPage` it renders. Not for apps: they use `ListDetailPage`. */
export interface ListPageDetail {
  /** Stands below the page header, beside every zone of the list or, with `beside: 'content'`, beside its content. */
  panel: ReactNode
  /** What the panel stands beside: every zone of the list, or its content under views and toolbar. */
  beside: 'page' | 'content'
  /** The open entry; the content marks it and keeps it in view. */
  openRowId: string | null
  /** An entry is open in the area beside the list, not in a sheet: the table leaves out the columns with `hideBesideDetail`. */
  besideOpen: boolean
  /** Receives the element of the content area, and `null` when it goes. */
  setContent: (element: HTMLDivElement | null) => void
  onContentClick: MouseEventHandler<HTMLDivElement>
  onContentKeyDown: KeyboardEventHandler<HTMLDivElement>
  onContentKeyDownCapture: KeyboardEventHandler<HTMLDivElement>
  /** Opens the entry after (`1`) or before (`-1`) the open one, in the order the list shows; J and K. */
  step: (direction: 1 | -1) => void
  /** Closes the open entry; `false` when none is open, so Escape passes on. */
  closeOpen: () => boolean
  /** Whether an entry opens fully, through `fullHref` or `onOpenFull`. */
  opensFully: boolean
  /**
   * Tiles that hold their width report it here (`null` once they let it go); the area then takes the width that
   * leaves the list room for whole columns at their usual gap.
   */
  fitTiles: (fit: TileFit | null) => void
}

const ListPageDetailContext = createContext<ListPageDetail | null>(null)

export function ListPageDetailProvider({value, children}: {value: ListPageDetail; children: ReactNode}) {
  return <ListPageDetailContext.Provider value={value}>{children}</ListPageDetailContext.Provider>
}

/** The detail of the `ListDetailPage` around a `ListPage`; `null` for a plain list page. */
export function useListPageDetail(): ListPageDetail | null {
  return useContext(ListPageDetailContext)
}
