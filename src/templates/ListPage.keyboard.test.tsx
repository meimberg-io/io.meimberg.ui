import {useEffect} from 'react'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useCollection, type Collection, type UseCollectionOptions} from '../hooks/use-collection'
import {getTicketId, ticketFields, tickets, type Ticket} from '../internal/record-list/test-harness'
import {commandsFor, shortcutsFor} from '../internal/keyboard/registry'
import {CollectionTable} from '../organisms/CollectionTable'
import {CollectionTiles} from '../organisms/CollectionTiles'
import {ListPage, type ListPageProps} from './ListPage'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

afterEach(() => {
  isMobile.value = false
  vi.restoreAllMocks()
})

const content = {
  table: <CollectionTable<Ticket> aria-label="Tickets as table" />,
  tiles: <CollectionTiles<Ticket> aria-label="Tickets as tiles" renderTile={ticket => ({title: ticket.title})} />,
}

interface TicketsPageProps extends Partial<ListPageProps<Ticket>> {
  options?: Partial<UseCollectionOptions<Ticket>>
  onCollection?: (collection: Collection<Ticket>) => void
}

function TicketsPage({options, onCollection, ...props}: TicketsPageProps) {
  const collection = useCollection<Ticket>({id: 'tickets', fields: ticketFields, rows: tickets, getRowId: getTicketId, viewTypes: ['table', 'tiles'], ...options})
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

const focusedKey = () => (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[data-key]')?.dataset.key

describe('ListPage keyboard', () => {
  it('moves through the rows with J and K, the first J focusing the active row', async () => {
    const user = userEvent.setup()
    setup()
    await user.keyboard('j')
    expect(focusedKey()).toBe('row:A')
    await user.keyboard('j')
    expect(focusedKey()).toBe('row:B')
    await user.keyboard('jk')
    expect(focusedKey()).toBe('row:B')
  })

  it('moves to the next tile with J in the tiles', async () => {
    const user = userEvent.setup()
    setup({options: {defaults: {viewType: 'tiles'}}})
    await user.keyboard('jj')
    expect(focusedKey()).toBe('row:B')
  })

  it('selects the focused row with X when the page has bulk actions', async () => {
    const user = userEvent.setup()
    const {collection} = setup({bulkActions: rows => [{id: 'close', label: `Close ${rows.length}`}]})
    await user.keyboard('jjx')
    expect(collection().selection).toEqual(['B'])
    await user.keyboard('x')
    expect(collection().selection).toEqual([])
  })

  it('opens the search with / and focuses it, and leaves J to the text there', async () => {
    const user = userEvent.setup()
    setup()
    const magnifier = screen.getByRole('button', {name: 'Search'})
    expect(screen.queryByRole('search')).toBeNull()
    await user.keyboard('/')
    const search = within(screen.getByRole('search')).getByRole('textbox')
    expect(search).toHaveFocus()
    expect(magnifier).toHaveAttribute('aria-expanded', 'true')
    await user.keyboard('j')
    expect(search).toHaveValue('j')
    expect(focusedKey()).toBeUndefined()
  })

  it('focuses the open search again with /, and closes an empty one with Escape back to the magnifier', async () => {
    const user = userEvent.setup()
    setup()
    await user.keyboard('/')
    await user.keyboard('{Escape}')
    const magnifier = screen.getByRole('button', {name: 'Search'})
    expect(screen.queryByRole('search')).toBeNull()
    expect(magnifier).toHaveFocus()
    await user.keyboard('/')
    expect(within(screen.getByRole('search')).getByRole('textbox')).toHaveFocus()
  })

  it('opens the filter menu with F', async () => {
    const user = userEvent.setup()
    setup()
    await user.keyboard('f')
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('runs the create action of the header with C and names the key on its button', async () => {
    const user = userEvent.setup()
    const create = vi.fn()
    setup({actions: [{id: 'new', label: 'New ticket', create: true, run: create}]})
    expect(screen.getByRole('button', {name: 'New ticket'})).toHaveAttribute('aria-keyshortcuts', 'C')
    await user.keyboard('c')
    expect(create).toHaveBeenCalledTimes(1)
  })

  it('runs the shortcuts of toolbar, bulk and row actions, a row action for the focused row', async () => {
    const user = userEvent.setup()
    const exported = vi.fn()
    const closed = vi.fn()
    const assigned = vi.fn()
    const {collection} = setup({
      toolbarActions: [{id: 'export', label: 'Export', shortcut: 'shift+e', run: exported}],
      bulkActions: rows => [{id: 'close', label: 'Close', shortcut: 'shift+c', run: () => closed(rows.map(getTicketId))}],
      rowActions: ticket => ({menu: [{id: 'assign', label: 'Assign', shortcut: 'a', run: () => assigned(ticket.id)}]}),
    })
    await user.keyboard('{Shift>}E{/Shift}')
    expect(exported).toHaveBeenCalledTimes(1)
    await user.keyboard('a')
    expect(assigned).not.toHaveBeenCalled()
    await user.keyboard('jja')
    expect(assigned).toHaveBeenCalledWith('B')
    act(() => collection().setSelection(['A', 'C']))
    await user.keyboard('{Shift>}C{/Shift}')
    expect(closed).toHaveBeenCalledWith(['A', 'C'])
  })

  it('offers the actions of the entry, the selection, the list and the page to the palette', async () => {
    const user = userEvent.setup()
    const {collection} = setup({
      actions: [{id: 'new', label: 'New ticket', create: true}],
      toolbarActions: [{id: 'export', label: 'Export'}],
      bulkActions: () => [{id: 'close', label: 'Close'}],
      rowActions: ticket => ({primary: {id: 'open', label: `Open ${ticket.id}`}}),
    })
    act(() => collection().setSelection(['C']))
    await user.keyboard('j')
    const sources = commandsFor(document.activeElement)
    expect(sources.map(source => [source.label, source.actions.map(action => action.label)])).toEqual([
      ['Entry', ['Open A']],
      ['Selection (1)', ['Close']],
      ['List', ['Export']],
      ['Page', ['New ticket']],
    ])
  })

  it('lists its fixed keys for the shortcut overview', () => {
    setup({bulkActions: () => [], rowHref: ticket => `/tickets/${ticket.id}`})
    const listed = shortcutsFor(null).map(entry => entry.shortcut)
    expect(listed).toEqual(expect.arrayContaining(['/', 'f', 'j', 'k', 'x', 'enter']))
  })

  it('has no search key without a search', () => {
    setup({search: false})
    expect(shortcutsFor(null).map(entry => entry.shortcut)).not.toContain('/')
  })

  it('keeps its keys while a dialog is in front', async () => {
    const user = userEvent.setup()
    setup()
    await user.keyboard('f')
    const dialog = await screen.findByRole('dialog')
    await user.keyboard('j')
    expect(focusedKey()).toBeUndefined()
    expect(dialog).toBeInTheDocument()
    await waitFor(() => expect(within(dialog).queryAllByRole('button').length).toBeGreaterThan(0))
  })
})
