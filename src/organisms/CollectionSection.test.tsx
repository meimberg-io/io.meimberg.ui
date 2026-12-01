import {useEffect} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {act, render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {CollectionProvider} from '../hooks/collection-context'
import {ListPageProvider} from '../hooks/list-page-context'
import {useCollection, type Collection, type UseCollectionOptions} from '../hooks/use-collection'
import {getTicketId, ticketFields, tickets, type Ticket} from '../internal/record-list/test-harness'
import {CollectionList} from './CollectionList'
import {CollectionSection, type CollectionSectionProps} from './CollectionSection'
import {CollectionTable} from './CollectionTable'
import {EditIcon} from '../particles/icons'

vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => false}))

interface SectionProps extends Partial<CollectionSectionProps<Ticket>> {
  options?: Partial<UseCollectionOptions<Ticket>>
  onCollection?: (collection: Collection<Ticket>) => void
}

function Section({options, onCollection, children, ...props}: SectionProps) {
  const collection = useCollection<Ticket>({id: 'tickets', fields: ticketFields, rows: tickets, getRowId: getTicketId, ...options})
  useEffect(() => {
    onCollection?.(collection)
  })
  return (
    <CollectionSection<Ticket> title="Linked tickets" collection={collection} {...props}>
      {children ?? <CollectionTable<Ticket> aria-label="Tickets" />}
    </CollectionSection>
  )
}

function setup(props: SectionProps = {}) {
  const latest: {collection: Collection<Ticket> | null} = {collection: null}
  const view = render(<Section {...props} onCollection={collection => (latest.collection = collection)} />)
  return {...view, collection: () => latest.collection!}
}

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)

