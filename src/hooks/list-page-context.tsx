'use client'

// Hands what a list page knows about its rows to the content component below
// it: the row actions, how a row opens and the bulk actions. Table, row list
// and tiles read it, so the three show the same actions (R-12) and a content
// component needs no props for them.

import {createContext, useContext, type ReactNode} from 'react'
import type {Action, RowActions} from '../lib/actions'

export interface ListPageContextValue<Row> {
  rowActions?: (row: Row) => RowActions
  onRowOpen?: (row: Row) => void
  /** With bulk actions the content offers selection (R-11). */
  bulkActions?: (rows: Row[]) => Action[]
  /** Whether the page shows count and sums in its footer; a table then leaves out its own totals row. */
  footer?: boolean
}

const NO_LIST_PAGE: ListPageContextValue<unknown> = {}

const ListPageContext = createContext<ListPageContextValue<unknown>>(NO_LIST_PAGE)

export interface ListPageProviderProps<Row> {
  value: ListPageContextValue<Row>
  children: ReactNode
}

export function ListPageProvider<Row>({value, children}: ListPageProviderProps<Row>) {
  // The context holds pages of any row type; `useListPageContext<Row>()` names the type again.
  return <ListPageContext.Provider value={value as unknown as ListPageContextValue<unknown>}>{children}</ListPageContext.Provider>
}

/** What the surrounding list page or collection section provides; an empty object outside of one. */
export function useListPageContext<Row = unknown>(): ListPageContextValue<Row> {
  return useContext(ListPageContext) as unknown as ListPageContextValue<Row>
}
