import {describe, expect, it, vi} from 'vitest'
import {act, fireEvent, render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {Collection} from '../hooks/use-collection'
import {TicketCollection, ticketFields, tickets, type Ticket, type TicketCollectionProps} from '../internal/record-list/test-harness'
import type {RowActions} from '../lib/actions'
import {RecordField} from '../molecules/RecordField'
import {CollectionTiles, type CollectionTilesBaseProps, type CollectionTilesFlowProps, type CollectionTilesGridProps, type TileParts} from './CollectionTiles'

/** Some props of the tiles, of the grid or of a flow. */
type TilesProps = Partial<CollectionTilesBaseProps<Ticket>> &
  (Partial<CollectionTilesGridProps<Ticket>> | (Partial<CollectionTilesFlowProps<Ticket>> & {layout: 'flow'}))

function setup(props: TilesProps = {}, harness: Omit<TicketCollectionProps, 'children' | 'onCollection'> = {}) {
  const latest: {collection: Collection<Ticket> | null} = {collection: null}
  const view = render(
    <TicketCollection {...harness} onCollection={collection => (latest.collection = collection)}>
      <CollectionTiles<Ticket>
        renderTile={(ticket, context) => ({
          title: (
            <span data-selected={context.selected} data-focused={context.focused}>
              {ticket.title}
            </span>
          ),
        })}
        {...props}
      />
    </TicketCollection>,
  )
  return {...view, collection: () => latest.collection!}
}

const tiles = () => screen.queryAllByRole('listitem')
const titles = () => tiles().map(item => item.querySelector('[data-slot="tile-title"]')?.textContent)
const tile = (title: string) => screen.getByText(title).closest<HTMLElement>('[role="listitem"]')!
const groupHeader = (label: string) => screen.getByText(label).closest<HTMLElement>('[data-slot="group-header"]')!

describe('CollectionTiles', () => {
  it('lets the tiles of a new set rise in one after the other, but not a tile that arrives later in the same set', async () => {
    const {rerender} = render(
      <TicketCollection>
        <CollectionTiles<Ticket> renderTile={ticket => ({title: ticket.title})} />
      </TicketCollection>,
    )
    expect(tiles()).toHaveLength(tickets.length)
    tiles().forEach((item, index) => {
      expect(item).toHaveClass('motion-enter-stagger', 'motion-lift')
      expect(item.style.getPropertyValue('--enter-index')).toBe(String(index))
    })
    // The window closes right after the set arrived; a row paged in afterwards appears without an effect.
    await act(() => new Promise(resolve => setTimeout(resolve, 300)))
    const more = [...tickets, {id: 'Z', title: 'Order toner', status: 'new', estimate: 10, cost: 50} satisfies Ticket]
    rerender(
      <TicketCollection options={{rows: more}}>
        <CollectionTiles<Ticket> renderTile={ticket => ({title: ticket.title})} />
      </TicketCollection>,
    )
    expect(tile('Order toner')).not.toHaveClass('motion-enter-stagger')
    expect(tile('Renew licence')).toHaveClass('motion-enter-stagger')
  })

  it('shows the rows of the collection as tiles of a grid', () => {
    setup({'aria-label': 'Tickets', minTileWidth: '20rem'})
    const list = screen.getByRole('list', {name: 'Tickets'})
    expect(list).toHaveAttribute('data-slot', 'grid')
    expect(list.style.gridTemplateColumns).toContain('20rem')
    expect(titles()).toEqual(tickets.map(ticket => ticket.title))
  })

  it('gives a tile the tone tileTone returns, as a bar on its leading edge (gap 53)', () => {
    setup({tileTone: ticket => (ticket.status === 'done' ? 'success' : undefined)})
    const done = tile('Renew licence')
    expect(done).toHaveAttribute('data-tone', 'success')
    expect(done.querySelector('[data-slot="tile-tone"]')).toHaveClass('bg-success')
    expect(tile('Unlock account')).not.toHaveAttribute('data-tone')
    expect(tile('Unlock account').querySelector('[data-slot="tile-tone"]')).toBeNull()
  })

  it('gives each group the tile width groupTileWidth returns for it, and minTileWidth where it returns none (gap 53)', () => {
    const groupTileWidth = vi.fn(({key}: {key: string}) => (key === 'done' ? '24rem' : undefined))
    const {collection} = setup({minTileWidth: '18rem', groupTileWidth})
    expect(screen.getByRole('list').style.gridTemplateColumns).toContain('18rem')
    act(() => collection().setGrouping('status'))
    expect(within(screen.getByRole('group', {name: 'Done'})).getByRole('list').style.gridTemplateColumns).toContain('24rem')
    expect(within(screen.getByRole('group', {name: 'New'})).getByRole('list').style.gridTemplateColumns).toContain('18rem')
    expect(groupTileWidth).toHaveBeenCalledWith(expect.objectContaining({field: collection().fields[1], key: 'done', label: 'Done'}))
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

  it('makes the label of a group a heading and separates the header from its tiles with a rule', () => {
    const {collection} = setup()
    act(() => collection().setGrouping('status'))
    const headings = screen.getAllByRole('heading', {level: 3})
    expect(headings.map(heading => heading.textContent)).toEqual(['New', 'In progress', 'Done'])
    expect(groupHeader('Done')).toHaveClass('border-b')
    expect(screen.getByRole('group', {name: 'Done'})).toBeInTheDocument()
  })

  it('shows a description and a passive summary in the group header, with the field of the grouping', () => {
    const {collection} = setup({
      groupDescription: ({field, key, rows}) => (key === 'done' ? `${rows.length} tickets with ${field.label} done` : undefined),
      groupSummary: ({key}) => (key === 'done' ? <span>all billed</span> : null),
    })
    act(() => collection().setGrouping('status'))
    const header = groupHeader('Done')
    expect(within(header).getByText('2 tickets with Status done')).toHaveAttribute('data-slot', 'group-description')
    expect(screen.getByRole('group', {name: 'Done'})).toHaveAccessibleDescription('2 tickets with Status done')
    const summary = header.querySelector<HTMLElement>('[data-slot="group-summary"]')!
    expect(summary).toHaveTextContent('all billed')
    expect(Boolean(summary.compareDocumentPosition(header.querySelector('[data-slot="aggregates"]')!) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
    expect(groupHeader('New').querySelector('[data-slot="group-summary"]')).toBeNull()
  })

  it('tells `renderTile` the group a tile stands in, so the tiles of one group may look different', () => {
    const {collection} = setup({
      renderTile: (ticket, context) => ({
        title: (
          <span data-group={context.group?.key ?? 'none'} data-count={context.group?.count}>
            {ticket.title}
          </span>
        ),
      }),
    })
    expect(screen.getByText('Renew licence')).toHaveAttribute('data-group', 'none')
    act(() => collection().setGrouping('status'))
    expect(screen.getByText('Renew licence')).toHaveAttribute('data-group', 'done')
    expect(screen.getByText('Renew licence')).toHaveAttribute('data-count', '2')
    expect(screen.getByText('Unlock account')).toHaveAttribute('data-group', 'new')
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

    it('shows "No matches" when the filters match nothing', () => {
      const {collection} = setup()
      act(() => collection().setFilters([{field: 'cost', operator: 'gt', values: ['9000']}]))
      expect(screen.getByText('No matches')).toBeInTheDocument()
      expect(screen.queryByRole('list')).toBeNull()
    })
  })

  it('shows the loading line at the top of the tiles while the collection reloads with rows', () => {
    const {container, rerender} = setup({}, {options: {loading: true}})
    const line = container.querySelector<HTMLElement>('[data-slot="loading-line"]')!
    expect(line).toHaveAttribute('aria-hidden', 'true')
    expect(line).toHaveClass('top-0')
    expect(line.parentElement).toBe(container.querySelector('[data-slot="tiles"]'))
    rerender(
      <TicketCollection>
        <CollectionTiles<Ticket> renderTile={ticket => ({title: ticket.title})} />
      </TicketCollection>,
    )
    expect(container.querySelector('[data-slot="loading-line"]')).toBeNull()
  })

  it('saves a bound field of a tile as a field of its row (gap 63)', async () => {
    const user = userEvent.setup()
    const save = vi.fn(() => ({ok: true as const}))
    const fields = ticketFields.map(field => (field.id === 'title' ? {...field, editable: true} : field))
    setup({renderTile: ticket => ({title: ticket.id, body: <RecordField name="title" />}), rowForm: {save}}, {options: {fields}})
    const card = tile('Move phone')
    await user.click(within(card).getByRole('button', {name: /^Edit Title/}))
    await user.type(within(card).getByRole('textbox', {name: 'Title'}), ' line{Enter}')
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1))
    expect((save.mock.calls[0] as unknown as [Ticket, {value: unknown}])[0].id).toBe('D')
    expect((save.mock.calls[0] as unknown as [Ticket, {value: unknown}])[1].value).toBe('Move phone line')
  })

  describe('anatomy of a tile (E-08)', () => {
    const parts = (ticket: Ticket): TileParts => ({
      leading: <svg data-testid={`icon-${ticket.id}`} />,
      title: ticket.title,
      meta: [{kind: 'text', text: `Status ${ticket.status} since 19 September 2026`}],
      body: <p>{`Body of ${ticket.id}`}</p>,
      footer: <span>{`${ticket.estimate} min`}</span>,
    })
    const rowActions = (ticket: Ticket): RowActions => ({primary: {id: 'open', label: `Open ${ticket.id}`}, menu: [{id: 'close', label: 'Close'}]})
    const slots = (element: Element) => Array.from(element.children).map(child => (child as HTMLElement).dataset.slot)

    it('lays the parts out as head, body and footer, with leading, title, meta and the row actions in the head', () => {
      setup({renderTile: parts, selectable: true}, {page: {rowActions}})
      const card = tile('Check backup')
      expect(slots(card)).toEqual(['tile-head', 'tile-body', 'tile-footer'])
      const head = card.querySelector('[data-slot="tile-head"]')!
      expect(slots(head).slice(1)).toEqual(['tile-leading', 'tile-title', 'tile-meta', 'actions'])
      const first = head.firstElementChild as HTMLElement
      expect(first.matches('[role="checkbox"]') || first.querySelector('[role="checkbox"]') !== null).toBe(true)
      expect(within(head as HTMLElement).getByRole('button', {name: 'Open C'})).toBeInTheDocument()
      expect(within(head as HTMLElement).getByRole('button', {name: 'More actions'})).toBeInTheDocument()
      expect(card.querySelector('[data-slot="tile-footer"]')).toHaveTextContent('90 min')
      expect(card.querySelector('[data-slot="tile-body"]')).toHaveClass('flex-1')
    })

    it('puts the media above the head, edge to edge', () => {
      setup({renderTile: ticket => ({...parts(ticket), media: <img alt={`Preview of ${ticket.id}`} />})})
      const card = tile('Check backup')
      expect(slots(card)).toEqual(['tile-media', 'tile-head', 'tile-body', 'tile-footer'])
      const media = card.querySelector('[data-slot="tile-media"]')!
      expect(media).toHaveClass('-mx-4', '-mt-4')
      expect(within(media as HTMLElement).getByRole('img', {name: 'Preview of C'})).toBeInTheDocument()
    })

    it('puts leading, meta and actions in the first line of the head and the title of up to two lines under them, as wide as the tile', () => {
      setup({renderTile: parts}, {page: {rowActions}})
      const head = tile('Check backup').querySelector<HTMLElement>('[data-slot="tile-head"]')!
      const at = (slot: string) => head.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!.style
      expect(head.style.gridTemplateColumns).toBe('2.5rem minmax(0px, 1fr) auto')
      expect([at('tile-leading').gridRow, at('tile-meta').gridRow, at('actions').gridRow]).toEqual(['1', '1', '1'])
      expect(at('tile-title').gridRow).toBe('2')
      expect(at('tile-title').gridColumn).toBe('1 / -1')
      expect(head.querySelector('[data-slot="tile-title"]')).toHaveClass('line-clamp-2')
    })

    it('carries the title in the first line of the head without leading and meta', () => {
      setup({renderTile: ticket => ({title: ticket.title})}, {page: {rowActions}})
      const head = tile('Check backup').querySelector<HTMLElement>('[data-slot="tile-head"]')!
      expect(head.style.gridTemplateColumns).toBe('minmax(0px, 1fr) auto')
      expect(head.querySelector<HTMLElement>('[data-slot="tile-title"]')!.style.gridRow).toBe('1')
    })

    it('makes the title a heading one level below the group heading', () => {
      const {collection} = setup({renderTile: parts})
      expect(screen.getByRole('heading', {level: 3, name: 'Check backup'})).toHaveAttribute('data-slot', 'tile-title')
      act(() => collection().setGrouping('status'))
      expect(screen.getByRole('heading', {level: 3, name: 'Done'})).toBeInTheDocument()
      expect(screen.getByRole('heading', {level: 4, name: 'Check backup'})).toBeInTheDocument()
    })

    it('takes its heading levels from the outline around it: under the h1 of a list page, groups are h2 and tiles h3', () => {
      const {collection} = setup({renderTile: parts}, {page: {headingLevel: 1}})
      expect(screen.getByRole('heading', {level: 2, name: 'Check backup'})).toHaveAttribute('data-slot', 'tile-title')
      act(() => collection().setGrouping('status'))
      expect(screen.getByRole('heading', {level: 2, name: 'Done'})).toHaveAttribute('data-slot', 'group-label')
      expect(screen.getByRole('heading', {level: 3, name: 'Check backup'})).toBeInTheDocument()
    })

    it('names the link of a tile by its title', () => {
      setup({renderTile: parts, rowHref: ticket => `/tickets/${ticket.id}`})
      expect(within(tile('Check backup')).getByRole('link', {hidden: true})).toHaveAccessibleName('Check backup')
    })

    it('leaves out the parts the app does not fill', () => {
      setup({renderTile: ticket => ({title: ticket.title})})
      const card = tile('Check backup')
      expect(slots(card)).toEqual(['tile-head'])
      expect(slots(card.querySelector('[data-slot="tile-head"]')!)).toEqual(['tile-title'])
    })

    it('stands at least 18rem wide by default', () => {
      setup()
      expect(screen.getByRole('list').style.gridTemplateColumns).toContain('18rem')
    })

    it('shows leading, title and meta of an entry of a flow in one line', () => {
      setup({layout: 'flow', renderTile: ticket => ({leading: <svg data-testid={`icon-${ticket.id}`} />, title: ticket.title, meta: [{kind: 'count', count: ticket.estimate, label: 'Minutes'}]})}, {page: {rowActions}})
      const entry = tile('Check backup')
      const content = entry.querySelector('[data-slot="content"]')!
      expect(slots(content)).toEqual(['tile-leading', 'tile-title', 'tile-meta'])
      expect(content).toHaveClass('whitespace-nowrap')
      expect(content.querySelector('[data-slot="tile-meta"]')).toHaveTextContent('90')
      expect(entry.querySelector('[data-slot="tile-head"]')).toBeNull()
    })

    it('puts the direct action into the menu in a narrow tile', () => {
      setup({renderTile: parts}, {page: {rowActions}})
      const card = tile('Check backup')
      expect(card).toHaveClass('@container/entry')
      expect(within(card).getByRole('button', {name: 'Open C'}).parentElement).toHaveClass('hidden', '@2xs/entry:inline-flex')
    })
  })
})
