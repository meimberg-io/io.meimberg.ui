import {describe, expect, it, vi} from 'vitest'
import {act, fireEvent, render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {Collection} from '../hooks/use-collection'
import {TicketCollection, tickets, type Ticket, type TicketCollectionProps} from '../internal/record-list/test-harness'
import type {RowActions} from '../lib/actions'
import {CollectionTiles, type CollectionTilesProps} from './CollectionTiles'

function setup(props: Partial<CollectionTilesProps<Ticket>> = {}, harness: Omit<TicketCollectionProps, 'children' | 'onCollection'> = {}) {
  const latest: {collection: Collection<Ticket> | null} = {collection: null}
  const view = render(
    <TicketCollection {...harness} onCollection={collection => (latest.collection = collection)}>
      <CollectionTiles<Ticket>
        renderTile={(ticket, context) => (
          <span data-selected={context.selected} data-focused={context.focused}>
            {ticket.title}
          </span>
        )}
        {...props}
      />
    </TicketCollection>,
  )
  return {...view, collection: () => latest.collection!}
}

const tiles = () => screen.queryAllByRole('listitem')
const titles = () => tiles().map(item => item.querySelector('[data-slot="content"]')?.textContent)
const tile = (title: string) => screen.getByText(title).closest<HTMLElement>('[role="listitem"]')!
const groupHeader = (label: string) => screen.getByText(label).closest<HTMLElement>('[data-slot="group-header"]')!

describe('CollectionTiles', () => {
  it('shows the rows of the collection as tiles of a grid', () => {
    setup({'aria-label': 'Tickets', minTileWidth: '20rem'})
    const list = screen.getByRole('list', {name: 'Tickets'})
    expect(list).toHaveAttribute('data-slot', 'grid')
    expect(list.style.gridTemplateColumns).toContain('20rem')
    expect(titles()).toEqual(tickets.map(ticket => ticket.title))
  })

  it('follows the search and the sorting of the collection', () => {
    const {collection} = setup()
    act(() => collection().setSort([{field: 'title', direction: 'asc'}]))
    expect(titles()).toEqual(['Check backup', 'Move phone', 'Renew licence', 'Unlock account'])
    act(() => collection().setSearch('phone'))
    expect(titles()).toEqual(['Move phone'])
  })

  it('shows a group as a section with heading, count and sums', () => {
    const {collection} = setup()
    act(() => collection().setGrouping('status'))
    const done = groupHeader('Done')
    expect(within(done).getByText('2 entries')).toBeInTheDocument()
    expect(within(done).getByText('Cost').nextElementSibling).toHaveTextContent('€500.00')
    const section = screen.getByRole('group', {name: 'Done'})
    expect(within(section).getAllByRole('listitem')).toHaveLength(2)
    expect(within(section).getByRole('list', {name: 'Done'})).toHaveAttribute('data-slot', 'grid')
  })

  it('takes its own label and actions in the group header', async () => {
    const user = userEvent.setup()
    const run = vi.fn()
    const {collection} = setup({
      groupLabel: ({key, rows}) => `${key} (${rows.length})`,
      groupActions: ({key}) => [
        {id: 'add', label: `Add ${key}`, primary: true, run},
        {id: 'close', label: 'Close all'},
      ],
    })
    act(() => collection().setGrouping('status'))
    const header = screen.getByText('done (2)').closest<HTMLElement>('[data-slot="group-header"]')!
    await user.click(within(header).getByRole('button', {name: 'Add done'}))
    expect(run).toHaveBeenCalledTimes(1)
    expect(within(header).getByRole('button', {name: 'Group actions'})).toBeInTheDocument()
    expect(within(screen.getByRole('list', {name: 'done (2)'})).getAllByRole('listitem')).toHaveLength(2)
  })

  it('collapses a group', async () => {
    const user = userEvent.setup()
    const {collection} = setup()
    act(() => collection().setGrouping('status'))
    await user.click(within(groupHeader('Done')).getByRole('button', {name: 'Collapse group'}))
    expect(titles()).toEqual(['Unlock account', 'Move phone'])
  })

  it('moves the focus through the tiles with the arrow keys and opens a tile with Enter', async () => {
    const user = userEvent.setup()
    const onRowOpen = vi.fn()
    setup({}, {page: {onRowOpen}})
    expect(tiles().filter(item => item.tabIndex === 0)).toHaveLength(1)
    await user.tab()
    expect(tile('Renew licence')).toHaveFocus()
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(tile('Check backup')).toHaveFocus()
    expect(screen.getByText('Check backup')).toHaveAttribute('data-focused', 'true')
    await user.keyboard('{ArrowLeft}')
    expect(tile('Unlock account')).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(tile('Check backup')).toHaveFocus()
    await user.keyboard('{End}{Enter}')
    expect(onRowOpen).toHaveBeenCalledExactlyOnceWith(tickets[3])
  })

  it('moves up and down within the column of the grid', async () => {
    const user = userEvent.setup()
    setup()
    // Two columns of 200 px: A B / C D.
    tiles().forEach((element, index) => {
      const left = (index % 2) * 200
      const top = Math.floor(index / 2) * 100
      element.getBoundingClientRect = () => new DOMRect(left, top, 200, 100)
    })
    await user.tab()
    await user.keyboard('{ArrowDown}')
    expect(tile('Check backup')).toHaveFocus()
    await user.keyboard('{ArrowRight}{ArrowUp}')
    expect(tile('Unlock account')).toHaveFocus()
  })

  describe('selection', () => {
    it('offers selection with bulk actions on the list page and writes it to the collection', async () => {
      const user = userEvent.setup()
      const {collection} = setup({}, {page: {bulkActions: () => []}})
      await user.click(within(tile('Move phone')).getByRole('checkbox'))
      expect(collection().selection).toEqual(['D'])
      expect(screen.getByText('Move phone')).toHaveAttribute('data-selected', 'true')
      act(() => tile('Renew licence').focus())
      await user.keyboard(' ')
      expect(collection().selection).toEqual(['D', 'A'])
    })

    it('offers no selection without bulk actions, and shows the selection of the collection with `selectable`', () => {
      const {collection, unmount} = setup()
      expect(screen.queryByRole('checkbox')).toBeNull()
      unmount()
      const second = setup({selectable: true})
      act(() => second.collection().setSelection(['B']))
      expect(within(tile('Unlock account')).getByRole('checkbox')).toBeChecked()
      expect(collection().selection).toEqual([])
    })
  })

  it('takes the row actions from the list page and offers them as a context menu', async () => {
    const rowActions = (ticket: Ticket): RowActions => ({
      primary: {id: 'open', label: `Open ${ticket.id}`},
      menu: [{id: 'close', label: 'Close'}],
    })
    setup({}, {page: {rowActions}})
    expect(within(tile('Check backup')).getByRole('button', {name: 'Open C'})).toBeInTheDocument()
    fireEvent.contextMenu(tile('Check backup'))
    const menu = await screen.findByRole('menu', {name: 'More actions'})
    expect(within(menu).getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Open C', 'Close'])
  })

  describe('states', () => {
    it('shows skeleton tiles while the first rows load', () => {
      setup({}, {options: {rows: [], loading: true}})
      expect(screen.getByRole('status')).toHaveTextContent('Loading')
      expect(tiles()).toHaveLength(0)
    })

    it('shows the error of the collection', () => {
      setup({}, {options: {error: {description: 'The service does not answer.'}}})
      expect(screen.getByRole('alert')).toHaveTextContent('The service does not answer.')
    })

    it('shows the empty state when the filters match nothing', () => {
      const {collection} = setup()
      act(() => collection().setFilters([{field: 'cost', operator: 'gt', values: ['9000']}]))
      expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
      expect(screen.queryByRole('list')).toBeNull()
    })
  })

  it('carries the density of the collection', () => {
    const {container, collection} = setup()
    act(() => collection().setDensity('compact'))
    expect(container.querySelector('[data-slot="collection-tiles"]')).toHaveAttribute('data-density', 'compact')
  })
})
