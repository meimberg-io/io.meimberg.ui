import {useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {act, fireEvent, render, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {defineFields, type FieldReference} from '../../lib/fields'
import {DataTable, type DataTableCellCommitContext} from '../../organisms/DataTable'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

type Status = 'open' | 'done'
type Ticket = FieldReference & {status: Status}

interface Task {
  id: string
  progress: number | null
  weight: number | null
  notes: string
  followUp: FieldReference | null
  owner: FieldReference | null
}

const TICKETS: Ticket[] = [
  {id: 't-1', label: 'T-1 Printer', status: 'open'},
  {id: 't-2', label: 'T-2 Toner', status: 'done'},
]

const PEOPLE: FieldReference[] = [
  {id: 'ana', label: 'Ana Lima'},
  {id: 'ben', label: 'Ben Okafor'},
]

const fields = defineFields<Task>([
  {id: 'progress', label: 'Progress', type: 'percent', input: 'slider', step: 10, editable: true},
  {id: 'weight', label: 'Weight', type: 'number', input: 'rating', editable: true},
  {id: 'notes', label: 'Notes', type: 'text', multiline: true, wrap: 3, editable: true},
  {
    id: 'followUp',
    label: 'Follow-up',
    type: 'reference',
    options: TICKETS,
    editable: true,
    renderOption: reference => (
      <span>
        <span data-testid={`mark-${reference.id}`}>{(reference as Ticket).status}</span> {reference.label}
      </span>
    ),
  },
  {id: 'owner', label: 'Owner', type: 'person', options: PEOPLE, editable: true},
])

const ROWS: Task[] = [{id: 'a', progress: 0.4, weight: 2, notes: 'first\nsecond', followUp: null, owner: null}]

function Harness({onCommit}: {onCommit: (context: DataTableCellCommitContext<Task>) => void}) {
  const [rows, setRows] = useState(ROWS)
  return (
    <DataTable<Task>
      fields={fields}
      rows={rows}
      getRowId={row => row.id}
      onCellCommit={context => {
        onCommit(context)
        setRows(current => current.map(row => (row.id === context.row.id ? {...row, [context.field.id]: context.value} : row)))
      }}
    />
  )
}

const cell = (columnId: string) => document.querySelector<HTMLElement>(`tbody > tr td[data-column="${columnId}"]`)!

function open(columnId: string) {
  act(() => cell(columnId).focus())
  fireEvent.keyDown(cell(columnId), {key: 'Enter'})
}

describe('cell editor of a slider', () => {
  it('opens on Enter, not on a typed character, moves under the arrow keys and saves on Enter', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    act(() => cell('progress').focus())
    fireEvent.keyDown(cell('progress'), {key: '7'})
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
    open('progress')
    const slider = screen.getByRole('slider', {name: 'Edit Progress'})
    await waitFor(() => expect(slider).toHaveFocus())
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(onCommit).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe(0.6)
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
  })

  it('discards on Escape', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    open('progress')
    await waitFor(() => expect(screen.getByRole('slider')).toHaveFocus())
    await user.keyboard('{ArrowRight}{Escape}')
    expect(onCommit).not.toHaveBeenCalled()
    expect(cell('progress')).toHaveTextContent('40%')
  })
})

describe('cell editor of a rating', () => {
  it('reads as the dots and saves a click at once', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    expect(screen.getByRole('img', {name: '2 of 5'})).toBeInTheDocument()
    open('weight')
    const group = screen.getByRole('radiogroup', {name: 'Edit Weight'})
    await waitFor(() => expect(screen.getByRole('radio', {name: '2 of 5'})).toHaveFocus())
    await user.click(screen.getByRole('radio', {name: '4 of 5'}))
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe(4)
    expect(group).not.toBeInTheDocument()
  })

  it('chooses with the arrow keys and saves on Enter', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    open('weight')
    await waitFor(() => expect(screen.getByRole('radio', {name: '2 of 5'})).toHaveFocus())
    await user.keyboard('{ArrowRight}')
    expect(onCommit).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe(3)
  })
})

describe('cell editor of a multiline text', () => {
  it('shows the line breaks in a wrapping cell', () => {
    render(<Harness onCommit={vi.fn()} />)
    expect(cell('notes').querySelector('[data-lines]')).toHaveClass('whitespace-pre-line')
  })

  it('edits in a text area where Enter breaks the line and Cmd+Enter saves', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    open('notes')
    const area = screen.getByRole('textbox', {name: 'Edit Notes'})
    expect(area.tagName).toBe('TEXTAREA')
    await waitFor(() => expect(area).toHaveFocus())
    await user.keyboard('{End}{Enter}third')
    expect(onCommit).not.toHaveBeenCalled()
    await user.keyboard('{Meta>}{Enter}{/Meta}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe('first\nsecond\nthird')
  })

  it('replaces the text with a typed character', async () => {
    render(<Harness onCommit={vi.fn()} />)
    act(() => cell('notes').focus())
    fireEvent.keyDown(cell('notes'), {key: 'x'})
    expect(await screen.findByRole('textbox', {name: 'Edit Notes'})).toHaveValue('x')
  })
})

describe('cell editor of a reference', () => {
  it('offers the options of the field with the app renderer and saves the chosen record', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    open('followUp')
    await user.click(screen.getByRole('combobox', {name: 'Edit Follow-up'}))
    expect(await screen.findByTestId('mark-t-2')).toHaveTextContent('done')
    await user.click(screen.getByRole('option', {name: /T-2 Toner/}))
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toEqual(TICKETS[1])
  })

  it('offers the people of a person field', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={vi.fn()} />)
    open('owner')
    await user.click(screen.getByRole('combobox', {name: 'Edit Owner'}))
    expect(await screen.findByRole('option', {name: /Ben Okafor/})).toBeInTheDocument()
  })
})
