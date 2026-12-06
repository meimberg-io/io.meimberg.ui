import {describe, expect, it, vi} from 'vitest'
import {act, fireEvent, render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useState} from 'react'
import type {Collection, UseCollectionOptions} from '../hooks/use-collection'
import {TicketCollection, ticketFields, tickets, type Ticket} from '../internal/record-list/test-harness'
import {CollectionList, type CollectionListProps, type RowGroupChange} from './CollectionList'
import {ListPageProvider} from '../hooks/list-page-context'

const editableFields = ticketFields.map(field => (field.id === 'status' ? {...field, editable: true} : field))

interface SetupOptions {
  props?: Partial<CollectionListProps<Ticket>>
  options?: Partial<UseCollectionOptions<Ticket>>
}

function setup({props = {}, options = {}}: SetupOptions = {}) {
  const latest: {collection: Collection<Ticket> | null} = {collection: null}
  const view = render(
    <TicketCollection options={options} onCollection={collection => (latest.collection = collection)}>
      <CollectionList<Ticket> aria-label="Tickets" renderRow={ticket => ({title: ticket.title})} {...props} />
    </TicketCollection>,
  )
  return {...view, collection: () => latest.collection!}
}

/** A list whose rows change when a row moves: the app writes the new status. */
function MovableList({onChange, props = {}}: {onChange?: (change: RowGroupChange<Ticket>) => void; props?: Partial<CollectionListProps<Ticket>>}) {
  const [rows, setRows] = useState(tickets)
  return (
    <TicketCollection options={{rows, fields: editableFields, defaults: {grouping: 'status'}}}>
      <CollectionList<Ticket>
        aria-label="Tickets"
        renderRow={ticket => ({title: ticket.title})}
        onRowGroupChange={change => {
          onChange?.(change)
          setRows(current => current.map(row => (row.id === change.row.id ? {...row, status: change.value as Ticket['status']} : row)))
        }}
        {...props}
      />
    </TicketCollection>
  )
}

const entry = (title: string) => screen.getByText(title).closest<HTMLElement>('[role="listitem"]')!
const group = (label: string) => screen.getByRole('group', {name: label})
const groupLabels = () => Array.from(document.querySelectorAll('[data-slot="group-header"]')).map(header => header.querySelector('span[id]')?.textContent)

