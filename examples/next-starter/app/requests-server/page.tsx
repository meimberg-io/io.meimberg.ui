// The same list in server mode. This server component reads the state of the
// collection from the address with `parseCollection`, the same fields, views
// and defaults the client uses, answers it with one page of rows, and hands
// rows, count, sums and the snapshot it answered to the client component.

import { parseCollection } from '@meimberg/ui/collection'
import { queryRequests } from '../requests/query'
import { requestDefaults, requestFields, requestViews } from '../requests/requests'
import { ServerRequestsList } from './server-requests-list'

interface ServerRequestsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function ServerRequestsPage({ searchParams }: ServerRequestsPageProps) {
  const snapshot = parseCollection(await searchParams, { fields: requestFields, views: requestViews, defaults: requestDefaults })
  const answer = queryRequests(snapshot)
  return <ServerRequestsList answered={snapshot} {...answer} />
}
