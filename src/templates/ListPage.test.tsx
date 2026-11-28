import {useEffect} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {act, render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useCollection, type Collection, type UseCollectionOptions} from '../hooks/use-collection'
import {de} from '../i18n/de'
import {UiI18nProvider} from '../i18n/context'
import {getTicketId, ticketFields, tickets, type Ticket} from '../internal/record-list/test-harness'
import type {Action, RowActions} from '../lib/actions'
import type {CollectionView} from '../lib/collection'
import {CollectionList} from '../organisms/CollectionList'
import {CollectionTable} from '../organisms/CollectionTable'
import {CollectionTiles} from '../organisms/CollectionTiles'
import {ListPage, type ListPageProps} from './ListPage'

vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => false}))

const views: CollectionView[] = [
  {id: 'all', label: 'All tickets', state: {}},
  {id: 'done', label: 'Done', state: {filters: [{field: 'status', operator: 'in', values: ['done']}]}},
]

const content = {
  table: <CollectionTable<Ticket> aria-label="Tickets as table" />,
  list: <CollectionList<Ticket> aria-label="Tickets as list" renderRow={ticket => <span>{ticket.title}</span>} />,
  tiles: <CollectionTiles<Ticket> aria-label="Tickets as tiles" renderTile={ticket => <span>{ticket.title}</span>} />,
}

interface TicketsPageProps extends Partial<ListPageProps<Ticket>> {
  options?: Partial<UseCollectionOptions<Ticket>>
  onCollection?: (collection: Collection<Ticket>) => void
}

function TicketsPage({options, onCollection, ...props}: TicketsPageProps) {
  const collection = useCollection<Ticket>({
    id: 'tickets',
    fields: ticketFields,
    rows: tickets,
    getRowId: getTicketId,
    viewTypes: ['table', 'list', 'tiles'],
    ...options,
  })
  useEffect(() => {
    onCollection?.(collection)
  })
  return <ListPage<Ticket> title="Tickets" collection={collection} content={content} {...props} />
}

function setup(props: TicketsPageProps = {}) {
  const latest: {collection: Collection<Ticket> | null} = {collection: null}
  const view = render(<TicketsPage {...props} onCollection={collection => (latest.collection = collection)} />)
  return {...view, collection: () => latest.collection!}
}

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)
const follows = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

const rowActions = (ticket: Ticket): RowActions => ({
  primary: {id: 'open', label: `Open ${ticket.id}`},
  menu: [{id: 'close', label: 'Close'}],
})

