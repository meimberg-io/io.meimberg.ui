import {describe, expect, it, vi} from 'vitest'
import {act, render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {Collection} from '../hooks/use-collection'
import {TicketCollection, tickets, type Ticket, type TicketCollectionProps} from '../internal/record-list/test-harness'
import type {RowActions} from '../lib/actions'
import {CollectionTable, type CollectionTableProps} from './CollectionTable'

vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => false}))

function setup(props: Partial<CollectionTableProps<Ticket>> = {}, harness: Omit<TicketCollectionProps, 'children' | 'onCollection'> = {}) {
  const latest: {collection: Collection<Ticket> | null} = {collection: null}
  const view = render(
    <TicketCollection {...harness} onCollection={collection => (latest.collection = collection)}>
      <CollectionTable<Ticket> {...props} />
    </TicketCollection>,
  )
  return {...view, collection: () => latest.collection!}
}

const bodyRows = () => Array.from(document.querySelectorAll<HTMLElement>('tbody > tr[data-key]'))
const dataRows = () => bodyRows().filter(row => row.dataset.key?.startsWith('row:'))
const groupRows = () => bodyRows().filter(row => row.dataset.key?.startsWith('group:'))
const firstCells = () => dataRows().map(row => within(row).getAllByRole('cell')[0]?.textContent)
const headers = () => screen.getAllByRole('columnheader').map(header => header.textContent)
const header = (name: string) => screen.getByRole('columnheader', {name: new RegExp(`^${name}`)})
const rowOf = (title: string) => screen.getByText(title).closest('tr')!