describe('CollectionSection', () => {
  it('is a section named by its heading, with the content bound to its collection', () => {
    setup({description: 'Tickets that refer to this order'})
    const section = screen.getByRole('region', {name: 'Linked tickets'})
    expect(within(section).getByRole('heading', {level: 2, name: 'Linked tickets'})).toBeInTheDocument()
    expect(within(section).getByText('Tickets that refer to this order')).toBeInTheDocument()
    expect(section.querySelectorAll('tbody tr[data-key]')).toHaveLength(4)
  })

  it('sets the heading level', () => {
    setup({headingLevel: 3})
    expect(screen.getByRole('heading', {level: 3, name: 'Linked tickets'})).toBeInTheDocument()
  })

  it('has no view tabs and no intro, and no toolbar unless asked to', () => {
    const {collection} = setup({
      options: {
        views: [
          {id: 'all', label: 'All', state: {}},
          {id: 'done', label: 'Done', state: {}},
        ],
      },
    })
    act(() => collection().setFilters([{field: 'status', operator: 'in', values: ['done']}]))
    for (const name of ['view-tabs', 'intro', 'toolbar', 'filter-row', 'toolbar-zone']) expect(slot(name)).toBeNull()
    expect(screen.queryByRole('tab')).toBeNull()
    expect(document.querySelectorAll('tbody tr[data-key]')).toHaveLength(2)
  })

  it('shows the toolbar with `toolbar`, between heading and content, and the set conditions in its secondary area', async () => {
    const user = userEvent.setup()
    const {collection} = setup({toolbar: true})
    const toolbar = slot('toolbar')!
    expect(toolbar).toBeInTheDocument()
    expect(screen.getByRole('heading', {name: 'Linked tickets'}).compareDocumentPosition(toolbar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(toolbar.compareDocumentPosition(screen.getByRole('table')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(slot('filter-row')).toBeNull()

    await user.click(within(toolbar).getByRole('button', {name: 'Search'}))
    await user.type(within(toolbar).getByRole('textbox'), 'backup')
    await vi.waitFor(() => expect(collection().state.search).toBe('backup'))
    expect(document.querySelectorAll('tbody tr[data-key]')).toHaveLength(1)

    act(() => collection().setFilters([{field: 'status', operator: 'in', values: ['done']}]))
    expect(toolbar).toContainElement(slot('filter-row'))
    expect(document.querySelectorAll('[data-slot="filter-row"]')).toHaveLength(1)
  })

  it('names the search of its toolbar by its heading, unless the toolbar props name it', async () => {
    const first = setup({toolbar: true})
    await userEvent.setup().click(screen.getByRole('button', {name: 'Search'}))
    expect(screen.getByRole('search', {name: 'Linked tickets'})).toBeInTheDocument()
    first.unmount()
    setup({toolbar: {'aria-label': 'Ticket search'}})
    await userEvent.setup().click(screen.getByRole('button', {name: 'Search'}))
    expect(screen.getByRole('search', {name: 'Ticket search'})).toBeInTheDocument()
  })

  it('passes toolbar props through', () => {
    setup({toolbar: {search: false, actions: [{id: 'export', label: 'Export'}]}})
    expect(within(slot('toolbar')!).queryByRole('button', {name: 'Search'})).toBeNull()
    expect(within(slot('toolbar')!).getByRole('button', {name: 'Export'})).toBeInTheDocument()
  })

  describe('actions', () => {
    it('renders up to two actions as buttons and the rest in a menu', async () => {
      const user = userEvent.setup()
      const run = vi.fn()
      setup({
        actions: [
          {id: 'add', label: 'Add ticket', run},
          {id: 'link', label: 'Link existing'},
          {id: 'export', label: 'Export'},
          {id: 'hidden', label: 'Hidden', hidden: true},
        ],
      })
      const area = slot('actions')!
      await user.click(within(area).getByRole('button', {name: 'Add ticket'}))
      expect(run).toHaveBeenCalledTimes(1)
      expect(within(area).getByRole('button', {name: 'Link existing'})).toBeInTheDocument()
      expect(within(area).queryByRole('button', {name: 'Export'})).toBeNull()
      await user.click(within(area).getByRole('button', {name: 'More actions'}))
      expect(screen.getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Export'])
    })

    it('renders no action area without a visible action', () => {
      setup({actions: [{id: 'hidden', label: 'Hidden', hidden: true}]})
      expect(screen.getByRole('region', {name: 'Linked tickets'}).querySelector('header [data-slot="actions"]')).toBeNull()
    })
  })

  describe('footer', () => {
    const list = <CollectionList<Ticket> aria-label="Tickets" renderRow={ticket => ({title: ticket.title})} />

    it('shows count and sums under a row list when a visible field has an aggregate', () => {
      setup({children: list})
      const footer = slot('list-footer')!
      expect(within(footer).getByText('4 rows')).toBeInTheDocument()
      expect(within(footer).getByText('€1,000.00')).toBeInTheDocument()
    })

    it('leaves the sums to the summary row of a table and shows no footer of its own', () => {
      setup()
      expect(slot('list-footer')).toBeNull()
      expect(within(document.querySelector<HTMLElement>('tfoot')!).getByText('€1,000.00')).toBeInTheDocument()
    })

    it('shows no footer when no visible field has an aggregate', () => {
      const {collection} = setup({children: list})
      act(() => collection().setColumns(['title', 'status']))
      expect(slot('list-footer')).toBeNull()
    })

    it('follows `footer`: with a table it shows the count, the sums stay in the summary row', () => {
      const {unmount} = setup({footer: false, children: list})
      expect(slot('list-footer')).toBeNull()
      unmount()
      setup({footer: true})
      const footer = slot('list-footer')!
      expect(within(footer).getByText('4 rows')).toBeInTheDocument()
      expect(within(footer).queryByText('€1,000.00')).toBeNull()
      expect(within(document.querySelector<HTMLElement>('tfoot')!).getByText('€1,000.00')).toBeInTheDocument()
    })
  })

  describe('framed (gaps 57 and 65)', () => {
    const list = <CollectionList<Ticket> aria-label="Tickets" renderRow={ticket => ({title: ticket.title})} />

    it('puts header, rows and footer into one card, the rows running to its edges', () => {
      setup({framed: true, description: 'Tickets that refer to this order', children: list})
      const section = screen.getByRole('region', {name: 'Linked tickets'})
      expect(section).toHaveAttribute('data-framed')
      const card = section.firstElementChild as HTMLElement
      expect(card).toHaveClass('surface-card')
      const heading = within(card).getByRole('heading', {level: 2, name: 'Linked tickets'})
      // A card titles itself as every section card of a record: 15 px, semibold.
      expect(heading).toHaveClass('body', 'font-semibold')
      expect(within(card).getByText('Tickets that refer to this order')).toBeInTheDocument()
      const body = card.querySelector<HTMLElement>('[data-slot="section-body"]')!
      expect(body).toHaveClass('border-t')
      expect(body.className).toContain('[&_[data-slot=row-list]]:border-0')
      expect(within(body).getAllByRole('listitem')).toHaveLength(4)
      expect(card.querySelector('[data-slot="list-footer"]')).toHaveClass('border-t')
    })

    it('keeps the heading level and shows the toolbar inside the card', () => {
      setup({framed: true, headingLevel: 3, toolbar: true})
      const card = screen.getByRole('region', {name: 'Linked tickets'}).firstElementChild as HTMLElement
      expect(within(card).getByRole('heading', {level: 3, name: 'Linked tickets'})).toHaveClass('body', 'font-semibold')
      expect(card.querySelector('[data-slot="toolbar"]')).not.toBeNull()
    })

    it('renders an action with `iconOnly` as an icon button named and titled by its label and one with `link` as a link', async () => {
      const user = userEvent.setup()
      const add = vi.fn()
      setup({
        framed: true,
        actions: [
          {id: 'add', label: 'Add ticket', icon: EditIcon, iconOnly: true, run: add},
          {id: 'all', label: 'Show all', href: '/tickets', link: true},
          {id: 'export', label: 'Export'},
        ],
      })
      const area = slot('actions')!
      const add_ = within(area).getByRole('button', {name: 'Add ticket'})
      expect(add_).not.toHaveTextContent('Add ticket')
      expect(add_).toHaveAttribute('title', 'Add ticket')
      await user.click(add_)
      expect(add).toHaveBeenCalledTimes(1)
      const link = within(area).getByRole('link', {name: 'Show all'})
      expect(link).toHaveAttribute('href', '/tickets')
      expect(link.className).toContain('underline-offset-4')
      expect(within(area).getByRole('button', {name: 'More actions'})).toBeInTheDocument()
    })

    it('keeps a link action at the top right; only title and description break beside it', () => {
      setup({framed: true, description: 'Tickets that refer to this order', actions: [{id: 'all', label: 'Show all', href: '/tickets', link: true}], children: list})
      const header = screen.getByRole('region', {name: 'Linked tickets'}).querySelector('header')!
      expect(header).not.toHaveClass('flex-wrap')
      expect(header).toHaveClass('flex', 'items-start', 'justify-between')
      const heading = header.querySelector<HTMLElement>('[data-slot="heading"]')!
      expect(heading).toHaveClass('min-w-0', 'flex-1', 'break-words')
      expect(heading).toHaveTextContent('Tickets that refer to this order')
      expect(slot('actions')).toHaveClass('shrink-0')
      expect(heading.nextElementSibling).toBe(slot('actions'))
    })

    it('leaves the section unframed by default', () => {
      setup()
      const section = screen.getByRole('region', {name: 'Linked tickets'})
      expect(section).not.toHaveAttribute('data-framed')
      expect(section.querySelector('[data-slot="section-body"]')).toBeNull()
    })
  })

  it('shields its content from a list page further up', () => {
    const outer = {rowActions: () => ({primary: {id: 'outer', label: 'Outer action'}}), bulkActions: () => []}
    function Nested() {
      const collection = useCollection<Ticket>({id: 'outer', fields: ticketFields, rows: tickets.slice(0, 1), getRowId: getTicketId})
      return (
        <CollectionProvider collection={collection}>
          <ListPageProvider value={outer}>
            <Section>
              <CollectionList<Ticket> renderRow={ticket => ({title: ticket.title})} rowActions={ticket => ({primary: {id: 'own', label: `Own ${ticket.id}`}})} />
            </Section>
          </ListPageProvider>
        </CollectionProvider>
      )
    }
    render(<Nested />)
    expect(within(screen.getByRole('list', {name: 'List'})).getAllByRole('listitem')).toHaveLength(4)
    expect(screen.queryByRole('button', {name: 'Outer action'})).toBeNull()
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.getByRole('button', {name: 'Own B'})).toBeInTheDocument()
  })

  describe('bulk actions and content per view type (gap 102)', () => {
    it('offers selection with bulkActions and shows the bulk action bar under the rows while some are selected', async () => {
      const user = userEvent.setup()
      const archive = vi.fn()
      setup({bulkActions: rows => [{id: 'archive', label: 'Archive', run: () => archive(rows.map(row => row.id))}]})
      expect(screen.queryByRole('group', {name: 'Bulk actions'})).toBeNull()
      await user.click(within(screen.getByText('Unlock account').closest('tr')!).getByRole('checkbox'))
      const bar = await screen.findByRole('group', {name: 'Bulk actions'})
      expect(within(bar).getByText('1 selected')).toBeInTheDocument()
      await user.click(within(bar).getByRole('button', {name: 'Archive'}))
      expect(archive).toHaveBeenCalledWith(['B'])
    })

    it('stands the bulk action bar inside the card of a framed section', async () => {
      const user = userEvent.setup()
      setup({framed: true, bulkActions: () => [{id: 'archive', label: 'Archive'}]})
      await user.click(within(screen.getByText('Unlock account').closest('tr')!).getByRole('checkbox'))
      const card = slot('collection-section')!.firstElementChild!
      expect(within(card as HTMLElement).getByRole('group', {name: 'Bulk actions'})).toBeInTheDocument()
    })

    it('shows the content of the view type of its collection, else the first, and switches with the view type', () => {
      const {collection} = setup({
        options: {viewTypes: ['table', 'list']},
        content: {table: <CollectionTable<Ticket> aria-label="Tickets" />, list: <CollectionList<Ticket> aria-label="Ticket list" renderRow={ticket => ({title: ticket.title})} />},
      })
      expect(screen.getByRole('table', {name: 'Tickets'})).toBeInTheDocument()
      act(() => collection().setViewType('list'))
      expect(screen.queryByRole('table')).toBeNull()
      expect(screen.getByRole('list', {name: 'Ticket list'})).toBeInTheDocument()
    })

    it('offers the view types in the display menu of its toolbar with the labels it is given', async () => {
      const user = userEvent.setup()
      const {collection} = setup({
        toolbar: true,
        options: {viewTypes: ['table', 'list']},
        viewTypes: [
          {key: 'table', label: 'As table'},
          {key: 'list', label: 'As list'},
        ],
        content: {table: <CollectionTable<Ticket> aria-label="Tickets" />, list: <CollectionList<Ticket> aria-label="Ticket list" renderRow={ticket => ({title: ticket.title})} />},
      })
      await user.click(screen.getByRole('button', {name: /Display/}))
      await user.click(await screen.findByRole('radio', {name: 'As list'}))
      expect(collection().state.viewType).toBe('list')
    })
  })
})