describe('ListPage', () => {
  describe('zones', () => {
    it('renders the zones in the order of the catalog', () => {
      const {collection} = setup({
        options: {views},
        banner: <p>Read only this week</p>,
        intro: <p>Key figures</p>,
        bulkActions: () => [{id: 'close', label: 'Close all'}],
        aside: <p>Breakdown by status</p>,
        asideTitle: 'By status',
      })
      act(() => {
        collection().setFilters([{field: 'status', operator: 'in', values: ['done', 'new']}])
        collection().setSelection(['A'])
      })
      const zones = [
        screen.getByRole('heading', {level: 1, name: 'Tickets'}),
        slot('banner')!,
        slot('view-tabs')!,
        slot('intro')!,
        slot('toolbar')!,
        slot('filter-row')!,
        slot('content')!,
        slot('bulk-action-bar')!,
        slot('list-footer')!,
        slot('list-aside')!,
      ]
      for (const zone of zones) expect(zone).toBeInTheDocument()
      for (let index = 1; index < zones.length; index += 1) expect(follows(zones[index - 1], zones[index])).toBe(true)
    })

    it('shows only header, toolbar, content and footer in the resting state', () => {
      setup()
      expect(screen.getByRole('heading', {level: 1, name: 'Tickets'})).toBeInTheDocument()
      for (const name of ['toolbar', 'content', 'list-footer']) expect(slot(name)).toBeInTheDocument()
      for (const name of ['banner', 'view-tabs', 'intro', 'filter-row', 'bulk-action-bar', 'list-aside']) expect(slot(name)).toBeNull()
    })

    it('adds no wrapper for a zone that shows nothing', () => {
      setup()
      const zones = Array.from(slot('list-page')!.children).map(child => (child as HTMLElement).dataset.slot)
      expect(zones).toEqual(['toolbar-zone', 'body'])
      expect(Array.from(slot('toolbar-zone')!.children).map(child => (child as HTMLElement).dataset.slot)).toEqual(['toolbar'])
      expect(Array.from(slot('body')!.children).map(child => (child as HTMLElement).dataset.slot)).toEqual(['main'])
      expect(Array.from(slot('main')!.children).map(child => (child as HTMLElement).dataset.slot)).toEqual(['content', 'list-footer'])
    })

    it('shows the view tabs from the second view on, or as soon as the state deviates', () => {
      const first = setup({options: {views: views.slice(0, 1)}})
      expect(slot('view-tabs')).toBeNull()
      act(() => first.collection().setGrouping('status'))
      expect(slot('view-tabs')).toBeInTheDocument()
      first.unmount()
      setup({options: {views}})
      expect(within(slot('view-tabs')!).getAllByRole('tab').map(tab => tab.textContent)).toEqual(['All tickets', 'Done'])
    })

    it('shows the filter row as soon as a filter, a sort or a search is set', () => {
      const {collection} = setup()
      act(() => collection().setSort([{field: 'cost', direction: 'desc'}]))
      expect(slot('filter-row')).toBeInTheDocument()
      expect(follows(slot('toolbar')!, slot('filter-row')!)).toBe(true)
      act(() => collection().setSort([]))
      expect(slot('filter-row')).toBeNull()
    })

    it('lets an intro that renders nothing take no room', () => {
      const Nothing = () => null
      setup({intro: <Nothing />})
      expect(slot('intro')).toBeEmptyDOMElement()
      expect(slot('intro')!.className).toContain('empty:hidden')
    })

    it('keeps the aside closed until it is opened and names it', async () => {
      const user = userEvent.setup()
      setup({aside: <p>Breakdown by status</p>, asideTitle: 'By status'})
      const aside = screen.getByRole('complementary', {name: 'By status'})
      expect(aside).toHaveAttribute('data-state', 'closed')
      expect(screen.getByText('Breakdown by status')).not.toBeVisible()
      await user.click(within(aside).getByRole('button', {name: 'Show By status'}))
      expect(aside).toHaveAttribute('data-state', 'open')
      expect(screen.getByText('Breakdown by status')).toBeVisible()
      expect(slot('body')).toContainElement(aside)
      expect(follows(slot('main')!, aside)).toBe(true)
    })

    it('names the aside from the labels without a title', () => {
      const {unmount} = setup({aside: <p>Breakdown</p>})
      expect(screen.getByRole('complementary', {name: 'Breakdown'})).toBeInTheDocument()
      unmount()
      render(
        <UiI18nProvider {...de}>
          <TicketsPage aside={<p>Nach Status</p>} />
        </UiI18nProvider>,
      )
      expect(screen.getByRole('complementary', {name: 'Auswertung'})).toBeInTheDocument()
    })
  })

  describe('page', () => {
    it('passes the props of Page through: description, actions as data, banner, contained', () => {
      const actions: Action[] = [
        {id: 'create', label: 'New ticket'},
        {id: 'import', label: 'Import'},
      ]
      const {container} = setup({description: 'All tickets of the team', actions, contained: false, 'data-testid': 'page'} as TicketsPageProps)
      expect(screen.getByText('All tickets of the team')).toBeInTheDocument()
      expect(screen.getByRole('button', {name: 'New ticket'}).className).toContain('bg-primary')
      expect(screen.getByRole('button', {name: 'Import'})).toBeInTheDocument()
      expect(container.querySelector('[class*="max-w-[1440px]"]')).toBeNull()
      expect(screen.getByTestId('page')).toHaveAttribute('data-slot', 'page')
    })

    it('hands toolbar actions and the search placeholder to the toolbar', async () => {
      const user = userEvent.setup()
      const run = vi.fn()
      const {collection} = setup({toolbarActions: [{id: 'export', label: 'Export', run}], searchPlaceholder: 'Search tickets'})
      await user.click(within(slot('toolbar')!).getByRole('button', {name: 'Export'}))
      expect(run).toHaveBeenCalledTimes(1)
      await user.type(screen.getByPlaceholderText('Search tickets'), 'phone')
      await vi.waitFor(() => expect(collection().state.search).toBe('phone'))
      expect(within(slot('content')!).getAllByRole('row')).toHaveLength(2)
    })
  })

  describe('content', () => {
    it('shows the content of the view type of the collection and switches with it', () => {
      const {collection} = setup()
      expect(slot('content')).toHaveAttribute('data-view-type', 'table')
      expect(screen.getByRole('table', {name: 'Tickets as table'})).toBeInTheDocument()
      expect(screen.queryByRole('list', {name: 'Tickets as list'})).toBeNull()

      act(() => collection().setViewType('list'))
      expect(screen.queryByRole('table')).toBeNull()
      expect(within(screen.getByRole('list', {name: 'Tickets as list'})).getAllByRole('listitem')).toHaveLength(4)

      act(() => collection().setViewType('tiles'))
      expect(screen.getByRole('list', {name: 'Tickets as tiles'})).toHaveAttribute('data-slot', 'grid')
    })

    it('falls back to the first content for a view type it has no content for', () => {
      setup({options: {viewTypes: ['board', 'table']}})
      expect(slot('content')).toHaveAttribute('data-view-type', 'table')
      expect(screen.getByRole('table', {name: 'Tickets as table'})).toBeInTheDocument()
    })

    it('keeps filters and selection when the view type changes', () => {
      const {collection} = setup({bulkActions: () => []})
      act(() => {
        collection().setFilters([{field: 'status', operator: 'in', values: ['done']}])
        collection().setSelection(['C'])
      })
      act(() => collection().setViewType('list'))
      const items = within(slot('content')!).getAllByRole('listitem')
      expect(items.map(item => item.querySelector('[data-slot="content"]')?.textContent)).toEqual(['Renew licence', 'Check backup'])
      expect(within(items[1]).getByRole('checkbox')).toBeChecked()
    })

    it('leaves the sums to the footer of the page', () => {
      setup()
      expect(document.querySelector('tfoot')).toBeNull()
      const footer = slot('list-footer')!
      expect(within(footer).getByText('4 rows')).toBeInTheDocument()
      expect(within(footer).getByText('€1,000.00')).toBeInTheDocument()
    })

    it('formats the sums in the footer by the display option of the view', () => {
      const {collection} = setup()
      expect(within(slot('list-footer')!).getByText('4:45')).toBeInTheDocument()
      act(() => collection().setDisplay('duration', 'decimal'))
      expect(within(slot('list-footer')!).getByText('4.75')).toBeInTheDocument()
    })

    it('pages through the footer with a page size', async () => {
      const user = userEvent.setup()
      const {collection} = setup({pageSize: 2, options: {mode: 'server', total: 4}, totals: {cost: 1000}})
      await user.click(screen.getByRole('button', {name: 'Next page'}))
      expect(collection().snapshot.page).toBe(2)
    })
  })

  describe('row actions', () => {
    it('reach the table, the row list and the tiles through the context', async () => {
      const user = userEvent.setup()
      const onRowOpen = vi.fn()
      const {collection} = setup({rowActions, onRowOpen})
      const row = screen.getByText('Move phone').closest('tr')!
      expect(within(row).getByRole('button', {name: 'Open D'})).toBeInTheDocument()
      expect(within(row).getByRole('button', {name: 'More actions'})).toBeInTheDocument()
      await user.click(screen.getByRole('button', {name: 'Move phone'}))
      expect(onRowOpen).toHaveBeenLastCalledWith(tickets[3])

      for (const viewType of ['list', 'tiles']) {
        act(() => collection().setViewType(viewType))
        const item = screen.getByText('Move phone').closest<HTMLElement>('[role="listitem"]')!
        expect(within(item).getByRole('button', {name: 'Open D'})).toBeInTheDocument()
        expect(within(item).getByRole('button', {name: 'More actions'})).toBeInTheDocument()
        await user.click(screen.getByText('Check backup'))
        expect(onRowOpen).toHaveBeenLastCalledWith(tickets[2])
      }
      expect(onRowOpen).toHaveBeenCalledTimes(3)
    })

    it('are absent without the props', () => {
      setup()
      expect(within(slot('content')!).queryByRole('button', {name: 'More actions'})).toBeNull()
    })
  })

  describe('bulk actions', () => {
    const bulkActions = vi.fn((rows: Ticket[]): Action[] => [{id: 'close', label: `Close ${rows.length}`}])

    it('offer selection in the content and show the bar for the selected rows', async () => {
      const user = userEvent.setup()
      const {collection} = setup({bulkActions})
      expect(slot('bulk-action-bar')).toBeNull()
      await user.click(within(screen.getByText('Renew licence').closest('tr')!).getByRole('checkbox'))
      await user.click(within(screen.getByText('Move phone').closest('tr')!).getByRole('checkbox'))
      const bar = screen.getByRole('group', {name: 'Bulk actions'})
      expect(within(bar).getByText('2 selected')).toBeInTheDocument()
      expect(within(bar).getByRole('button', {name: 'Close 2'})).toBeInTheDocument()
      expect(bulkActions).toHaveBeenLastCalledWith([tickets[0], tickets[3]])
      await user.click(within(bar).getByRole('button', {name: 'Clear selection'}))
      expect(collection().selection).toEqual([])
      expect(slot('bulk-action-bar')).toBeNull()
    })

    it('offer selection in every view type', async () => {
      const user = userEvent.setup()
      const {collection} = setup({bulkActions})
      for (const viewType of ['list', 'tiles']) {
        act(() => collection().setViewType(viewType))
        act(() => collection().clearSelection())
        await user.click(within(screen.getByText('Unlock account').closest<HTMLElement>('[role="listitem"]')!).getByRole('checkbox'))
        expect(collection().selection).toEqual(['B'])
        expect(within(screen.getByRole('group', {name: 'Bulk actions'})).getByText('1 selected')).toBeInTheDocument()
      }
    })

    it('are off without the prop: no checkbox, no bar', () => {
      const {collection} = setup()
      expect(within(slot('content')!).queryByRole('checkbox')).toBeNull()
      act(() => collection().setSelection(['A']))
      expect(slot('bulk-action-bar')).toBeNull()
    })
  })
})
