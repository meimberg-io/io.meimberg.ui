import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, fireEvent, render, screen, within} from '@testing-library/react'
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
      expect(within(rowOf('Move phone')).getByRole('button', {name: /^Edit D/})).toBeInTheDocument()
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

    it('shows its summary row and claims the sums from the page around it', () => {
      const release = vi.fn()
      const claimSums = vi.fn(() => release)
      const {unmount} = setup({}, {page: {claimSums}})
      expect(within(document.querySelector<HTMLElement>('tfoot')!).getByText('€1,000.00')).toBeInTheDocument()
      expect(claimSums).toHaveBeenCalledTimes(1)
      expect(release).not.toHaveBeenCalled()
      unmount()
      expect(release).toHaveBeenCalledTimes(1)
    })

    it('claims nothing when it is told to show no summary row', () => {
      const claimSums = vi.fn(() => () => {})
      setup({showFooter: false}, {page: {claimSums}})
      expect(document.querySelector('tfoot')).toBeNull()
      expect(claimSums).not.toHaveBeenCalled()
    })

    it('shows the server totals of the page in its summary row', () => {
      setup({}, {options: {mode: 'server', total: 40}, page: {totals: {cost: 12000}}})
      const summary = document.querySelector<HTMLElement>('tfoot')!
      expect(within(summary).getByText('€12,000.00')).toBeInTheDocument()
      expect(within(summary).getByText('40 rows')).toBeInTheDocument()
    })
  })

  describe('height', () => {
    /** jsdom lays nothing out; a filling table needs a document with a height to fill. */
    const withLayout = () => vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)
    const scrollArea = () => screen.getByRole('group', {name: 'Data table'})

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('grows with its content by default', () => {
      withLayout()
      setup()
      expect(scrollArea().style.maxHeight).toBe('')
      expect(document.querySelector('[data-slot="collection-table"]')).not.toHaveClass('md:h-full')
    })

    it('takes the height of its parent with `maxHeight="fill"` and scrolls inside', () => {
      withLayout()
      setup({maxHeight: 'fill', className: 'mt-2'})
      expect(document.querySelector('[data-slot="collection-table"]')).toHaveClass('md:flex', 'md:h-full', 'md:min-h-0', 'md:flex-col')
      expect(document.querySelector('[data-slot="data-table"]')).toHaveClass('md:flex', 'md:max-h-full', 'md:min-h-0', 'mt-2')
      expect(scrollArea().style.maxHeight).toBe('100%')
    })

    it('fills inside a page that fills, and a height of its own wins', () => {
      withLayout()
      const {unmount} = setup({}, {page: {fill: true}})
      expect(scrollArea().style.maxHeight).toBe('100%')
      unmount()
      setup({maxHeight: 400}, {page: {fill: true}})
      expect(scrollArea().style.maxHeight).toBe('400px')
    })

    it('renders every row where nothing is laid out', () => {
      setup({maxHeight: 'fill'})
      expect(dataRows()).toHaveLength(4)
      expect(scrollArea().style.maxHeight).toBe('')
    })
  })

  describe('table props', () => {
    it('passes pinned columns, cell renderers and data attributes through', () => {
      setup({pinned: ['title'], cells: {cost: ({row}) => <em>{row.cost} euros</em>}, 'data-testid': 'tickets'})
      expect(screen.getByTestId('tickets')).toHaveAttribute('data-slot', 'data-table')
      expect(within(rowOf('Move phone')).getByText('400 euros')).toBeInTheDocument()
      expect((within(rowOf('Move phone')).getAllByRole('cell')[0] as HTMLElement).style.position).toBe('sticky')
    })

    it('keeps the column widths in the state of the collection, so they are part of the view', async () => {
      const user = userEvent.setup()
      const {collection} = setup()
      const handle = screen.getByRole('separator', {name: 'Resize column Title'})
      handle.focus()
      await user.keyboard('{ArrowRight}')
      const width = collection().state.columnSizes.title
      expect(width).toBeGreaterThan(0)
      expect(collection().dirty).toBe(true)
      act(() => collection().setColumnSizes({title: 321}))
      expect(document.querySelector<HTMLElement>('col')!.style.width).toBe('321px')
    })

    it('reports a dragged width once, on release, and marks the view as changed with it', () => {
      const onSnapshotChange = vi.fn()
      const {collection} = setup({}, {options: {onSnapshotChange}})
      const handle = screen.getByRole('separator', {name: 'Resize column Title'})
      // jsdom has no pointer capture.
      handle.setPointerCapture = () => {}
      handle.releasePointerCapture = () => {}
      const startWidth = Number(handle.getAttribute('aria-valuenow'))

      fireEvent.pointerDown(handle, {pointerId: 1, clientX: 100})
      for (const clientX of [110, 125, 140, 160]) fireEvent.pointerMove(handle, {pointerId: 1, clientX})
      // The column follows the pointer, the collection hears nothing yet.
      expect(document.querySelector<HTMLElement>('col')!.style.width).toBe(`${startWidth + 60}px`)
      expect(onSnapshotChange).not.toHaveBeenCalled()
      expect(collection().dirty).toBe(false)

      fireEvent.pointerUp(handle, {pointerId: 1, clientX: 160})
      expect(onSnapshotChange).toHaveBeenCalledTimes(1)
      expect(collection().state.columnSizes).toEqual({title: startWidth + 60})
      expect(collection().dirty).toBe(true)

      // A release without a drag reports nothing.
      fireEvent.pointerUp(handle, {pointerId: 1, clientX: 160})
      expect(onSnapshotChange).toHaveBeenCalledTimes(1)
    })

    it('hands the widths to a caller that keeps them itself', async () => {
      const user = userEvent.setup()
      const onColumnSizeChange = vi.fn()
      const {collection} = setup({columnSizes: {title: 200}, onColumnSizeChange})
      screen.getByRole('separator', {name: 'Resize column Title'}).focus()
      await user.keyboard('{ArrowRight}')
      expect(onColumnSizeChange).toHaveBeenCalled()
      expect(collection().state.columnSizes).toEqual({})
    })

    it('shows the count and the sums of whole groups and of the whole list on one page of a paging collection', () => {
      const {collection} = setup({}, {options: {pageSize: 1}})
      act(() => collection().setGrouping('status'))
      // The page holds the one row of the first group; "Done" has two rows on later pages.
      expect(dataRows()).toHaveLength(1)
      act(() => collection().setPage(3))
      const done = groupRows().find(row => row.dataset.key === 'group:done')!
      expect(within(done).getByText('2 rows')).toBeInTheDocument()
      expect(within(done).getByText('€500.00')).toBeInTheDocument()
      const summary = document.querySelector<HTMLElement>('tfoot')!
      expect(within(summary).getByText('4 rows')).toBeInTheDocument()
      expect(within(summary).getByText('€1,000.00')).toBeInTheDocument()
    })

    it('reads the mode of the collection: a server answer is not sorted again', () => {
      const {collection} = setup({totals: {count: 40}}, {options: {mode: 'server', total: 40}})
      act(() => collection().setSort([{field: 'cost', direction: 'desc'}]))
      expect(firstCells()).toEqual(tickets.map(ticket => ticket.title))
      expect(header('Cost')).toHaveAttribute('aria-sort', 'descending')
    })
  })

  describe('nothing there and nothing matches (gap 100)', () => {
    it('shows emptyAll while the collection holds no row, and "No matches" while a filter leaves none', () => {
      const {unmount} = setup({emptyAll: <p>No tickets yet.</p>}, {options: {rows: []}})
      expect(screen.getByText('No tickets yet.')).toBeInTheDocument()
      unmount()
      const {collection} = setup({emptyAll: <p>No tickets yet.</p>})
      act(() => collection().setFilters([{field: 'cost', operator: 'gt', values: ['9000']}]))
      expect(screen.queryByText('No tickets yet.')).toBeNull()
      expect(screen.getByText('No matches')).toBeInTheDocument()
      expect(screen.getByText('No row matches the filters and the search.')).toBeInTheDocument()
    })

    it('keeps the empty state it is given for "nothing matches"', () => {
      const {collection} = setup({empty: <p>No ticket matches.</p>})
      act(() => collection().setSearch('no such ticket'))
      expect(screen.getByText('No ticket matches.')).toBeInTheDocument()
    })
  })

  it('shows the groups of alwaysGroups with the hint of groupEmpty (gap 106)', () => {
    const {collection} = setup({alwaysGroups: true, groupEmpty: () => 'No ticket here'}, {options: {rows: tickets.filter(ticket => ticket.status === 'done')}})
    act(() => collection().setGrouping('status'))
    expect(groupRows().map(row => row.dataset.key)).toEqual(['group:new', 'group:active', 'group:done'])
    expect(screen.getAllByText('No ticket here')).toHaveLength(2)
  })

  it('counts the group of the last row as a lower bound while another cursor follows (gap 136)', () => {
    setup({}, {options: {mode: 'server', rows: [tickets[1]!, tickets[3]!, tickets[0]!, tickets[2]!], nextCursor: 'c2', defaultSnapshot: {state: {grouping: 'status'}}}})
    const done = groupRows().find(row => row.dataset.key === 'group:done')!
    expect(within(done).getByText('2+')).toBeInTheDocument()
    expect(within(done).getByText('At least 2 rows')).toBeInTheDocument()
    expect(within(groupRows().find(row => row.dataset.key === 'group:new')!).getByText('1 row')).toBeInTheDocument()
  })

  it('sorts a group of alwaysGroups in among the groups in server mode without groups, by field id (gaps 137, 138)', () => {
    const {collection} = setup(
      {alwaysGroups: {status: ['active']}},
      {options: {mode: 'server', rows: tickets.filter(ticket => ticket.status !== 'active'), defaultSnapshot: {state: {sort: [{field: 'status', direction: 'asc'}]}}}},
    )
    act(() => collection().setGrouping('status'))
    expect(groupRows().map(row => row.dataset.key)).toEqual(['group:active', 'group:done', 'group:new'])
    act(() => collection().setGrouping('title'))
    expect(groupRows().map(row => row.dataset.key)).not.toContain('group:active')
  })
})
