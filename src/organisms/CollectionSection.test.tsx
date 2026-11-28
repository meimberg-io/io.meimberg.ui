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
    expect(within(within(section).getByRole('table')).getAllByRole('row')).toHaveLength(5)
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
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3)
  })

  it('shows toolbar and filter row with `toolbar`, between heading and content', async () => {
    const user = userEvent.setup()
    const {collection} = setup({toolbar: true})
    const toolbar = slot('toolbar')!
    expect(toolbar).toBeInTheDocument()
    expect(screen.getByRole('heading', {name: 'Linked tickets'}).compareDocumentPosition(toolbar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(toolbar.compareDocumentPosition(screen.getByRole('table')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(slot('filter-row')).toBeNull()

    await user.type(within(toolbar).getByRole('textbox'), 'backup')
    await vi.waitFor(() => expect(collection().state.search).toBe('backup'))
    expect(slot('filter-row')).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2)
  })

  it('passes toolbar props through', () => {
    setup({toolbar: {search: false, actions: [{id: 'export', label: 'Export'}]}})
    expect(within(slot('toolbar')!).queryByRole('textbox')).toBeNull()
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
    it('shows count and sums when a visible field has an aggregate, and the table then shows no totals row', () => {
      setup()
      const footer = slot('list-footer')!
      expect(within(footer).getByText('4 rows')).toBeInTheDocument()
      expect(within(footer).getByText('€1,000.00')).toBeInTheDocument()
      expect(document.querySelector('tfoot')).toBeNull()
    })

    it('shows no footer when no visible field has an aggregate; the table keeps its own default', () => {
      const {collection} = setup()
      act(() => collection().setColumns(['title', 'status']))
      expect(slot('list-footer')).toBeNull()
      expect(document.querySelector('tfoot')).toBeNull()
    })

    it('follows `footer`', () => {
      const {unmount} = setup({footer: false})
      expect(slot('list-footer')).toBeNull()
      expect(document.querySelector('tfoot')).not.toBeNull()
      unmount()
      const second = setup({footer: true})
      act(() => second.collection().setColumns(['title', 'status']))
      expect(within(slot('list-footer')!).getByText('4 rows')).toBeInTheDocument()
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
              <CollectionList<Ticket> renderRow={ticket => ticket.title} rowActions={ticket => ({primary: {id: 'own', label: `Own ${ticket.id}`}})} />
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
})
