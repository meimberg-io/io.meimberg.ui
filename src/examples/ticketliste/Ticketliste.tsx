'use client'

// Ticketliste — a list page (ST-01) with a dense table (AA-01): grouped by
// deadline, with shipped and saved views, pinned filters and the rest behind
// "Filter", column choice, a duration format, row and bulk actions, a banner
// and a breakdown in the side panel.
//
// The page holds the tickets, since the example has no server, and nothing
// about the list: views, filters, search, sorting, grouping, columns, density
// and selection are the collection's.

import {useCallback, useMemo, useState} from 'react'
import {
  CollectionBreakdown,
  CollectionTable,
  InfoBanner,
  ListPage,
  useCollection,
  useLocalStorageViews,
  type DataTableCellContext,
  type UseCollectionOptions,
} from '../../index'
import {CURRENT_USER} from '../directory'
import {DURATION_FORMAT} from '../display'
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
import {DeadlineCell, ProgressCell} from './TicketCells'
import {ticketDefaults, ticketViews} from './views'

const DISPLAY_OPTIONS = [DURATION_FORMAT]

const CELLS = {
  deadline: ({row}: DataTableCellContext<Ticket>) => <DeadlineCell ticket={row} />,
  progress: ({value}: DataTableCellContext<Ticket>) => <ProgressCell value={value as number} />,
}

const CONTENT = {
  table: <CollectionTable<Ticket> aria-label="Tickets" pinned={['id', 'title']} cells={CELLS} maxHeight={640} />,
}

export interface TicketlisteProps {
  /** Overrides options of the collection, e.g. the snapshot kept in the address or the id its saved views are stored under. */
  options?: Partial<UseCollectionOptions<Ticket>>
}

export function Ticketliste({options}: TicketlisteProps) {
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
    today: TODAY,
    ...options,
  })

  const handlers = useMemo<TicketHandlers>(
    () => ({
      assignToMe: changed => setRows(current => patchTickets(current, changed, {assignee: CURRENT_USER})),
      setStatus: (changed, status) => setRows(current => patchTickets(current, changed, {status})),
    }),
    [],
  )
  const {clearSelection} = collection
  const rowActions = useCallback((ticket: Ticket) => ticketRowActions(ticket, handlers), [handlers])
  const bulkActions = useCallback((selected: Ticket[]) => ticketBulkActions(selected, handlers, clearSelection), [handlers, clearSelection])

  return (
    <ExampleFrame currentPath="/tickets" crumbs={[{label: 'Tickets'}]}>
      <ListPage<Ticket>
        title="Tickets"
        description="Die Tickets aller Kundenprojekte."
        actions={ticketPageActions}
        banner={
          <InfoBanner italic={false}>
            Der April ist abgeschlossen. Zeiten lassen sich nur noch für Tage ab dem 1. Mai buchen.
          </InfoBanner>
        }
        collection={collection}
        content={CONTENT}
        displayOptions={DISPLAY_OPTIONS}
        toolbarActions={ticketToolbarActions}
        rowActions={rowActions}
        onRowOpen={openTicket}
        bulkActions={bulkActions}
        aside={<CollectionBreakdown field="status" />}
        asideTitle="Nach Status"
        searchPlaceholder="Tickets durchsuchen"
      />
    </ExampleFrame>
  )
}
