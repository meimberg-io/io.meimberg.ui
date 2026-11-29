// The same list in server mode. This server component reads the state of the
// collection from the address with `parseCollection`, the same fields, views,
// defaults and view types the client uses, answers it with one page of rows, and hands
// rows, count, sums and the snapshot it answered to the client component.

import { parseCollection } from '@meimberg/ui/collection'
import { queryRequests } from '../requests/query'
import { SERVER_REQUEST_VIEW_TYPES, requestDefaults, requestFields, requestViews } from '../requests/requests'
import { listRequests } from '../requests/store'
import { ServerRequestsList } from './server-requests-list'

interface ServerRequestsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function ServerRequestsPage({ searchParams }: ServerRequestsPageProps) {
  const snapshot = parseCollection(await searchParams, {
    fields: requestFields,
    views: requestViews,
    defaults: requestDefaults,
    viewTypes: SERVER_REQUEST_VIEW_TYPES,
  })
  const answer = queryRequests(listRequests(), snapshot)
  return <ServerRequestsList answered={snapshot} {...answer} />
}
