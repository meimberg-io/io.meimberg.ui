'use client'

// The client half of the server page. The rows are the server's answer to the
// snapshot `answered`; the collection runs in server mode and filters nothing
// itself. A change goes into the address through `useUrlCollection`, Next
// renders the server component again, and new rows arrive as props. Until
// they do, the address is ahead of the answer and the list shows as loading.

import { CollectionTable, ListPage, useCollection, type CollectionSnapshot } from '@meimberg/ui'
import { useUrlCollection } from '@meimberg/ui/next'
import { PAGE_SIZE, type RequestsAnswer } from '../requests/query'
import { SERVER_REQUEST_VIEW_TYPES, TODAY, getRequestId, requestDefaults, requestFields, requestViews, type ServiceRequest } from '../requests/requests'

interface ServerRequestsListProps extends RequestsAnswer {
  /** The snapshot the server read from the address and answered. */
  answered: CollectionSnapshot
}

const same = (a: CollectionSnapshot, b: CollectionSnapshot) => JSON.stringify(a) === JSON.stringify(b)

export function ServerRequestsList({ answered, rows, total, totals, groups }: ServerRequestsListProps) {
  // The configuration the server component read the address with.
  const config = { fields: requestFields, views: requestViews, defaults: requestDefaults, viewTypes: SERVER_REQUEST_VIEW_TYPES }
  const address = useUrlCollection(config)
  const collection = useCollection({
    ...config,
    id: 'requests-server',
    rows,
    getRowId: getRequestId,
    mode: 'server',
    total,
    loading: !same(address.snapshot, answered),
    today: TODAY,
    ...address,
  })

  return (
    <ListPage
      title="Anfragen (Server)"
      description="Server-Betrieb: Der Server liest die Adresse und liefert die passende Seite samt Summen."
      collection={collection}
      pageSize={PAGE_SIZE}
      totals={totals}
      searchPlaceholder="Anfragen durchsuchen"
      content={{
        table: <CollectionTable<ServiceRequest> pinned={['id']} groups={groups} totals={{ count: total, aggregates: totals }} />,
      }}
    />
  )
}
