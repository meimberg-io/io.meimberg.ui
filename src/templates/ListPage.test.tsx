import {useEffect} from 'react'
import {afterEach, describe, expect, it, vi} from 'vitest'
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

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

afterEach(() => {
  isMobile.value = false
  vi.restoreAllMocks()
})

/** jsdom lays nothing out; a filling list needs a document with a height to fill. */
const withLayout = () => vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)

const views: CollectionView[] = [
  {id: 'all', label: 'All tickets', state: {}},
  {id: 'done', label: 'Done', state: {filters: [{field: 'status', operator: 'in', values: ['done']}]}},
]

const content = {
  table: <CollectionTable<Ticket> aria-label="Tickets as table" />,
  list: <CollectionList<Ticket> aria-label="Tickets as list" renderRow={ticket => ({title: ticket.title})} />,
  tiles: <CollectionTiles<Ticket> aria-label="Tickets as tiles" renderTile={ticket => ({title: ticket.title})} />,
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
        slot('intro')!,
        slot('view-tabs')!,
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
      // The views stand beside grouping and display menu in one bar; without views, those stand alone.
      expect(zones).toEqual(['view-bar', 'toolbar-zone', 'body'])
      expect(Array.from(slot('view-settings')!.children).map(child => (child as HTMLElement).dataset.slot)).toEqual(['grouping', 'display-menu'])
      expect(Array.from(slot('toolbar-zone')!.children).map(child => (child as HTMLElement).dataset.slot)).toEqual(['toolbar'])
      expect(Array.from(slot('body')!.children).map(child => (child as HTMLElement).dataset.slot)).toEqual(['main'])
      expect(Array.from(slot('main')!.children).map(child => (child as HTMLElement).dataset.slot)).toEqual(['content-frame', 'list-footer'])
      expect(Array.from(slot('content-frame')!.children).map(child => (child as HTMLElement).dataset.slot)).toEqual(['content'])
    })

    it('shows the view types and the sorting menu above the list, and leaves out the display menu on request', async () => {
      const user = userEvent.setup()
      const sortOptions = [
        {id: 'title-asc', label: 'Title A–Z', sort: [{field: 'title', direction: 'asc' as const}]},
        {id: 'title-desc', label: 'Title Z–A', sort: [{field: 'title', direction: 'desc' as const}]},
      ]
      const {collection} = setup({viewTypeControl: true, sortOptions, displayMenu: false, options: {defaults: {sort: [{field: 'title', direction: 'asc'}]}}})
      expect(Array.from(slot('view-settings')!.children).map(child => (child as HTMLElement).dataset.slot)).toEqual(['sort-control', 'view-type', 'grouping'])
      const trigger = screen.getByRole('button', {name: 'Sorting: Title A–Z'})
      await user.click(trigger)
      await user.click(await screen.findByRole('menuitemradio', {name: 'Title Z–A'}))
      expect(collection().state.sort).toEqual([{field: 'title', direction: 'desc'}])
      expect(screen.getByRole('button', {name: 'Sorting: Title Z–A'})).toBeInTheDocument()
      // The menu names the sorting, so the filter row sets no chip for it.
      expect(document.querySelector('[data-slot="sort-chip"]')).toBeNull()
      await user.click(within(slot('view-type')!).getAllByRole('radio')[1]!)
      expect(collection().state.viewType).toBe('list')
    })

    it('stands the facets as a column beside the whole page from xl on', () => {
      vi.spyOn(window, 'matchMedia').mockImplementation(query => ({matches: query === '(min-width: 1280px)', media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false}))
      setup({facets: <p>Facet sections</p>, facetsTitle: 'Narrow down'})
      const column = screen.getByRole('complementary', {name: 'Narrow down'})
      expect(column).toHaveAttribute('data-slot', 'facet-column')
      expect(column).toHaveTextContent('Facet sections')
      // Beside the page, not inside it: the page title stands left of the column.
      expect(slot('page')!.contains(column)).toBe(false)
      expect(screen.queryByRole('button', {name: 'Narrow down'})).toBeNull()
    })

    it('stands the facets as a white panel on the edge of the page with facetsSurface="panel"', () => {
      vi.spyOn(window, 'matchMedia').mockImplementation(query => ({matches: query === '(min-width: 1280px)', media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false}))
      setup({facets: <p>Facet sections</p>, facetsTitle: 'Narrow down', facetsSurface: 'panel'})
      const column = screen.getByRole('complementary', {name: 'Narrow down'})
      expect(column).toHaveAttribute('data-surface', 'panel')
      expect(column).toHaveClass('bg-card', 'border-l', 'self-stretch')
      expect(column).not.toHaveClass('pr-8')
    })

    it('opens the facets below xl as a sheet from an action of the toolbar', async () => {
      const user = userEvent.setup()
      vi.spyOn(window, 'matchMedia').mockImplementation(query => ({matches: false, media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false}))
      setup({facets: <p>Facet sections</p>, facetsDescription: 'Fields to narrow the list by.'})
      expect(slot('facet-column')).toBeNull()
      await user.click(screen.getByRole('button', {name: 'Refine'}))
      const sheet = await screen.findByRole('dialog', {name: 'Refine'})
      expect(sheet).toHaveTextContent('Fields to narrow the list by.')
      expect(sheet).toHaveTextContent('Facet sections')
    })

    it('names a sorting no option matches as a custom one', () => {
      setup({sortOptions: [{id: 'title-asc', label: 'Title A–Z', sort: [{field: 'title', direction: 'asc'}]}], options: {defaults: {sort: [{field: 'status', direction: 'asc'}]}}})
      expect(screen.getByRole('button', {name: 'Sorting: Custom sorting'})).toBeInTheDocument()
    })

    it('shows the view tabs from the second view on; a changed state of the one view shows its actions in the toolbar', () => {
      const first = setup({options: {views: views.slice(0, 1)}})
      expect(slot('view-tabs')).toBeNull()
      act(() => first.collection().setGrouping('status'))
      expect(slot('view-tabs')).toBeNull()
      expect(slot('toolbar')).toContainElement(slot('view-actions'))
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
      // Apart from the views and filters below it: more room than between the zones that belong together.
      expect(slot('intro')).toHaveClass('mb-3')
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

    it('puts the toggle of the aside into the toolbar: the closed aside takes no column from `md` on', async () => {
      const user = userEvent.setup()
      setup({aside: <p>Breakdown by status</p>, asideTitle: 'By status'})
      const aside = screen.getByRole('complementary', {name: 'By status'})
      expect(aside).toHaveClass('md:hidden')
      const toggle = within(slot('toolbar')!).getByRole('button', {name: 'By status'})
      expect(toggle).toHaveAttribute('aria-pressed', 'false')
      // The own toggle of the aside is for narrow screens only.
      expect(within(aside).getByRole('button', {name: 'Show By status'})).toHaveClass('md:hidden')
      await user.click(toggle)
      expect(toggle).toHaveAttribute('aria-pressed', 'true')
      expect(aside).toHaveAttribute('data-state', 'open')
      expect(aside).not.toHaveClass('md:hidden')
      expect(aside).toHaveClass('md:w-72')
      expect(screen.getByText('Breakdown by status')).toBeVisible()
      await user.click(toggle)
      expect(aside).toHaveAttribute('data-state', 'closed')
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
      expect(screen.getByRole('button', {name: 'New ticket'}).className).toContain('state-ink')
      expect(screen.getByRole('button', {name: 'Import'})).toBeInTheDocument()
      expect(container.querySelector('[class*="max-w-[1440px]"]')).toBeNull()
      expect(screen.getByTestId('page')).toHaveAttribute('data-slot', 'page')
    })

    it('shows the grouping as a segment group and the display menu above the list, beside the views', async () => {
      const user = userEvent.setup()
      const {collection} = setup({options: {views}})
      const bar = slot('view-bar')!
      expect([...bar.children].map(child => (child as HTMLElement).dataset.slot)).toEqual(['view-tabs', 'view-settings'])
      await user.click(within(bar).getByRole('radio', {name: 'By Status'}))
      expect(collection().state.grouping).toBe('status')
      expect(within(slot('toolbar')!).queryByRole('button', {name: 'Display'})).toBeNull()
      await user.click(within(bar).getByRole('button', {name: 'Display'}))
      const menu = await screen.findByRole('dialog', {name: 'Display'})
      expect(within(menu).queryByText('Grouping')).toBeNull()
      expect(within(menu).getByText('Sorting')).toBeInTheDocument()
    })

    it('lets the grouping give way to its icons when the views would move into "More", and keeps it so in that room', () => {
      // Every element 300 px wide, every tab 100: the views need more than the bar, so a tab would move into "More".
      vi.stubGlobal(
        'ResizeObserver',
        class {
          observe() {}
          unobserve() {}
          disconnect() {}
        },
      )
      vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(300)
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const width = this.hasAttribute('data-overflow-item') ? 100 : this.hasAttribute('data-overflow-more') ? 60 : 0
        return {width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0, toJSON: () => ({})}
      })
      try {
        setup({options: {views: [...views, {id: 'mine', label: 'Mine', state: {}}, {id: 'late', label: 'Late', state: {}}]}})
        expect(slot('grouping-caption')).toBeNull()
        expect(within(slot('grouping')!).getByRole('radio', {name: 'By Status'})).toHaveTextContent('')
      } finally {
        vi.unstubAllGlobals()
      }
    })

    it('keeps the grouping in the display menu while the collection has no groupable field to offer as segments', async () => {
      const user = userEvent.setup()
      const none = ticketFields.map(field => ({...field, groupable: false}))
      setup({options: {fields: none, views}})
      expect(slot('grouping')).toBeNull()
      await user.click(within(slot('view-bar')!).getByRole('button', {name: 'Display'}))
      const menu = await screen.findByRole('dialog', {name: 'Display'})
      expect(within(menu).getByText('Grouping')).toBeInTheDocument()
    })

    it('hands toolbar actions and the search placeholder to the toolbar', async () => {
      const user = userEvent.setup()
      const run = vi.fn()
      const {collection} = setup({toolbarActions: [{id: 'export', label: 'Export', run}], searchPlaceholder: 'Search tickets'})
      await user.click(within(slot('toolbar')!).getByRole('button', {name: 'Export'}))
      expect(run).toHaveBeenCalledTimes(1)
      await user.click(within(slot('toolbar')!).getByRole('button', {name: 'Search'}))
      await user.type(screen.getByPlaceholderText('Search tickets'), 'phone')
      await vi.waitFor(() => expect(collection().state.search).toBe('phone'))
      expect(slot('content')!.querySelectorAll('tbody tr[data-key]')).toHaveLength(1)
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

    it('shows the sums under their columns in the table; the footer then shows only the count', () => {
      setup()
      const summary = document.querySelector<HTMLElement>('tfoot')!
      expect(within(summary).getByText('€1,000.00')).toBeInTheDocument()
      const footer = slot('list-footer')!
      expect(within(footer).getByText('4 rows')).toBeInTheDocument()
      expect(within(footer).queryByText('€1,000.00')).toBeNull()
      expect(within(footer).queryByRole('list', {name: 'Totals'})).toBeNull()
    })

    it('shows the sums in the footer for the row list and the tiles, and moves them with the view type', () => {
      const {collection} = setup()
      for (const viewType of ['list', 'tiles']) {
        act(() => collection().setViewType(viewType))
        expect(within(within(slot('list-footer')!).getByRole('list', {name: 'Totals'})).getByText('€1,000.00')).toBeInTheDocument()
        expect(screen.getAllByText('€1,000.00')).toHaveLength(1)
      }
      act(() => collection().setViewType('table'))
      expect(within(slot('list-footer')!).queryByRole('list', {name: 'Totals'})).toBeNull()
      expect(screen.getAllByText('€1,000.00')).toHaveLength(1)
    })

    it('shows the number of matches in the toolbar instead of the footer with countIn toolbar (gap 54)', () => {
      const {collection} = setup({countIn: 'toolbar'})
      expect(within(slot('toolbar')!).getByRole('status')).toHaveTextContent('4 results')
      // The table shows the sums; with the count in the toolbar the footer has nothing left to show.
      expect(slot('list-footer')).toBeNull()
      act(() => collection().setViewType('list'))
      expect(within(slot('list-footer')!).queryByText('4 rows')).toBeNull()
      expect(within(slot('list-footer')!).getByRole('list', {name: 'Totals'})).toBeInTheDocument()
      act(() => collection().setSearch('phone'))
      expect(within(slot('toolbar')!).getByRole('status')).toHaveTextContent('1 of 4')
    })

    it('keeps the number in the footer by default and shows none in the toolbar', () => {
      setup()
      expect(slot('toolbar')!.querySelector('[data-slot="match-count"]')).toBeNull()
      expect(within(slot('list-footer')!).getByText('4 rows')).toBeInTheDocument()
    })

    it('hands the sums back to the footer when the table is told to show no summary row', () => {
      setup({content: {table: <CollectionTable<Ticket> aria-label="Tickets as table" showFooter={false} />}})
      expect(document.querySelector('tfoot')).toBeNull()
      expect(within(slot('list-footer')!).getByText('€1,000.00')).toBeInTheDocument()
    })

    it('gives the server totals of the page to the summary row of the table', () => {
      setup({options: {mode: 'server', total: 40}, totals: {cost: 12000}})
      expect(within(document.querySelector<HTMLElement>('tfoot')!).getByText('€12,000.00')).toBeInTheDocument()
      expect(within(document.querySelector<HTMLElement>('tfoot')!).getByText('40 rows')).toBeInTheDocument()
      expect(within(slot('list-footer')!).queryByText('€12,000.00')).toBeNull()
    })

    it('formats the sums by the display option of the view, in the table and in the footer', () => {
      const {collection} = setup()
      expect(within(document.querySelector<HTMLElement>('tfoot')!).getByText('4 hr 45 min')).toBeInTheDocument()
      act(() => collection().setDisplay('duration', 'decimal'))
      expect(within(document.querySelector<HTMLElement>('tfoot')!).getByText('4.75')).toBeInTheDocument()
      act(() => collection().setViewType('list'))
      expect(within(slot('list-footer')!).getByText('4.75')).toBeInTheDocument()
    })

    it('pages a server answer through the footer with a page size', async () => {
      const user = userEvent.setup()
      const {collection} = setup({pageSize: 2, options: {mode: 'server', total: 4}, totals: {cost: 1000}})
      await user.click(screen.getByRole('button', {name: 'Next page'}))
      expect(collection().snapshot.page).toBe(2)
    })

    it('pages in the client by the page size of the collection: footer and content show the same page', async () => {
      const user = userEvent.setup()
      setup({options: {pageSize: 3}})
      const titles = () => Array.from(slot('content')!.querySelectorAll('tbody tr[data-key]')).map(row => row.querySelector('td')?.textContent)
      expect(titles()).toEqual(['Renew licence', 'Unlock account', 'Check backup'])
      expect(within(slot('list-footer')!).getByText('Page 1 of 2')).toBeInTheDocument()
      // The summary row speaks for every page.
      const summary = document.querySelector<HTMLElement>('tfoot')!
      expect(within(summary).getByText('4 rows')).toBeInTheDocument()
      expect(within(summary).getByText('€1,000.00')).toBeInTheDocument()

      await user.click(screen.getByRole('button', {name: 'Next page'}))
      expect(titles()).toEqual(['Move phone'])
      expect(within(slot('list-footer')!).getByText('Page 2 of 2')).toBeInTheDocument()
      expect(within(document.querySelector<HTMLElement>('tfoot')!).getByText('€1,000.00')).toBeInTheDocument()
    })

    it('pages the row list the same way and keeps the sums of every page in the footer', async () => {
      const user = userEvent.setup()
      const {collection} = setup({options: {pageSize: 3}})
      act(() => collection().setViewType('list'))
      expect(within(slot('content')!).getAllByRole('listitem')).toHaveLength(3)
      expect(within(slot('list-footer')!).getByText('€1,000.00')).toBeInTheDocument()
      await user.click(screen.getByRole('button', {name: 'Next page'}))
      expect(within(slot('content')!).getAllByRole('listitem')).toHaveLength(1)
      expect(within(slot('list-footer')!).getByText('€1,000.00')).toBeInTheDocument()
    })

    it('does not page a client collection by the prop of the page alone', () => {
      setup({pageSize: 2})
      expect(screen.queryByRole('navigation', {name: 'Pages'})).toBeNull()
      expect(slot('content')!.querySelectorAll('tbody tr[data-key]')).toHaveLength(4)
    })
  })

  describe('layout', () => {
    const tableFrame = () => slot('data-table')!
    const scrollArea = () => screen.getByRole('group', {name: 'Tickets as table'})

    it('fills its container by default: the page takes the height and the content the rest', () => {
      withLayout()
      setup({'data-testid': 'page'} as TicketsPageProps)
      expect(screen.getByTestId('page')).toHaveAttribute('data-layout', 'fill')
      expect(screen.getByTestId('page')).toHaveClass('md:h-full', 'md:flex', 'md:flex-col')
      expect(slot('list-page')).toHaveClass('md:min-h-0', 'md:flex-1')
      expect(slot('content')).toHaveClass('md:min-h-0', 'md:flex-1', 'md:overflow-y-auto')
      // Room for a scroll bar beside the column, so content on the page ground stays flush with the toolbar.
      expect(slot('content')).toHaveClass('md:-mr-4', 'md:pr-4')
      expect(slot('toolbar-zone')).not.toHaveClass('md:flex-1')
      expect(slot('list-footer')).not.toHaveClass('md:flex-1')
    })

    describe('in a container too low for the least height of the content', () => {
      /** A container of `height` px; the zones around the content take 400 px of it. */
      function layOut(height: number) {
        vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
          return this.firstElementChild?.getAttribute('data-slot') === 'list-page-frame' ? height : 0
        })
        vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
          if (this.dataset.slot === 'page') return height
          if (this.dataset.slot === 'content') return height - 400
          return 0
        })
      }

      it('keeps 320 px for the content and lets the page grow below it', () => {
        withLayout()
        layOut(700)
        setup()
        expect(slot('page')).toHaveAttribute('data-too-low', 'true')
        expect(slot('page')).not.toHaveClass('md:h-full')
        expect(slot('list-page-frame')).not.toHaveClass('md:h-full', 'md:overflow-hidden')
        expect(slot('content')).toHaveClass('md:h-[320px]', 'md:flex-none')
      })

      it('fills while the container leaves the content its least height', () => {
        withLayout()
        layOut(720)
        setup()
        expect(slot('page')).not.toHaveAttribute('data-too-low')
        expect(slot('page')).toHaveClass('md:h-full')
        expect(slot('list-page-frame')).toHaveClass('md:h-full', 'md:overflow-hidden')
        expect(slot('content')).not.toHaveClass('md:h-[320px]')
      })
    })

    it('lets the table scroll inside the height it is given, without a fixed height', () => {
      withLayout()
      setup()
      expect(slot('collection-table')).toHaveClass('md:h-full', 'md:min-h-0')
      expect(tableFrame()).toHaveClass('md:max-h-full', 'md:min-h-0', 'md:flex-col')
      expect(scrollArea().style.maxHeight).toBe('100%')
    })

    it('lets the row list scroll inside the height it is given', () => {
      withLayout()
      const {collection} = setup()
      act(() => collection().setViewType('list'))
      expect(slot('collection-list')).toHaveClass('h-full', 'min-h-0')
      expect(slot('row-list')).toHaveClass('max-h-full', 'min-h-0', 'flex-col')
      expect(slot('row-list')!.firstElementChild).toHaveClass('overflow-auto')
    })

    it('grows with its content with `layout="flow"`', () => {
      withLayout()
      const {collection} = setup({layout: 'flow', 'data-testid': 'page'} as TicketsPageProps)
      expect(screen.getByTestId('page')).toHaveAttribute('data-layout', 'flow')
      expect(screen.getByTestId('page')).not.toHaveClass('md:h-full')
      expect(slot('content')).not.toHaveClass('md:flex-1')
      expect(slot('body')).toHaveClass('md:items-start')
      expect(scrollArea().style.maxHeight).toBe('')
      expect(tableFrame()).not.toHaveClass('md:max-h-full')
      act(() => collection().setViewType('list'))
      expect(slot('row-list')).not.toHaveClass('max-h-full')
    })

    it('flows below `md` in either layout: the content does not scroll inside', () => {
      withLayout()
      isMobile.value = true
      const {collection} = setup()
      act(() => collection().setViewType('list'))
      expect(slot('row-list')).not.toHaveClass('max-h-full')
      expect(slot('row-list')!.firstElementChild).not.toHaveClass('overflow-auto')
      expect(within(slot('content')!).getAllByRole('listitem')).toHaveLength(4)
    })

    it('renders every row where nothing is laid out, so a test sees the rows of a filling page', () => {
      setup()
      expect(slot('content')!.querySelectorAll('tbody tr[data-key]')).toHaveLength(4)
      expect(scrollArea().style.maxHeight).toBe('')
    })

    it('limits a long aside to the height of the page', () => {
      setup({aside: <p>Breakdown</p>})
      expect(slot('list-aside')).toHaveClass('md:max-h-full', 'md:overflow-y-auto')
    })

    it('lets a content component set its own height', () => {
      withLayout()
      setup({content: {table: <CollectionTable<Ticket> aria-label="Tickets as table" maxHeight={320} />}})
      expect(scrollArea().style.maxHeight).toBe('320px')
      expect(tableFrame()).not.toHaveClass('md:max-h-full')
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

    it('give the focus to the active row when the bar goes with it: after "Clear selection" and after an action that empties the selection', async () => {
      const user = userEvent.setup()
      let collectionOf: () => Collection<Ticket> = () => {
        throw new Error('not rendered')
      }
      const emptying = (rows: Ticket[]) => [{id: 'archive', label: `Archive ${rows.length}`, run: () => collectionOf().setSelection([])}]
      const view = setup({bulkActions: emptying})
      collectionOf = view.collection
      const row = screen.getByText('Move phone').closest('tr')!
      await user.click(within(row).getByRole('checkbox'))
      expect(row).toHaveAttribute('tabindex', '0')
      await user.click(screen.getByRole('button', {name: 'Clear selection'}))
      expect(slot('bulk-action-bar')).toBeNull()
      expect(row).toHaveFocus()

      await user.click(within(row).getByRole('checkbox'))
      await user.click(screen.getByRole('button', {name: 'Archive 1'}))
      expect(slot('bulk-action-bar')).toBeNull()
      expect(row).toHaveFocus()
    })

    it('give the focus to the content when no row is active', async () => {
      const user = userEvent.setup()
      const {collection} = setup({bulkActions, options: {defaults: {viewType: 'tiles'}}})
      act(() => collection().setSelection(['A']))
      act(() => screen.getByRole('button', {name: 'Clear selection'}).focus())
      await user.keyboard('{Enter}')
      const focused = document.activeElement as HTMLElement
      expect(slot('content')!.contains(focused)).toBe(true)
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

describe('ListPage overlay', () => {
  it('floats an element of the app over the lower edge of the content and keeps the content when it appears', () => {
    withLayout()
    const {rerender} = render(<TicketsPage />)
    const contentBefore = slot('content')
    expect(slot('content-overlay')).toBeNull()

    rerender(<TicketsPage overlay={<button type="button">Drop here</button>} />)
    const overlay = slot('content-overlay')!
    expect(slot('content')).toBe(contentBefore)
    expect(within(overlay).getByRole('button', {name: 'Drop here'})).toBeInTheDocument()
    expect(overlay).toHaveClass('sticky', 'bottom-0', 'h-0', 'pointer-events-none')
    expect(overlay.parentElement).toBe(slot('content-frame'))
    expect(follows(slot('content')!, overlay)).toBe(true)
    expect(follows(overlay, slot('list-footer') ?? document.body)).toBe(slot('list-footer') !== null)
  })
})

describe('ListPage without detail', () => {
  it('stands without a detail area and marks no row', () => {
    setup()
    expect(document.querySelector('[data-slot="list-detail"]')).toBeNull()
    expect(document.querySelector('[data-slot="list-page"]')?.parentElement).toHaveAttribute('data-slot', 'page')
    expect(document.querySelector('[aria-current]')).toBeNull()
  })
})