describe('CollectionList groups', () => {
  describe('cards', () => {
    it('stands every group of rows on a card of its own instead of one frame around all of them', () => {
      const {collection, container} = setup()
      act(() => collection().setGrouping('status'))
      const frame = container.querySelector<HTMLElement>('[data-list-layout="rows"]')!
      expect(frame).not.toHaveClass('surface-card')
      for (const label of ['New', 'In progress', 'Done']) expect(group(label)).toHaveClass('surface-card')
    })

    it('measures the room above a card and its top edge with the head of the group', () => {
      const {collection} = setup()
      act(() => collection().setGrouping('status'))
      const [first, second] = Array.from(document.querySelectorAll<HTMLElement>('[data-slot="group-header"]'))
      expect(first!.style.borderTopWidth).toBe('1px')
      expect(first!.style.marginTop).toBe('-1px')
      expect(second!.style.borderTopWidth).toBe('17px')
      expect(second!.style.marginTop).toBe('-17px')
      expect(group('In progress').style.marginTop).toBe('16px')
      // Every head is equally high above its card: the least height leaves the pulled edge out.
      expect(first!.style.minHeight).toMatch(/^calc\((1px \+ 3rem|3rem \+ 1px)\)$/)
      expect(second!.style.minHeight).toMatch(/^calc\((17px \+ 3rem|3rem \+ 17px)\)$/)
    })

    it('toggles a group with a click anywhere in its head but on its controls', async () => {
      const user = userEvent.setup()
      const {collection} = setup({props: {groupActions: group => [{id: `archive-${group.key}`, label: 'Archive all', run: () => {}}]}})
      act(() => collection().setGrouping('status'))
      const head = group('New').querySelector<HTMLElement>('[data-slot="group-header"]')!
      expect(head).toHaveClass('cursor-pointer')
      await user.click(within(head).getByText('New'))
      expect(head).toHaveAttribute('data-state', 'collapsed')
      await user.click(within(head).getByRole('button', {name: 'Expand group'}))
      expect(head).toHaveAttribute('data-state', 'expanded')
      // The open menu hides the rest of the page from the accessibility tree: the head is held from before.
      await user.click(within(head).getByRole('button', {name: 'Group actions'}))
      await user.click(screen.getByRole('menuitem', {name: 'Archive all'}))
      expect(head).toHaveAttribute('data-state', 'expanded')
    })

    it('puts the scroll bar of group cards filling a list page beside the column', () => {
      // A laid-out document whose scroll area of the list has a scroll bar of 6 px.
      vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)
      const scrolls = (element: HTMLElement) => element.classList.contains('overflow-auto')
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return scrolls(this) ? 606 : 0
      })
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return scrolls(this) ? 600 : 0
      })
      try {
        const latest: {collection: Collection<Ticket> | null} = {collection: null}
        const {container} = render(
          <ListPageProvider value={{fill: true}}>
            <TicketCollection onCollection={collection => (latest.collection = collection)}>
              <CollectionList<Ticket> aria-label="Tickets" maxHeight="fill" renderRow={ticket => ({title: ticket.title})} />
            </TicketCollection>
          </ListPageProvider>,
        )
        const frame = () => container.querySelector<HTMLElement>('[data-list-layout="rows"]')!
        expect(frame().style.marginRight).toBe('')
        act(() => latest.collection!.setGrouping('status'))
        expect(frame().style.marginRight).toBe('-6px')
      } finally {
        vi.restoreAllMocks()
      }
    })

    it('keeps the one frame around rows that are not grouped', () => {
      const {container} = setup()
      expect(container.querySelector('[data-list-layout="rows"]')).toHaveClass('surface-card')
    })
  })

  describe('always and groupEmpty (gap 106)', () => {
    it('shows a group the rows do not reach in the place of its option, with the hint of groupEmpty', () => {
      const {collection} = setup({
        props: {alwaysGroups: ['active'], groupEmpty: ({label}) => `Nothing is ${label.toLowerCase()} yet.`},
        options: {rows: tickets.filter(ticket => ticket.status !== 'active')},
      })
      act(() => collection().setGrouping('status'))
      expect(groupLabels()).toEqual(['New', 'In progress', 'Done'])
      const active = group('In progress')
      expect(within(active).getByText('0 entries')).toBeInTheDocument()
      expect(within(active).getByText('Nothing is in progress yet.')).toHaveAttribute('data-slot', 'group-empty')
      expect(within(active).queryByRole('list')).toBeNull()
      expect(within(group('New')).queryByText(/yet\./)).toBeNull()
    })

    it('stands for every option with always true and leaves the hint out while the group is collapsed', async () => {
      const user = userEvent.setup()
      const {collection} = setup({props: {alwaysGroups: true, groupEmpty: () => 'Empty'}, options: {rows: tickets.filter(ticket => ticket.status === 'done')}})
      act(() => collection().setGrouping('status'))
      expect(groupLabels()).toEqual(['New', 'In progress', 'Done'])
      expect(screen.getAllByText('Empty')).toHaveLength(2)
      await user.click(within(group('New')).getByRole('button', {name: 'Collapse group'}))
      expect(screen.getAllByText('Empty')).toHaveLength(1)
    })

    it('passes the hint by with the arrow keys', async () => {
      const user = userEvent.setup()
      const {collection} = setup({props: {alwaysGroups: ['active'], groupEmpty: () => 'Empty'}, options: {rows: tickets.filter(ticket => ticket.status !== 'active')}})
      act(() => collection().setGrouping('status'))
      const activeHeader = within(group('In progress')).getByText('In progress').closest<HTMLElement>('[data-slot="group-header"]')!
      act(() => activeHeader.focus())
      await user.keyboard('{ArrowDown}')
      expect(document.activeElement).toBe(within(group('Done')).getByText('Done').closest('[data-slot="group-header"]'))
      await user.keyboard('{ArrowUp}')
      expect(document.activeElement).toBe(activeHeader)
    })

    it('marks a group of the server answer as always and adds a key the answer leaves out at the end', () => {
      const {collection} = setup({
        props: {
          alwaysGroups: ['active', 'new'],
          groupEmpty: () => 'Empty',
          groups: [
            {key: 'done', label: 'Done', count: 2},
            {key: 'active', label: 'In progress', count: 0},
          ],
        },
        options: {mode: 'server', rows: tickets.filter(ticket => ticket.status === 'done'), total: 2},
      })
      act(() => collection().setGrouping('status'))
      expect(groupLabels()).toEqual(['Done', 'In progress', 'New'])
      expect(screen.getAllByText('Empty')).toHaveLength(2)
    })

    it('sorts a missing group in among the groups of the rows in server mode without groups (gap 137)', () => {
      const {collection} = setup({
        props: {alwaysGroups: ['active']},
        options: {mode: 'server', rows: tickets.filter(ticket => ticket.status !== 'active'), defaultSnapshot: {state: {sort: [{field: 'status', direction: 'asc'}]}}},
      })
      act(() => collection().setGrouping('status'))
      // The rows arrive done, new, done: the groups keep that order, the missing one takes its place before Done.
      expect(groupLabels()).toEqual(['In progress', 'Done', 'New'])
    })

    it('takes keys by field id only while the collection is grouped by that field (gap 138)', () => {
      const {collection} = setup({
        props: {alwaysGroups: {status: ['active']}, groupEmpty: () => 'Empty'},
        options: {rows: tickets.filter(ticket => ticket.status !== 'active')},
      })
      act(() => collection().setGrouping('status'))
      expect(groupLabels()).toEqual(['New', 'In progress', 'Done'])
      act(() => collection().setGrouping('title'))
      expect(screen.queryByText('Empty')).toBeNull()
      expect(groupLabels()).not.toContain('active')
    })
  })

  describe('counts under cursor paging (gap 136)', () => {
    const inGroupOrder = [tickets[1]!, tickets[3]!, tickets[0]!, tickets[2]!]

    it('counts the group of the last row as a lower bound while another cursor follows', () => {
      setup({options: {mode: 'server', rows: inGroupOrder, nextCursor: 'c2', defaultSnapshot: {state: {grouping: 'status'}}}})
      expect(within(group('Done')).getByText('2+')).toBeInTheDocument()
      expect(within(group('Done')).getByText('At least 2 entries')).toBeInTheDocument()
      expect(within(group('New')).getByText('1 entry')).toBeInTheDocument()
    })

    it('counts exactly after the last cursor and with the groups of the answer', () => {
      const {unmount} = setup({options: {mode: 'server', rows: inGroupOrder, nextCursor: null, defaultSnapshot: {state: {grouping: 'status'}}}})
      expect(within(group('Done')).getByText('2 entries')).toBeInTheDocument()
      unmount()
      setup({
        props: {groups: [{key: 'new', label: 'New', count: 1}, {key: 'active', label: 'In progress', count: 1}, {key: 'done', label: 'Done', count: 7}]},
        options: {mode: 'server', rows: inGroupOrder, nextCursor: 'c2', defaultSnapshot: {state: {grouping: 'status'}}},
      })
      expect(within(group('Done')).getByText('7 entries')).toBeInTheDocument()
    })
  })

  describe('moving a row into another group (gap 101)', () => {
    it('offers "Move to" with the other groups in the row menu and gives row, field and value', async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()
      render(<MovableList onChange={onChange} />)
      await user.click(within(entry('Unlock account')).getByRole('button', {name: 'More actions'}))
      const moveTo = await screen.findByRole('menuitem', {name: 'Move to'})
      moveTo.focus()
      await user.keyboard('{ArrowRight}')
      expect(screen.queryByRole('menuitem', {name: 'New'})).toBeNull()
      await user.click(await screen.findByRole('menuitem', {name: 'Done'}))
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({row: tickets[1], field: expect.objectContaining({id: 'status'}), value: 'done', from: 'new', to: 'done'}))
      expect(within(group('Done')).getByText('Unlock account')).toBeInTheDocument()
    })

    it('takes the focus along into the new group after a move through the menu', async () => {
      const user = userEvent.setup()
      render(<MovableList />)
      await user.click(within(entry('Move phone')).getByRole('button', {name: 'More actions'}))
      const moveTo = await screen.findByRole('menuitem', {name: 'Move to'})
      moveTo.focus()
      await user.keyboard('{ArrowRight}')
      await user.click(await screen.findByRole('menuitem', {name: 'New'}))
      expect(document.activeElement).toBe(entry('Move phone'))
      expect(within(group('New')).getByText('Move phone')).toBeInTheDocument()
    })

    it('moves a dragged row onto another group and highlights that group while it is over it', () => {
      const onChange = vi.fn()
      render(<MovableList onChange={onChange} />)
      const dragged = entry('Renew licence')
      expect(dragged).toHaveAttribute('draggable', 'true')
      const dataTransfer = {setData: vi.fn(), effectAllowed: '', dropEffect: ''}
      fireEvent.dragStart(dragged, {dataTransfer})
      expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', 'A')
      const target = group('In progress')
      fireEvent.dragOver(target, {dataTransfer})
      expect(target).toHaveAttribute('data-drop-target', 'true')
      expect(group('New')).not.toHaveAttribute('data-drop-target')
      fireEvent.drop(target, {dataTransfer})
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({value: 'active', from: 'done', to: 'active'}))
      expect(within(group('In progress')).getByText('Renew licence')).toBeInTheDocument()
      expect(target).not.toHaveAttribute('data-drop-target')
    })

    it('takes no drop on the group the row comes from', () => {
      const onChange = vi.fn()
      render(<MovableList onChange={onChange} />)
      const dataTransfer = {setData: vi.fn(), effectAllowed: '', dropEffect: ''}
      fireEvent.dragStart(entry('Renew licence'), {dataTransfer})
      fireEvent.dragOver(group('Done'), {dataTransfer})
      expect(group('Done')).not.toHaveAttribute('data-drop-target')
      fireEvent.drop(group('Done'), {dataTransfer})
      expect(onChange).not.toHaveBeenCalled()
    })

    it('marks the row busy while the move has not settled', async () => {
      let settle: () => void = () => {}
      render(<MovableList props={{onRowGroupChange: () => new Promise<void>(resolve => (settle = resolve))}} />)
      const dataTransfer = {setData: vi.fn(), effectAllowed: '', dropEffect: ''}
      fireEvent.dragStart(entry('Renew licence'), {dataTransfer})
      fireEvent.dragOver(group('New'), {dataTransfer})
      fireEvent.drop(group('New'), {dataTransfer})
      expect(entry('Renew licence')).toHaveAttribute('aria-busy', 'true')
      await act(async () => settle())
      expect(entry('Renew licence')).not.toHaveAttribute('aria-busy')
    })

    it('offers no move while the grouping field is not editable or the list is not grouped', async () => {
      const user = userEvent.setup()
      const {collection} = setup({props: {onRowGroupChange: () => {}, rowActions: () => ({menu: [{id: 'x', label: 'Archive'}]})}})
      expect(entry('Renew licence')).not.toHaveAttribute('draggable')
      act(() => collection().setGrouping('status'))
      expect(entry('Renew licence')).not.toHaveAttribute('draggable')
      await user.click(within(entry('Renew licence')).getByRole('button', {name: 'More actions'}))
      expect(await screen.findByRole('menuitem', {name: 'Archive'})).toBeInTheDocument()
      expect(screen.queryByRole('menuitem', {name: 'Move to'})).toBeNull()
    })
  })

  describe('nothing there and nothing matches (gap 100)', () => {
    function renderEmpty(options: Partial<UseCollectionOptions<Ticket>>, props: Partial<CollectionListProps<Ticket>> = {}) {
      return render(
        <TicketCollection options={options}>
          <CollectionList<Ticket> renderRow={ticket => ({title: ticket.title})} emptyAll={<p>Nothing at all.</p>} {...props} />
        </TicketCollection>,
      )
    }

    it('shows "No matches" and not emptyAll while the search leaves none of the rows there are', () => {
      const {collection} = setup({props: {emptyAll: <p>Nothing at all.</p>}})
      act(() => collection().setSearch('no such ticket'))
      expect(screen.queryByText('Nothing at all.')).toBeNull()
      expect(screen.getByText('No matches')).toBeInTheDocument()
    })

    it('shows emptyAll while the collection holds no row at all', () => {
      renderEmpty({rows: []})
      expect(screen.getByText('Nothing at all.')).toBeInTheDocument()
    })

    it.each([
      [12, 'Filtered away.'],
      [0, 'Nothing at all.'],
      [undefined, 'Filtered away.'],
    ])('reads "nothing there" in server mode from unfilteredTotal %s: a search shows "%s"', (unfilteredTotal, text) => {
      renderEmpty({mode: 'server', rows: [], total: 0, defaultSnapshot: {state: {search: 'x'}}, unfilteredTotal}, {empty: <p>Filtered away.</p>})
      expect(screen.getByText(text)).toBeInTheDocument()
    })

    it('takes a server collection without unfilteredTotal and without filters or search as holding nothing', () => {
      renderEmpty({mode: 'server', rows: [], total: 0}, {empty: <p>Filtered away.</p>})
      expect(screen.getByText('Nothing at all.')).toBeInTheDocument()
    })
  })
})
