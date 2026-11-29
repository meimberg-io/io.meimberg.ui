import {describe, expect, it, vi} from 'vitest'
import {fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import {useState} from 'react'
import {TicketCollection, ticketFields, tickets, type Ticket} from '../internal/record-list/test-harness'
import type {UseCollectionOptions} from '../hooks/use-collection'
import {CollectionList, ROW_DRAG_TYPE, type RowDragEnd, type RowDragStart} from './CollectionList'
import {CollectionTiles, type CollectionTilesBaseProps, type CollectionTilesFlowProps, type CollectionTilesGridProps} from './CollectionTiles'

/** Some props of the tiles, of the grid or of a flow. */
type TilesProps = Partial<CollectionTilesBaseProps<Ticket>> &
  (Partial<CollectionTilesGridProps<Ticket>> | (Partial<CollectionTilesFlowProps<Ticket>> & {layout: 'flow'}))

const editableFields = ticketFields.map(field => (field.id === 'status' ? {...field, editable: true} : field))

function renderTiles(props: TilesProps = {}, options: Partial<UseCollectionOptions<Ticket>> = {}) {
  return render(
    <TicketCollection options={options}>
      <CollectionTiles<Ticket> aria-label="Tickets" renderTile={ticket => ({title: ticket.title})} {...props} />
    </TicketCollection>,
  )
}

const entry = (title: string) => screen.getByText(title).closest<HTMLElement>('[role="listitem"]')!
const group = (label: string) => screen.getByRole('group', {name: label})
const transfer = (dropEffect = 'move') => ({setData: vi.fn(), effectAllowed: '', dropEffect})

describe('dragging entries onto targets of the app (gap 132)', () => {
  it('makes the entries rowDraggable names draggable without any grouping', () => {
    renderTiles({rowDraggable: ticket => ticket.status !== 'done'})
    expect(entry('Unlock account')).toHaveAttribute('draggable', 'true')
    expect(entry('Renew licence')).not.toHaveAttribute('draggable')
  })

  it('makes every entry draggable with rowDraggable true, and none without it', () => {
    const {unmount} = renderTiles({rowDraggable: true})
    expect(screen.getAllByRole('listitem').every(item => item.getAttribute('draggable') === 'true')).toBe(true)
    unmount()
    renderTiles({onRowDragStart: () => {}})
    expect(screen.getAllByRole('listitem').some(item => item.hasAttribute('draggable'))).toBe(false)
  })

  it('carries the row id as text/plain and as ROW_DRAG_TYPE and reports start and end with the row', () => {
    const onRowDragStart = vi.fn<(drag: RowDragStart<Ticket>) => void>()
    const onRowDragEnd = vi.fn<(drag: RowDragEnd<Ticket>) => void>()
    renderTiles({rowDraggable: true, onRowDragStart, onRowDragEnd})
    const dragged = entry('Check backup')
    const dataTransfer = transfer()
    fireEvent.dragStart(dragged, {dataTransfer})
    expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', 'C')
    expect(dataTransfer.setData).toHaveBeenCalledWith(ROW_DRAG_TYPE, 'C')
    expect(onRowDragStart).toHaveBeenCalledWith({row: tickets[2], id: 'C', dataTransfer: expect.objectContaining({effectAllowed: 'move'})})
    expect(dragged).toHaveAttribute('data-dragging', 'true')
    fireEvent.dragEnd(dragged, {dataTransfer})
    expect(onRowDragEnd).toHaveBeenCalledWith({row: tickets[2], id: 'C', dropped: true})
    expect(dragged).not.toHaveAttribute('data-dragging')
  })

  it('reports a drag given up as not dropped', () => {
    const onRowDragEnd = vi.fn()
    renderTiles({rowDraggable: true, onRowDragEnd})
    fireEvent.dragStart(entry('Move phone'), {dataTransfer: transfer()})
    fireEvent.dragEnd(entry('Move phone'), {dataTransfer: transfer('none')})
    expect(onRowDragEnd).toHaveBeenCalledWith(expect.objectContaining({id: 'D', dropped: false}))
  })

  it('ends the drag of an entry that leaves the list on its drop onto a target of the app', async () => {
    const onRowDragEnd = vi.fn()
    function HandOver() {
      const [rows, setRows] = useState(tickets)
      return (
        <TicketCollection options={{rows}}>
          <div
            data-testid="target"
            onDragOver={event => event.preventDefault()}
            onDrop={event => {
              const id = event.dataTransfer.getData(ROW_DRAG_TYPE)
              setRows(current => current.filter(row => row.id !== id))
            }}
          />
          <CollectionTiles<Ticket> renderTile={ticket => ({title: ticket.title})} rowDraggable onRowDragEnd={onRowDragEnd} />
        </TicketCollection>
      )
    }
    render(<HandOver />)
    const data = new Map<string, string>()
    const dataTransfer = {...transfer(), setData: (type: string, value: string) => data.set(type, value), getData: (type: string) => data.get(type) ?? ''}
    fireEvent.dragStart(entry('Unlock account'), {dataTransfer})
    fireEvent.dragOver(screen.getByTestId('target'), {dataTransfer})
    fireEvent.drop(screen.getByTestId('target'), {dataTransfer})
    expect(screen.queryByText('Unlock account')).toBeNull()
    await waitFor(() => expect(onRowDragEnd).toHaveBeenCalledWith({row: tickets[1], id: 'B', dropped: true}))
    expect(onRowDragEnd).toHaveBeenCalledTimes(1)
  })

  it('lights up no group for an entry that cannot change its group, and keeps the group move of the others', () => {
    const onRowGroupChange = vi.fn()
    // Only new tickets may change their status; every ticket can be dragged onto the app's targets.
    const fields = editableFields.map(field => (field.id === 'status' ? {...field, editable: (ticket: Ticket) => ticket.status === 'new'} : field))
    renderTiles({rowDraggable: true, onRowGroupChange}, {fields, defaults: {grouping: 'status'}})
    const done = entry('Renew licence')
    expect(done).toHaveAttribute('draggable', 'true')
    fireEvent.dragStart(done, {dataTransfer: transfer()})
    fireEvent.dragOver(group('New'), {dataTransfer: transfer()})
    expect(group('New')).not.toHaveAttribute('data-drop-target')
    fireEvent.drop(group('New'), {dataTransfer: transfer()})
    expect(onRowGroupChange).not.toHaveBeenCalled()
    fireEvent.dragEnd(done, {dataTransfer: transfer('none')})

    fireEvent.dragStart(entry('Unlock account'), {dataTransfer: transfer()})
    fireEvent.dragOver(group('Done'), {dataTransfer: transfer()})
    expect(group('Done')).toHaveAttribute('data-drop-target', 'true')
    fireEvent.drop(group('Done'), {dataTransfer: transfer()})
    expect(onRowGroupChange).toHaveBeenCalledWith(expect.objectContaining({from: 'new', to: 'done', value: 'done'}))
  })

  it('reports the drag of an entry that moves into another group as well', () => {
    const onRowDragStart = vi.fn()
    const onRowDragEnd = vi.fn()
    function Movable() {
      const [rows, setRows] = useState(tickets)
      return (
        <TicketCollection options={{rows, fields: editableFields, defaults: {grouping: 'status'}}}>
          <CollectionList<Ticket>
            aria-label="Tickets"
            renderRow={ticket => ({title: ticket.title})}
            onRowDragStart={onRowDragStart}
            onRowDragEnd={onRowDragEnd}
            onRowGroupChange={change => setRows(current => current.map(row => (row.id === change.row.id ? {...row, status: change.value as Ticket['status']} : row)))}
          />
        </TicketCollection>
      )
    }
    render(<Movable />)
    const dragged = entry('Renew licence')
    fireEvent.dragStart(dragged, {dataTransfer: transfer()})
    expect(onRowDragStart).toHaveBeenCalledWith(expect.objectContaining({id: 'A'}))
    fireEvent.dragOver(group('New'), {dataTransfer: transfer()})
    fireEvent.drop(group('New'), {dataTransfer: transfer()})
    expect(within(group('New')).getByText('Renew licence')).toBeInTheDocument()
    fireEvent.dragEnd(entry('Renew licence'), {dataTransfer: transfer()})
    expect(onRowDragEnd).toHaveBeenCalledWith(expect.objectContaining({id: 'A', dropped: true}))
  })
})
