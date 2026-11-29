'use client'

// Ticketliste — a list with detail (ST-02) with a dense table (AA-01):
// grouped by the day of the deadline with sums under the columns, shipped and
// saved views, pinned filters and the rest behind "Filter", column choice, row
// and bulk actions, a banner, and the open ticket as a preview beside the list
// with "Vollständig öffnen" to its record page.
//
// The page holds the tickets, since the example has no server, and nothing
// about the list: views, filters, search, sorting, grouping, columns, column
// widths, density and selection are the collection's, the open ticket the
// page type's.

import {format, parseISO} from 'date-fns'
import {useCallback, useMemo, useState} from 'react'
import {
  CollectionTable,
  InfoBanner,
  ListDetailPage,
  useCollection,
  useDateLocale,
  useLocalStorageViews,
  type DataTableGroupLabelContext,
  type UseCollectionOptions,
} from '../../index'
import {CURRENT_USER} from '../directory'
import {ExampleFrame} from '../frame'
import {TODAY} from '../today'
import {
  openTicket,
  patchTickets,
  ticketBulkActions,
  ticketPageActions,
  ticketRowActions,
  ticketToolbarActions,
  type TicketHandlers,
} from './actions'
import {tickets} from './data'
import {getTicketId, ticketFields, type Ticket} from './fields'
import {TicketNumberCell, TodosCell} from './TicketCells'
import {TicketPreview} from './TicketPreview'
import {ticketDefaults, ticketViews} from './views'

const CELLS = {id: TicketNumberCell, todos: TodosCell}

export interface TicketlisteProps {
  /** Overrides options of the collection, e.g. the snapshot kept in the address or the id its saved views are stored under. */
  options?: Partial<UseCollectionOptions<Ticket>>
  /** The ticket whose preview is open at the start. */
  defaultOpenId?: string
  /** Opens a ticket on its record page, from the preview, from "Bearbeiten" and with Cmd+Enter. Default: a toast says where it would lead. */
  onOpenFull?: (ticket: Ticket) => void
  /**
   * The address of a ticket's record page. With it the title of a row is a link: a click opens the preview, a
   * Cmd-click or the middle button opens the record page in a new tab.
   */
  rowHref?: (ticket: Ticket) => string
}

/** The page in the frame of the application. The frame provides language and tooltips, so the page reads them like a page of an app does. */
export function Ticketliste(props: TicketlisteProps) {
  return (
    <ExampleFrame currentPath="/tickets" crumbs={[{label: 'Tickets'}]}>
      <TicketlistePage {...props} />
    </ExampleFrame>
  )
}

function TicketlistePage({options, defaultOpenId, onOpenFull = openTicket, rowHref}: TicketlisteProps) {
  const [rows, setRows] = useState(tickets)
  const collectionId = options?.id ?? 'tickets'
  const [userViews, setUserViews] = useLocalStorageViews(collectionId)
  const collection = useCollection<Ticket>({
    id: collectionId,
    fields: ticketFields,
    rows,
    getRowId: getTicketId,
    views: ticketViews,
    userViews,
    onUserViewsChange: setUserViews,
    defaults: ticketDefaults,
    currentUser: CURRENT_USER,
    today: TODAY,
    viewCounts: true,
    ...options,
  })

  const handlers = useMemo<TicketHandlers>(
    () => ({
      assignToMe: changed => setRows(current => patchTickets(current, changed, {assignee: CURRENT_USER})),
      setStatus: (changed, status) => setRows(current => patchTickets(current, changed, {status})),
      openFull: onOpenFull,
    }),
    [onOpenFull],
  )
  const {clearSelection} = collection
  const dateLocale = useDateLocale()
  const groupedByDeadline = collection.state.grouping === 'deadline'
  // A group of one day names its weekday before the date.
  const withWeekday = useCallback(
    ({field, rows, label}: DataTableGroupLabelContext<Ticket>) => {
      const deadline = field.id === 'deadline' ? rows[0]?.deadline : null
      return deadline == null ? label : `${format(parseISO(deadline), 'EEEE', {locale: dateLocale})}, ${label}`
    },
    [dateLocale],
  )
  const content = useMemo(
    () => ({
      table: (
        <CollectionTable<Ticket>
          aria-label="Tickets"
          pinned={['id']}
          cells={CELLS}
          groupLabel={withWeekday}
          // The deadline stays a column while the list is grouped by it: the rows of a day still show their date.
          hideGroupedColumn={!groupedByDeadline}
        />
      ),
    }),
    [groupedByDeadline, withWeekday],
  )
  const rowActions = useCallback((ticket: Ticket) => ticketRowActions(ticket, handlers), [handlers])
  const bulkActions = useCallback((selected: Ticket[]) => ticketBulkActions(selected, handlers, clearSelection), [handlers, clearSelection])

  const detail = useCallback((ticket: Ticket) => <TicketPreview ticket={ticket} handlers={handlers} />, [handlers])

  return (
    <ListDetailPage<Ticket>
      title="Tickets"
      description="Die Tickets aller Kundenprojekte."
      actions={ticketPageActions}
      banner={
        <InfoBanner tone="info" title="Der April ist abgeschlossen">
          Zeiten lassen sich nur noch für Tage ab dem 1. Mai buchen.
        </InfoBanner>
      }
      collection={collection}
      content={content}
      toolbarActions={ticketToolbarActions}
      rowActions={rowActions}
      rowHref={rowHref}
      bulkActions={bulkActions}
      searchPlaceholder="Tickets durchsuchen"
      detail={detail}
      defaultOpenId={defaultOpenId}
      onOpenFull={onOpenFull}
    />
  )
}
