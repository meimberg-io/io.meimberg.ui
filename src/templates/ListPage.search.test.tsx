import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import {useCollection, type UseCollectionOptions} from '../hooks/use-collection'
import {getTicketId, ticketFields, tickets, type Ticket} from '../internal/record-list/test-harness'
import {CollectionList} from '../organisms/CollectionList'
import {ListPage, type ListPageProps} from './ListPage'

vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => false}))

function TicketsPage({options, ...props}: Partial<ListPageProps<Ticket>> & {options?: Partial<UseCollectionOptions<Ticket>>}) {
  const collection = useCollection<Ticket>({id: 'tickets', fields: ticketFields, rows: tickets, getRowId: getTicketId, ...options})
  return (
    <ListPage<Ticket>
      title="Tickets"
      collection={collection}
      content={{table: <CollectionList<Ticket> aria-label="Tickets" renderRow={ticket => ({title: ticket.title})} />}}
      {...props}
    />
  )
}

const searchFields = () => screen.queryAllByRole('button', {name: 'Search'})

describe('ListPage search (gap 135)', () => {
  it('shows the search while a field is searchable', () => {
    render(<TicketsPage />)
    expect(searchFields().length).toBeGreaterThan(0)
  })

  it('leaves the search out with search false', () => {
    render(<TicketsPage search={false} />)
    expect(searchFields()).toEqual([])
  })

  it('leaves the search out while no field is searchable, and shows it when the page asks for it', () => {
    const fields = ticketFields.map(field => ({...field, searchable: false}))
    const {unmount} = render(<TicketsPage options={{fields}} />)
    expect(searchFields()).toEqual([])
    unmount()
    render(<TicketsPage options={{fields}} search />)
    expect(searchFields().length).toBeGreaterThan(0)
  })
})
