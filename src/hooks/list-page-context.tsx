'use client'

// Hands what a list page knows about its rows to the content component below
// it: the row actions, how a row opens and the bulk actions. Table, row list
// and tiles read it, so the three show the same actions (R-12) and a content
// component needs no props for them.
//
// The other direction: a content component that shows the sums itself (the
// summary row of the table) claims them, and the footer of the page leaves
// them out, so the sums stand in one place.

import {createContext, useContext, type ReactNode} from 'react'
import type {Action, RowActions} from '../lib/actions'
import type {ActionLinkComponent} from '../atoms/ActionButton'

export interface ListPageContextValue<Row> {
  rowActions?: (row: Row) => RowActions
  onRowOpen?: (row: Row) => void
  /** The address of a row: the content renders the row as a link to it. */
  rowHref?: (row: Row) => string
  /** The app's link component the content renders row links with. */
  linkComponent?: ActionLinkComponent
  /** With bulk actions the content offers selection (R-11). */
  bulkActions?: (rows: Row[]) => Action[]
  /** Server mode: the sums of the whole result by field id, for the content component that shows them. */
  totals?: Record<string, number | null>
  /** The content takes the height the page gives it and scrolls inside; table and row list virtualise against it. */
  fill?: boolean
  /** A content component shows the sums; the footer of the page leaves them out. */
  sumsInContent?: boolean
  /** Called by a content component while it shows the sums itself; returns the release. */
  claimSums?: () => () => void
  /** The page shows the grouping as a segment group above the list; the display menu leaves its own choice out. */
  groupingAbove?: boolean
  /** The side panel of the page; the toolbar holds its toggle from `md` on. */
  aside?: ListPageAside
  /** The entry open beside the content, as in a list with detail (ST-02): the content marks it and keeps it in view. */
  openRowId?: string | null
  /**
   * The level of the heading the content stands under: the page title (1) or the section heading. The headings of
   * the content (group labels, tile titles) take the levels below it. Default 2.
   */
  headingLevel?: number
}

export interface ListPageAside {
  title: string
  open: boolean
  setOpen: (open: boolean) => void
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
