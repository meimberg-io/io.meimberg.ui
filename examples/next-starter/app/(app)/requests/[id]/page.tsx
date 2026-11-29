// The record page of one request. This server component loads the request and
// its history from the store and reads where it stands in the list it was
// opened from: the link of the list carries the list's address in `from`, the
// server reads it with `parseCollection` and the same configuration the list
// uses, and `orderRows` orders the rows the way the list shows them. The client
// component binds the form to a server action per field.

import { orderRows, parseCollection, recordPaging } from '@meimberg/ui/collection'
import { ORDER_OPTIONS } from '../query'
import { REQUEST_VIEW_TYPES, requestDefaults, requestFields, requestViews } from '../requests'
import { historyOf, listRequests, loadRequest } from '../store'
import { RequestRecord } from './request-record'

interface RequestPageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function RequestPage({ params, searchParams }: RequestPageProps) {
  const { id } = await params
  const { from: given } = await searchParams
  const from = typeof given === 'string' ? given : ''
  const snapshot = parseCollection(new URLSearchParams(from), {
    fields: requestFields,
    views: requestViews,
    defaults: requestDefaults,
    viewTypes: REQUEST_VIEW_TYPES,
  })
  const ids = orderRows(listRequests(), requestFields, snapshot.state, ORDER_OPTIONS).map(request => request.id)
  const paging = recordPaging(ids, id, {
    href: other => `/requests/${other}?from=${encodeURIComponent(from)}`,
  })
  return (
    <RequestRecord
      id={id}
      request={loadRequest(id) ?? null}
      history={historyOf(id)}
      renderedAt={new Date().toISOString()}
      paging={paging}
      back={{ label: 'Anfragen', href: from === '' ? '/requests' : `/requests?${from}` }}
    />
  )
}
