// A small collection for the tests of the content components that are bound
// to a collection: four invented tickets, a provider around the component
// under test, and the collection handed out to the test.

import {useEffect, type ReactNode} from 'react'
import {CollectionProvider} from '../../hooks/collection-context'
import {ListPageProvider, type ListPageContextValue} from '../../hooks/list-page-context'
import {useCollection, type Collection, type UseCollectionOptions} from '../../hooks/use-collection'
import {defineFields} from '../../lib/fields'

export interface Ticket {
  id: string
  title: string
  status: 'new' | 'active' | 'done'
  /** Minutes. */
  estimate: number
  /** EUR. */
  cost: number
}

export const ticketFields = defineFields<Ticket>([
  {id: 'title', label: 'Title', type: 'text', primary: true},
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    options: [
      {value: 'new', label: 'New'},
      {value: 'active', label: 'In progress'},
      {value: 'done', label: 'Done'},
    ],
  },
  {id: 'estimate', label: 'Estimate', type: 'duration', aggregate: 'sum'},
  {id: 'cost', label: 'Cost', type: 'currency', currency: 'EUR', aggregate: 'sum'},
])

export const tickets: Ticket[] = [
  {id: 'A', title: 'Renew licence', status: 'done', estimate: 30, cost: 300},
  {id: 'B', title: 'Unlock account', status: 'new', estimate: 120, cost: 100},
  {id: 'C', title: 'Check backup', status: 'done', estimate: 90, cost: 200},
  {id: 'D', title: 'Move phone', status: 'active', estimate: 45, cost: 400},
]

export const getTicketId = (ticket: Ticket) => ticket.id

export interface TicketCollectionProps {
  options?: Partial<UseCollectionOptions<Ticket>>
  /** What a list page would provide to its content. */
  page?: ListPageContextValue<Ticket>
  /** Receives the collection after every render. */
  onCollection?: (collection: Collection<Ticket>) => void
  children: ReactNode
}

export function TicketCollection({options, page, onCollection, children}: TicketCollectionProps) {
  const collection = useCollection<Ticket>({id: 'tickets', fields: ticketFields, rows: tickets, getRowId: getTicketId, ...options})
  useEffect(() => {
    onCollection?.(collection)
  })
  const content = page ? <ListPageProvider value={page}>{children}</ListPageProvider> : children
  return <CollectionProvider collection={collection}>{content}</CollectionProvider>
}