describe('CollectionTable', () => {
  it('renders the fields and rows of the collection', () => {
    setup({'aria-label': 'Tickets'})
    expect(screen.getByRole('table', {name: 'Tickets'})).toBeInTheDocument()
    expect(headers().filter(Boolean)).toEqual(['Title', 'Status', 'Estimate', 'Cost'])
    expect(firstCells()).toEqual(tickets.map(ticket => ticket.title))
  })

  it('shows the columns of the state in their order', () => {
    const {collection} = setup()
    act(() => collection().setColumns(['cost', 'title']))
    expect(headers().filter(Boolean)).toEqual(['Cost', 'Title'])
    act(() => collection().setColumns(null))
    expect(headers().filter(Boolean)).toEqual(['Title', 'Status', 'Estimate', 'Cost'])
  })

  it('writes a click on a column header to the sorting of the collection', async () => {
    const user = userEvent.setup()
    const {collection} = setup()
    await user.click(within(header('Cost')).getByRole('button'))
    expect(collection().state.sort).toEqual([{field: 'cost', direction: 'asc'}])
    expect(firstCells()).toEqual(['Unlock account', 'Check backup', 'Renew licence', 'Move phone'])
  })

  it('shows the sorting of the collection', () => {
    const {collection} = setup()
    act(() => collection().setSort([{field: 'title', direction: 'desc'}]))
    expect(header('Title')).toHaveAttribute('aria-sort', 'descending')
    expect(firstCells()).toEqual(['Unlock account', 'Renew licence', 'Move phone', 'Check backup'])
  })

  it('follows the filters, the search and the grouping of the collection', () => {
    const {collection} = setup()
    act(() => collection().setFilters([{field: 'status', operator: 'notIn', values: ['new']}]))
    expect(firstCells()).toEqual(['Renew licence', 'Check backup', 'Move phone'])
    act(() => collection().setGrouping('status'))
    expect(groupRows().map(row => row.dataset.key)).toEqual(['group:active', 'group:done'])
    act(() => collection().setSearch('backup'))
    expect(firstCells()).toEqual(['Check backup'])
  })

  it('formats durations by the display option of the view', () => {
    const {collection} = setup()
    expect(within(rowOf('Check backup')).getByText('1:30')).toBeInTheDocument()
    act(() => collection().setDisplay('duration', 'decimal'))
    expect(within(rowOf('Check backup')).getByText('1.50')).toBeInTheDocument()
  })

  it('wraps the table in the density of the collection', () => {
    const {container, collection} = setup()
    const wrapper = container.querySelector('[data-slot="collection-table"]')!
    expect(wrapper).toHaveAttribute('data-density', 'comfortable')
    expect(wrapper).toContainElement(screen.getByRole('table'))
    act(() => collection().setDensity('compact'))
    expect(wrapper).toHaveAttribute('data-density', 'compact')
  })

  describe('selection', () => {
    it('offers no selection without bulk actions on the list page', () => {
      setup()
      expect(screen.queryByRole('checkbox')).toBeNull()
    })

    it('offers selection with bulk actions and writes it to the collection', async () => {
      const user = userEvent.setup()
      const {collection} = setup({}, {page: {bulkActions: () => []}})
      await user.click(within(rowOf('Check backup')).getByRole('checkbox'))
      expect(collection().selection).toEqual(['C'])
      await user.click(screen.getByRole('checkbox', {name: 'Select all rows'}))
      expect(collection().selection).toEqual(['C', 'A', 'B', 'D'])
    })

    it('shows the selection of the collection with `selectable`', () => {
      const {collection} = setup({selectable: true})
      act(() => collection().setSelection(['B', 'D']))
      expect(within(rowOf('Unlock account')).getByRole('checkbox')).toBeChecked()
      expect(within(rowOf('Move phone')).getByRole('checkbox')).toBeChecked()
      expect(within(rowOf('Renew licence')).getByRole('checkbox')).not.toBeChecked()
      expect(rowOf('Unlock account')).toHaveAttribute('aria-selected', 'true')
    })

    it('can switch the selection off although the list page has bulk actions', () => {
      setup({selectable: false}, {page: {bulkActions: () => []}})
      expect(screen.queryByRole('checkbox')).toBeNull()
    })
  })

  describe('row actions', () => {
    const rowActions = (ticket: Ticket): RowActions => ({
      primary: {id: 'open', label: `Open ${ticket.id}`},
      menu: [{id: 'close', label: 'Close'}],
    })

    it('takes the row actions and the open handler from the list page', async () => {
      const user = userEvent.setup()
      const onRowOpen = vi.fn()
      setup({}, {page: {rowActions, onRowOpen}})
      expect(within(rowOf('Move phone')).getByRole('button', {name: 'Open D'})).toBeInTheDocument()
      await user.click(screen.getByRole('button', {name: 'Move phone'}))
      expect(onRowOpen).toHaveBeenCalledExactlyOnceWith(tickets[3])
    })

    it('lets its own props override the list page', () => {
      setup({rowActions: ticket => ({primary: {id: 'edit', label: `Edit ${ticket.id}`}})}, {page: {rowActions}})
      expect(within(rowOf('Move phone')).getByRole('button', {name: 'Edit D'})).toBeInTheDocument()
      expect(within(rowOf('Move phone')).queryByRole('button', {name: 'Open D'})).toBeNull()
    })
  })

  describe('states and footer', () => {
    it('shows loading and error of the collection', () => {
      const {unmount} = setup({}, {options: {rows: [], loading: true}})
      expect(screen.getByRole('status')).toHaveTextContent('Loading')
      unmount()
      setup({}, {options: {error: {title: 'The tickets could not be loaded'}}})
      expect(screen.getByRole('alert')).toHaveTextContent('The tickets could not be loaded')
    })

    it('shows its totals row on its own, and leaves it to a page that has a footer', () => {
      const {unmount} = setup()
      expect(document.querySelector('tfoot')).not.toBeNull()
      unmount()
      setup({}, {page: {footer: true}})
      expect(document.querySelector('tfoot')).toBeNull()
      unmount()
    })

    it('shows the totals row on a page with a footer when asked to', () => {
      setup({showFooter: true}, {page: {footer: true}})
      expect(document.querySelector('tfoot')).not.toBeNull()
    })
  })

  describe('table props', () => {
    it('passes pinned columns, cell renderers and data attributes through', () => {
      setup({pinned: ['title'], cells: {cost: ({row}) => <em>{row.cost} euros</em>}, 'data-testid': 'tickets'})
      expect(screen.getByTestId('tickets')).toHaveAttribute('data-slot', 'data-table')
      expect(within(rowOf('Move phone')).getByText('400 euros')).toBeInTheDocument()
      expect((within(rowOf('Move phone')).getAllByRole('cell')[0] as HTMLElement).style.position).toBe('sticky')
    })

    it('lets the user resize columns without a caller that keeps the widths', () => {
      setup()
      expect(screen.getByRole('separator', {name: 'Resize column Title'})).toBeInTheDocument()
    })

    it('reads the mode of the collection: a server answer is not sorted again', () => {
      const {collection} = setup({totals: {count: 40}}, {options: {mode: 'server', total: 40}})
      act(() => collection().setSort([{field: 'cost', direction: 'desc'}]))
      expect(firstCells()).toEqual(tickets.map(ticket => ticket.title))
      expect(header('Cost')).toHaveAttribute('aria-sort', 'descending')
    })
  })
})
