import {describe, expect, it, vi} from 'vitest'
import {act, fireEvent, render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {Collection, UseCollectionOptions} from '../hooks/use-collection'
import {TicketCollection, ticketFields, tickets, type Ticket} from '../internal/record-list/test-harness'
import {CollectionTiles, type CollectionTilesBaseProps, type CollectionTilesFlowProps, type CollectionTilesGridProps} from './CollectionTiles'

/** Some props of the tiles, of the grid or of a flow. */
type TilesProps = Partial<CollectionTilesBaseProps<Ticket>> &
  (Partial<CollectionTilesGridProps<Ticket>> | (Partial<CollectionTilesFlowProps<Ticket>> & {layout: 'flow'}))

function setup(props: TilesProps = {}, options: Partial<UseCollectionOptions<Ticket>> = {}) {
  const latest: {collection: Collection<Ticket> | null} = {collection: null}
  const view = render(
    <TicketCollection options={options} onCollection={collection => (latest.collection = collection)}>
      <CollectionTiles<Ticket> aria-label="Tickets" renderTile={ticket => ({title: ticket.title})} {...props} />
    </TicketCollection>,
  )
  return {...view, collection: () => latest.collection!}
}

const entry = (title: string) => screen.getByText(title).closest<HTMLElement>('[role="listitem"]')!

describe('CollectionTiles', () => {
  describe('emphasis of a whole tile (gap 103)', () => {
    it('marks the tiles tileEmphasis names and tints them, apart from the selection', () => {
      setup({tileEmphasis: ticket => ticket.cost >= 400, selectable: true}, {defaultSelection: ['A']})
      const emphasised = entry('Move phone')
      expect(emphasised).toHaveAttribute('data-emphasis', 'true')
      expect(emphasised.className).toContain('tint-primary')
      expect(emphasised.className).not.toContain('ring-halo')
      expect(emphasised).not.toHaveAttribute('data-selected')
      expect(entry('Renew licence')).not.toHaveAttribute('data-emphasis')
      expect(entry('Renew licence')).toHaveAttribute('data-selected', 'true')
    })
  })

  describe('layout flow (gap 104)', () => {
    it('lets the entries wrap in one list instead of a grid', () => {
      setup({layout: 'flow'})
      const list = screen.getByRole('list', {name: 'Tickets'})
      expect(list).toHaveAttribute('data-slot', 'flow')
      expect(list.className).toContain('flex-wrap')
      expect(within(list).getAllByRole('listitem')).toHaveLength(4)
    })

    it('steps the type size of an entry by its weight, from the lightest to the heaviest', () => {
      setup({layout: 'flow', weight: ticket => ticket.cost})
      expect(entry('Unlock account')).toHaveAttribute('data-weight', '0')
      expect(entry('Unlock account').className).toContain('caption')
      expect(entry('Move phone')).toHaveAttribute('data-weight', '4')
      expect(entry('Move phone').className).toContain('heading-2')
      expect(entry('Check backup')).toHaveAttribute('data-weight', '1')
    })

    it('gives every entry the middle step when all weigh the same or no weight is given', () => {
      setup({layout: 'flow', weight: () => 3})
      expect(tickets.map(ticket => entry(ticket.title).dataset.weight)).toEqual(['1', '1', '1', '1'])
    })

    it('moves the focus with the arrow keys, opens with Enter and selects with Space', async () => {
      const user = userEvent.setup()
      const onRowOpen = vi.fn()
      const {collection} = setup({layout: 'flow', onRowOpen, selectable: true})
      act(() => entry('Renew licence').focus())
      await user.keyboard('{ArrowRight}')
      expect(document.activeElement).toBe(entry('Unlock account'))
      // Without a layout every entry stands on a line of its own.
      await user.keyboard('{ArrowDown}')
      expect(document.activeElement).toBe(entry('Check backup'))
      await user.keyboard('{ArrowLeft}')
      expect(document.activeElement).toBe(entry('Unlock account'))
      await user.keyboard('{Enter}')
      expect(onRowOpen).toHaveBeenCalledWith(tickets[1])
      await user.keyboard(' ')
      expect(collection().selection).toEqual(['B'])
    })

    it('takes ArrowDown to the entry of the next line nearest below', () => {
      setup({layout: 'flow'})
      // Two lines: Renew licence and Unlock account on the first, Check backup and Move phone on the second.
      const boxes: Record<string, [number, number]> = {
        'Renew licence': [0, 0],
        'Unlock account': [120, 0],
        'Check backup': [0, 40],
        'Move phone': [110, 40],
      }
      for (const [title, [left, top]] of Object.entries(boxes)) {
        vi.spyOn(entry(title), 'getBoundingClientRect').mockReturnValue({left, top, width: 100, height: 30, right: left + 100, bottom: top + 30, x: left, y: top, toJSON: () => ({})})
      }
      act(() => entry('Unlock account').focus())
      fireEvent.keyDown(entry('Unlock account'), {key: 'ArrowDown'})
      expect(document.activeElement).toBe(entry('Move phone'))
      fireEvent.keyDown(entry('Move phone'), {key: 'ArrowUp'})
      expect(document.activeElement).toBe(entry('Unlock account'))
    })

    it('shows placeholders that wrap while it loads without rows, and the empty state without matches', () => {
      const {unmount} = setup({layout: 'flow'}, {rows: [], loading: true})
      expect(document.querySelector('[data-slot="tiles"] .rounded-full')).not.toBeNull()
      expect(screen.getByRole('status')).toHaveTextContent('Loading')
      unmount()
      setup({layout: 'flow'}, {defaultSnapshot: {state: {search: 'no such ticket'}}})
      expect(screen.getByText('No matches')).toBeInTheDocument()
    })

    it('shows a group as a section with a heading over its own flow', () => {
      const {collection} = setup({layout: 'flow'})
      act(() => collection().setGrouping('status'))
      const done = screen.getByRole('group', {name: 'Done'})
      expect(within(done).getByRole('heading', {name: 'Done'})).toBeInTheDocument()
      expect(within(done).getByRole('list')).toHaveAttribute('data-slot', 'flow')
    })

    it('shows the tone of an entry as a dot before its content', () => {
      setup({layout: 'flow', tileTone: ticket => (ticket.status === 'done' ? 'success' : undefined)})
      const dot = entry('Renew licence').querySelector('[data-slot="tile-tone"]')
      expect(dot).toHaveClass('rounded-full', 'bg-success')
    })
  })

  describe('groups', () => {
    it('shows an always group with its hint and takes a dragged tile into it (gaps 101 and 106)', () => {
      const onRowGroupChange = vi.fn()
      const fields = ticketFields.map(field => (field.id === 'status' ? {...field, editable: true} : field))
      setup(
        {alwaysGroups: true, groupEmpty: () => 'Drop a ticket here', onRowGroupChange},
        {fields, rows: tickets.filter(ticket => ticket.status !== 'active'), defaults: {grouping: 'status'}},
      )
      const active = screen.getByRole('group', {name: 'In progress'})
      expect(within(active).getByText('Drop a ticket here')).toBeInTheDocument()
      const dataTransfer = {setData: vi.fn(), effectAllowed: '', dropEffect: ''}
      fireEvent.dragStart(entry('Unlock account'), {dataTransfer})
      fireEvent.dragOver(active, {dataTransfer})
      expect(active).toHaveAttribute('data-drop-target', 'true')
      fireEvent.drop(active, {dataTransfer})
      expect(onRowGroupChange).toHaveBeenCalledWith(expect.objectContaining({row: tickets[1], value: 'active', to: 'active'}))
    })
  })
})
