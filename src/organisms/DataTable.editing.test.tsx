import {useState} from 'react'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {act, render, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {de} from '../i18n/de'
import {UiI18nProvider} from '../i18n/context'
import {defineFields} from '../lib/fields'
import {DataTable, type DataTableCellCommitContext, type DataTableCellEditorContext, type DataTableProps} from './DataTable'
import {
  editableWorkOrderFields,
  findOwners,
  getWorkOrderId,
  makeEditableWorkOrders,
  type EditableWorkOrder,
} from '../internal/data-table/story-data'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

beforeEach(() => {
  isMobile.value = false
})
afterEach(() => {
  vi.useRealTimers()
})

// Rows by index: 0 blocked, 1 open, 2 active, 3 done (its budget is not editable).
const ROWS = makeEditableWorkOrders(4)

type Commit = (context: DataTableCellCommitContext<EditableWorkOrder>) => void | Promise<void>

/** Holds the rows like a parent does: a resolved save writes the value into them. */
function Harness({onCommit, ...props}: Partial<DataTableProps<EditableWorkOrder>> & {onCommit: Commit}) {
  const [rows, setRows] = useState(ROWS)
  return (
    <DataTable<EditableWorkOrder>
      fields={editableWorkOrderFields}
      rows={rows}
      getRowId={getWorkOrderId}
      onCellCommit={async context => {
        await onCommit(context)
        setRows(current => current.map(row => (row.id === context.row.id ? {...row, [context.field.id]: context.value} : row)))
      }}
      {...props}
    />
  )
}

const bodyRows = () => Array.from(document.querySelectorAll<HTMLElement>('tbody > tr'))
const cell = (rowIndex: number, columnId: string) => bodyRows()[rowIndex]!.querySelector<HTMLElement>(`td[data-column="${columnId}"]`)!
const editor = (label: string) => screen.getByRole('textbox', {name: label})

function deferred() {
  let resolve!: () => void
  let reject!: (error: Error) => void
  const promise = new Promise<void>((res, rej) => {
    resolve = res
    reject = rej
  })
  return {promise, resolve, reject}
}

describe('which cells are editable', () => {
  it('marks the editable cells of a table with onCellCommit', () => {
    render(<Harness onCommit={vi.fn()} />)
    expect(cell(0, 'title')).toHaveAttribute('data-editable')
    expect(cell(0, 'id')).not.toHaveAttribute('data-editable')
    expect(cell(0, 'utilisation')).not.toHaveAttribute('data-editable')
  })

  it('honours a per-row editable function', () => {
    render(<Harness onCommit={vi.fn()} />)
    expect(cell(0, 'budget')).toHaveAttribute('data-editable')
    expect(cell(3, 'budget')).not.toHaveAttribute('data-editable')
  })

  it('does not edit fields with dependsOn or date ranges', () => {
    const fields = defineFields<EditableWorkOrder>([
      {id: 'title', label: 'Title', type: 'text', editable: true},
      {id: 'status', label: 'Status', type: 'select', options: [{value: 'open', label: 'Open'}], editable: true, dependsOn: 'title'},
      {id: 'due', label: 'Span', type: 'dateRange', editable: true, value: () => ({from: '2026-01-01', to: '2026-01-02'})},
    ])
    render(<Harness onCommit={vi.fn()} fields={fields} />)
    expect(cell(0, 'title')).toHaveAttribute('data-editable')
    expect(cell(0, 'status')).not.toHaveAttribute('data-editable')
    expect(cell(0, 'due')).not.toHaveAttribute('data-editable')
  })

  it('has no grid and no editing without onCellCommit', () => {
    render(<DataTable<EditableWorkOrder> fields={editableWorkOrderFields} rows={ROWS} getRowId={getWorkOrderId} />)
    expect(document.querySelector('table')).not.toHaveAttribute('role')
    expect(document.querySelector('td[data-column]')).toBeNull()
    expect(document.querySelector('td[data-editable]')).toBeNull()
  })

  it('does not edit in the card layout', () => {
    isMobile.value = true
    render(<Harness onCommit={vi.fn()} />)
    expect(document.querySelector('td')).toBeNull()
    expect(document.querySelector('[data-editable]')).toBeNull()
  })
})

describe('row navigation without editing', () => {
  it('keeps the row as the focus target and ignores the left and right arrow', async () => {
    const user = userEvent.setup()
    render(<DataTable<EditableWorkOrder> fields={editableWorkOrderFields} rows={ROWS} getRowId={getWorkOrderId} />)
    expect(bodyRows().map(row => row.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1'])
    bodyRows()[0]!.focus()
    await user.keyboard('{ArrowRight}{ArrowDown}')
    expect(bodyRows()[1]).toHaveFocus()
  })
})

describe('grid navigation', () => {
  it('has one tab stop, a cell, and uses grid roles', () => {
    render(<Harness onCommit={vi.fn()} />)
    expect(screen.getByRole('grid')).toBeInTheDocument()
    expect(screen.getAllByRole('gridcell').length).toBeGreaterThan(0)
    expect(document.querySelectorAll('tbody [tabindex="0"]')).toHaveLength(1)
    expect(cell(0, 'id')).toHaveAttribute('tabindex', '0')
    expect(bodyRows()[0]).toHaveAttribute('tabindex', '-1')
  })

  it('moves between cells with the left and right arrow and keeps the column with up and down', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={vi.fn()} />)
    cell(0, 'id').focus()
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(cell(0, 'status')).toHaveFocus()
    expect(cell(0, 'status')).toHaveAttribute('tabindex', '0')
    expect(cell(0, 'id')).toHaveAttribute('tabindex', '-1')
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(cell(2, 'status')).toHaveFocus()
    await user.keyboard('{End}')
    expect(cell(3, 'status')).toHaveFocus()
    await user.keyboard('{ArrowLeft}{ArrowUp}')
    expect(cell(2, 'title')).toHaveFocus()
    await user.keyboard('{Home}{ArrowLeft}{ArrowLeft}{ArrowLeft}')
    expect(cell(0, 'id')).toHaveFocus()
  })

  it('toggles selection with Space on a cell that is not a boolean', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    render(<Harness onCommit={vi.fn()} selection={[]} onSelectionChange={onSelectionChange} />)
    cell(1, 'id').focus()
    await user.keyboard(' ')
    expect(onSelectionChange).toHaveBeenCalledWith(['WO-1002'])
  })
})

describe('starting an edit', () => {
  it('starts with Enter and F2 on an editable cell, focused, with the value selected', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={vi.fn()} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    expect(editor('Edit Title')).toHaveFocus()
    expect(editor('Edit Title')).toHaveValue(ROWS[0]!.title)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('textbox')).toBeNull()
    cell(0, 'title').focus()
    await user.keyboard('{F2}')
    expect(editor('Edit Title')).toHaveFocus()
  })

  it('starts with a double click', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={vi.fn()} />)
    await user.dblClick(cell(0, 'title'))
    expect(editor('Edit Title')).toHaveFocus()
  })

  it('starts with a typed character that replaces the value', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={vi.fn()} />)
    cell(0, 'title').focus()
    await user.keyboard('Z')
    expect(editor('Edit Title')).toHaveValue('Z')
    await user.keyboard('ip')
    expect(editor('Edit Title')).toHaveValue('Zip')
  })

  it('starts a numeric editor with a typed character', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={vi.fn()} />)
    cell(0, 'budget').focus()
    await user.keyboard('7')
    expect(editor('Edit Budget')).toHaveValue('7')
  })

  it('aligns a number it edits at the end, as the cells of its column, where a single field reads from the start', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={vi.fn()} />)
    cell(0, 'budget').focus()
    await user.keyboard('7')
    expect(editor('Edit Budget')).toHaveClass('text-right')
  })

  it('does not start on a cell that is not editable and lets Enter open the row', async () => {
    const user = userEvent.setup()
    const onRowOpen = vi.fn()
    render(<Harness onCommit={vi.fn()} onRowOpen={onRowOpen} />)
    cell(0, 'utilisation').focus()
    await user.keyboard('x')
    await user.keyboard('{Enter}')
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(onRowOpen).toHaveBeenCalledWith(ROWS[0])
  })

  it('opens the row from an editable cell with Ctrl+Enter', async () => {
    const user = userEvent.setup()
    const onRowOpen = vi.fn()
    render(<Harness onCommit={vi.fn()} onRowOpen={onRowOpen} />)
    cell(0, 'title').focus()
    await user.keyboard('{Control>}{Enter}{/Control}')
    expect(onRowOpen).toHaveBeenCalledWith(ROWS[0])
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('does not start on a done order budget', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={vi.fn()} />)
    cell(3, 'budget').focus()
    await user.keyboard('{Enter}')
    expect(screen.queryByRole('textbox')).toBeNull()
  })
})

describe('editors commit the value of the field type', () => {
  async function commitWith(columnId: string, keys: string, rowIndex = 0) {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    cell(rowIndex, columnId).focus()
    await user.keyboard(`{Enter}${keys}{Enter}`)
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    return onCommit.mock.calls[0]![0] as DataTableCellCommitContext<EditableWorkOrder>
  }

  it('text commits a string', async () => {
    const context = await commitWith('title', 'Renamed')
    expect(context.value).toBe('Renamed')
    expect(context.field.id).toBe('title')
    expect(context.row).toBe(ROWS[0])
  })

  it('currency commits a number', async () => {
    expect((await commitWith('budget', '1234.5')).value).toBe(1234.5)
  })

  it('duration commits minutes', async () => {
    expect((await commitWith('hoursPlanned', '1:30')).value).toBe(90)
  })

  it('percent commits a fraction', async () => {
    const fields = defineFields<EditableWorkOrder>([{id: 'utilisation', label: 'Utilisation', type: 'percent', editable: true}])
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} fields={fields} />)
    cell(0, 'utilisation').focus()
    await user.keyboard('{Enter}25{Enter}')
    await waitFor(() => expect(onCommit).toHaveBeenCalled())
    expect(onCommit.mock.calls[0]![0].value).toBe(0.25)
  })

  it('number and time commit a number and an HH:mm string', async () => {
    const fields = defineFields<EditableWorkOrder>([
      {id: 'title', label: 'Title', type: 'number', editable: true, value: () => 1},
      {id: 'id', label: 'Clock', type: 'time', editable: true, value: () => '08:00'},
    ])
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} fields={fields} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}12.5{Enter}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe(12.5)
    cell(0, 'id').focus()
    await user.keyboard('{Enter}930{Enter}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(2))
    expect(onCommit.mock.calls[1]![0].value).toBe('09:30')
  })

  it('select opens at once and commits the chosen option value', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    cell(0, 'status').focus()
    await user.keyboard('{Enter}')
    await user.click(await screen.findByRole('option', {name: 'Done'}))
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe('done')
    expect(cell(0, 'status')).toHaveFocus()
  })

  it('date commits an ISO date', async () => {
    vi.useFakeTimers({toFake: ['Date']})
    vi.setSystemTime(new Date(2026, 2, 10, 12))
    const user = userEvent.setup({advanceTimers: vi.advanceTimersByTime})
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    cell(0, 'due').focus()
    await user.keyboard('{Enter}')
    await user.click(screen.getByRole('button', {name: /edit due/i}))
    await user.click(await screen.findByRole('button', {name: /today/i}))
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe('2026-03-10')
  })

  it('month commits YYYY-MM', async () => {
    const fields = defineFields<EditableWorkOrder>([{id: 'due', label: 'Month', type: 'month', editable: true, value: () => '2026-05'}])
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} fields={fields} />)
    cell(0, 'due').focus()
    await user.keyboard('{Enter}')
    await user.click(screen.getByRole('button', {name: /edit month/i}))
    const month = await waitFor(() => {
      const element = document.querySelector<HTMLElement>('[data-month="2026-09"]')
      if (!element) throw new Error('month not shown')
      return element
    })
    await user.click(month)
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe('2026-09')
  })

  it('multiSelect commits the list of option values when Enter closes the edit', async () => {
    const fields = defineFields<EditableWorkOrder>([
      {id: 'title', label: 'Tags', type: 'multiSelect', editable: true, options: [{value: 'a', label: 'Alpha'}, {value: 'b', label: 'Beta'}], value: () => ['a']},
    ])
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} fields={fields} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    await user.click(screen.getByRole('combobox', {name: 'Edit Tags'}))
    await user.click(await screen.findByRole('option', {name: /Beta/}))
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.getByRole('combobox', {name: 'Edit Tags'})).toHaveFocus())
    await user.keyboard('{Enter}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toEqual(['a', 'b'])
  })

  it('person commits the reference found with loadOptions', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    cell(0, 'owner').focus()
    await user.keyboard('{Enter}')
    await user.click(screen.getByRole('combobox', {name: 'Edit Owner'}))
    await user.click(await screen.findByRole('option', {name: /Casey Linden/}))
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toEqual((await findOwners('casey'))[0])
  })

  it('boolean toggles with Space and with a click, without an editor', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    expect(ROWS[0]!.urgent).toBe(true)
    cell(0, 'urgent').focus()
    await user.keyboard(' ')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe(false)
    expect(screen.queryByRole('textbox')).toBeNull()
    await user.click(cell(1, 'urgent'))
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(2))
    expect(onCommit.mock.calls[1]![0].value).toBe(true)
  })

  it('uses an editor from the editors prop', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(
      <Harness
        onCommit={onCommit}
        editors={{
          title: ({value, commit, cancel}) => (
            <div>
              <span>draft: {String(value)}</span>
              <button type="button" onClick={() => commit('Custom')}>
                Use custom
              </button>
              <button type="button" onClick={cancel}>
                Leave
              </button>
            </div>
          ),
        }}
      />,
    )
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    expect(screen.getByText(`draft: ${ROWS[0]!.title}`)).toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: 'Leave'}))
    expect(screen.queryByText(/draft:/)).toBeNull()
    expect(onCommit).not.toHaveBeenCalled()
    await user.dblClick(cell(0, 'title'))
    await user.click(screen.getByRole('button', {name: 'Use custom'}))
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe('Custom')
  })
})

describe('custom editors', () => {
  const textEditor = (extra: {blurCommits?: boolean} = {}) => ({
    title: ({value, onChange, commit}: DataTableCellEditorContext<EditableWorkOrder>) => (
      <input
        aria-label="Custom title"
        value={String(value)}
        onChange={event => onChange(event.target.value)}
        onBlur={extra.blurCommits ? event => commit(event.target.value) : undefined}
      />
    ),
  })
  const custom = () => screen.getByRole('textbox', {name: 'Custom title'})

  it('commits typed text on Tab and moves on to the next editable cell', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} editors={textEditor()} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    expect(custom()).toHaveFocus()
    await user.clear(custom())
    await user.keyboard('New{Tab}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe('New')
    await waitFor(() => expect(cell(0, 'status')).toHaveFocus())
    expect(screen.queryByRole('textbox', {name: 'Custom title'})).toBeNull()
  })

  it('commits typed text on Shift+Tab and moves to the previous editable cell', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} editors={textEditor()} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    await user.clear(custom())
    await user.keyboard('Back{Shift>}{Tab}{/Shift}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe('Back')
    // Nothing editable lies before the title: the focus stays on the cell.
    await waitFor(() => expect(cell(0, 'title')).toHaveFocus())
  })

  it('commits typed text on Enter and moves down', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} editors={textEditor()} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    await user.clear(custom())
    await user.keyboard('Entered{Enter}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe('Entered')
    await waitFor(() => expect(cell(1, 'title')).toHaveFocus())
  })

  it('commits on blur by a click outside and leaves the focus where it was put', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} editors={textEditor()} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    await user.clear(custom())
    await user.keyboard('Outside')
    await user.click(cell(2, 'id'))
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe('Outside')
    expect(cell(2, 'id')).toHaveFocus()
  })

  it('does not pull the focus back when the input commits from its own blur', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} editors={textEditor({blurCommits: true})} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    await user.clear(custom())
    await user.keyboard('Own blur')
    await user.click(cell(2, 'id'))
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe('Own blur')
    expect(cell(2, 'id')).toHaveFocus()
  })

  it('cancels on Escape and keeps the focus on the cell', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} editors={textEditor()} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    await user.keyboard('Discarded{Escape}')
    expect(screen.queryByRole('textbox', {name: 'Custom title'})).toBeNull()
    expect(cell(0, 'title')).toHaveFocus()
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('commits a value given to commit and moves where it says', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(
      <Harness
        onCommit={onCommit}
        editors={{
          title: ({commit}) => (
            <button type="button" onClick={() => commit('Given', 'down')}>
              Give
            </button>
          ),
        }}
      />,
    )
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    await user.click(screen.getByRole('button', {name: 'Give'}))
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe('Given')
    await waitFor(() => expect(cell(1, 'title')).toHaveFocus())
  })
})

describe('ending an edit', () => {
  it('Enter commits and moves to the same column in the next row', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Next{Enter}')
    await waitFor(() => expect(cell(1, 'title')).toHaveFocus())
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('Tab commits and moves to the next editable cell, Shift+Tab to the previous', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    cell(0, 'hoursPlanned').focus()
    await user.keyboard('{Enter}3:00{Tab}')
    await waitFor(() => expect(cell(0, 'budget')).toHaveFocus())
    expect(onCommit).toHaveBeenCalledTimes(1)
    await user.keyboard('{Enter}{Shift>}{Tab}{/Shift}')
    await waitFor(() => expect(cell(0, 'hoursPlanned')).toHaveFocus())
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('Tab skips cells that are not editable', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={vi.fn()} />)
    cell(2, 'due').focus()
    await user.keyboard('{Enter}')
    await user.keyboard('{Tab}')
    await waitFor(() => expect(cell(2, 'hoursPlanned')).toHaveFocus())
  })

  it('Escape restores the value and keeps the focus on the cell', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Discarded{Escape}')
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(cell(0, 'title')).toHaveFocus()
    expect(cell(0, 'title')).toHaveTextContent(ROWS[0]!.title)
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('commits on blur and leaves the focus where the user put it', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Blurred')
    await user.click(cell(2, 'id'))
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe('Blurred')
    expect(cell(2, 'id')).toHaveFocus()
  })

  it('does not commit an unchanged value', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}{Enter}')
    await waitFor(() => expect(cell(1, 'title')).toHaveFocus())
    cell(0, 'budget').focus()
    await user.keyboard('{Enter}{Tab}')
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('keeps the editor open for text that does not parse', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    cell(0, 'hoursPlanned').focus()
    await user.keyboard('{Enter}abc{Enter}')
    expect(editor('Edit Planned')).toHaveFocus()
    expect(editor('Edit Planned')).toHaveAttribute('aria-invalid', 'true')
    expect(onCommit).not.toHaveBeenCalled()
  })
})

describe('saving', () => {
  it('shows the new value busy while pending, is not editable, and shows the stored value on success', async () => {
    const user = userEvent.setup()
    const save = deferred()
    render(<Harness onCommit={() => save.promise} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Saved title{Enter}')
    await waitFor(() => expect(cell(0, 'title')).toHaveAttribute('aria-busy', 'true'))
    expect(cell(0, 'title')).toHaveTextContent('Saved title')
    expect(cell(0, 'title')).toHaveTextContent('Saving')
    expect(cell(0, 'title')).not.toHaveAttribute('data-editable')
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    expect(screen.queryByRole('textbox')).toBeNull()
    await act(async () => {
      save.resolve()
      await save.promise
    })
    await waitFor(() => expect(cell(0, 'title')).not.toHaveAttribute('aria-busy'))
    expect(cell(0, 'title')).toHaveTextContent('Saved title')
    expect(cell(0, 'title')).toHaveAttribute('data-editable')
  })

  it('does nothing on Enter in a cell that is being saved, not even opening the row', async () => {
    const user = userEvent.setup()
    const save = deferred()
    const onRowOpen = vi.fn()
    render(<Harness onCommit={() => save.promise} onRowOpen={onRowOpen} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Saved title{Enter}')
    await waitFor(() => expect(cell(0, 'title')).toHaveAttribute('aria-busy', 'true'))
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(onRowOpen).not.toHaveBeenCalled()
    await act(async () => {
      save.resolve()
      await save.promise
    })
    await waitFor(() => expect(cell(0, 'title')).not.toHaveAttribute('aria-busy'))
  })

  it('names the error of a cell with an id that is a valid reference and unique per table', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Harness onCommit={() => Promise.reject(new Error('Title is taken'))} />
        <Harness onCommit={() => Promise.reject(new Error('Title is taken'))} />
      </>,
    )
    const firstCell = Array.from(document.querySelectorAll<HTMLElement>('td[data-column="title"]'))[0]!
    firstCell.focus()
    await user.keyboard('{Enter}Rejected{Enter}')
    await waitFor(() => expect(firstCell).toHaveAttribute('aria-invalid', 'true'))
    const id = firstCell.getAttribute('aria-describedby')!
    expect(id).not.toMatch(/[\s\u0000]/)
    expect(document.querySelectorAll(`[id="${id}"]`)).toHaveLength(1)
    expect(document.getElementById(id)).toHaveTextContent('Title is taken')
  })

  it('shows the value of the rows again when the parent does not take the change', async () => {
    const user = userEvent.setup()
    render(<DataTable<EditableWorkOrder> fields={editableWorkOrderFields} rows={ROWS} getRowId={getWorkOrderId} onCellCommit={() => undefined} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Ignored{Enter}')
    await waitFor(() => expect(cell(0, 'title')).not.toHaveAttribute('aria-busy'))
    expect(cell(0, 'title')).toHaveTextContent(ROWS[0]!.title)
  })

  it('keeps the attempted value in an error state when the save is rejected', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={() => Promise.reject(new Error('Title is taken'))} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Rejected{Enter}')
    await waitFor(() => expect(cell(0, 'title')).toHaveAttribute('aria-invalid', 'true'))
    expect(cell(0, 'title')).toHaveTextContent('Rejected')
    expect(cell(0, 'title')).toHaveAttribute('title', 'Not saved: Title is taken')
    expect(cell(0, 'title')).toHaveAccessibleDescription('Not saved: Title is taken')
    await waitFor(() => expect(cell(0, 'title')).toHaveFocus())
  })

  it('treats a synchronous throw as a rejection', async () => {
    const user = userEvent.setup()
    render(
      <Harness
        onCommit={() => {
          throw new Error('No way')
        }}
      />,
    )
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Thrown{Enter}')
    await waitFor(() => expect(cell(0, 'title')).toHaveAttribute('aria-invalid', 'true'))
    expect(cell(0, 'title')).toHaveAttribute('title', 'Not saved: No way')
  })

  it('reopens with the attempted value on Enter and reverts to the stored value on Escape', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={() => Promise.reject(new Error('Title is taken'))} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Rejected{Enter}')
    await waitFor(() => expect(cell(0, 'title')).toHaveAttribute('aria-invalid', 'true'))
    await waitFor(() => expect(cell(0, 'title')).toHaveFocus())
    await user.keyboard('{Enter}')
    expect(editor('Edit Title')).toHaveValue('Rejected')
    await user.keyboard('{Escape}')
    expect(cell(0, 'title')).not.toHaveAttribute('aria-invalid')
    expect(cell(0, 'title')).toHaveTextContent(ROWS[0]!.title)
    expect(cell(0, 'title')).toHaveFocus()
  })

  it('saves the attempted value again when it is committed unchanged from the error state', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn(() => Promise.reject(new Error('Title is taken')))
    render(<Harness onCommit={onCommit} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Rejected{Enter}')
    await waitFor(() => expect(cell(0, 'title')).toHaveAttribute('aria-invalid', 'true'))
    await waitFor(() => expect(cell(0, 'title')).toHaveFocus())
    await user.keyboard('{Enter}{Enter}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(2))
  })

  it('reverts a rejected value on Escape without opening the editor', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={() => Promise.reject(new Error('Title is taken'))} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Rejected{Enter}')
    await waitFor(() => expect(cell(0, 'title')).toHaveFocus())
    await user.keyboard('{Escape}')
    expect(cell(0, 'title')).not.toHaveAttribute('aria-invalid')
    expect(cell(0, 'title')).toHaveTextContent(ROWS[0]!.title)
  })

  it('shows a rejected boolean toggle with the attempted value', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={() => Promise.reject(new Error('Locked'))} />)
    cell(1, 'urgent').focus()
    expect(cell(1, 'urgent')).not.toHaveTextContent('Yes')
    await user.keyboard(' ')
    await waitFor(() => expect(cell(1, 'urgent')).toHaveAttribute('aria-invalid', 'true'))
    expect(cell(1, 'urgent')).toHaveTextContent('Yes')
  })
})

describe('editing and the rest of the table', () => {
  it('keeps an open editor and its draft through a re-render with new rows', async () => {
    const user = userEvent.setup()
    const props = {fields: editableWorkOrderFields, getRowId: getWorkOrderId, onCellCommit: vi.fn()}
    const {rerender} = render(<DataTable<EditableWorkOrder> {...props} rows={ROWS} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Draft')
    rerender(<DataTable<EditableWorkOrder> {...props} rows={ROWS.map(row => ({...row}))} />)
    expect(editor('Edit Title')).toHaveValue('Draft')
    expect(editor('Edit Title')).toHaveFocus()
  })

  it('edits the right row after sorting', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} sort={[{field: 'budget', direction: 'asc'}]} />)
    const firstId = bodyRows()[0]!.querySelector('td[data-column="id"]')!.textContent
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Sorted{Enter}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].row.id).toBe(firstId)
  })

  it('edits in a grouped table and skips group headers when moving down', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} grouping="status" />)
    const rowsOnly = bodyRows().filter(row => row.dataset.key?.startsWith('row:'))
    const firstCell = rowsOnly[0]!.querySelector<HTMLElement>('td[data-column="title"]')!
    firstCell.focus()
    await user.keyboard('{Enter}Grouped{Enter}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(document.activeElement?.tagName).toBe('TD'))
    expect(document.activeElement).toHaveAttribute('data-column', 'title')
  })

  it('works with a selection column', async () => {
    const user = userEvent.setup()
    render(<Harness onCommit={vi.fn()} selection={[]} onSelectionChange={vi.fn()} />)
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    expect(editor('Edit Title')).toHaveFocus()
  })
})

describe('an open editor and the row it sits in', () => {
  const props = {fields: editableWorkOrderFields, getRowId: getWorkOrderId, onCellCommit: vi.fn()}

  it('keeps the focus and the draft when the row moves to another position', async () => {
    const user = userEvent.setup()
    const rows = makeEditableWorkOrders(4).map((row, index) => ({...row, budget: 100 * (index + 1)}))
    const {rerender} = render(<DataTable<EditableWorkOrder> {...props} rows={rows} sort={[{field: 'budget', direction: 'asc'}]} />)
    const editedId = rows[0]!.id
    cell(0, 'title').focus()
    await user.keyboard('{Enter}Moving')
    // The edited row now has the highest budget and sorts to the end.
    rerender(<DataTable<EditableWorkOrder> {...props} rows={rows.map(row => (row.id === editedId ? {...row, budget: 900} : row))} sort={[{field: 'budget', direction: 'asc'}]} />)
    expect(bodyRows().at(-1)!.querySelector('td[data-column="id"]')).toHaveTextContent(editedId)
    expect(editor('Edit Title')).toHaveFocus()
    expect(editor('Edit Title')).toHaveValue('Moving')
    expect(props.onCellCommit).not.toHaveBeenCalled()
  })

  it('keeps the focus when the row changes its group', async () => {
    const user = userEvent.setup()
    const rows = makeEditableWorkOrders(4)
    const {rerender} = render(<DataTable<EditableWorkOrder> {...props} rows={rows} grouping="status" />)
    const row = bodyRows().find(entry => entry.dataset.key?.startsWith('row:'))!
    const editedId = row.dataset.key!.slice('row:'.length)
    row.querySelector<HTMLElement>('td[data-column="title"]')!.focus()
    await user.keyboard('{Enter}Regrouped')
    const other = rows.find(entry => entry.id === editedId)!.status === 'done' ? 'open' : 'done'
    rerender(<DataTable<EditableWorkOrder> {...props} rows={rows.map(entry => (entry.id === editedId ? {...entry, status: other} : entry))} grouping="status" />)
    expect(editor('Edit Title')).toHaveFocus()
    expect(editor('Edit Title')).toHaveValue('Regrouped')
  })

  it('moves the focus to the neighbouring row when the edited row disappears', async () => {
    const user = userEvent.setup()
    const rows = makeEditableWorkOrders(4)
    const {rerender} = render(<DataTable<EditableWorkOrder> {...props} rows={rows} />)
    cell(1, 'title').focus()
    await user.keyboard('{Enter}Vanishing')
    rerender(<DataTable<EditableWorkOrder> {...props} rows={rows.filter(row => row.id !== rows[1]!.id)} />)
    expect(screen.queryByRole('textbox')).toBeNull()
    await waitFor(() => expect(cell(1, 'title')).toHaveFocus())
    expect(cell(1, 'id')).toHaveTextContent(rows[2]!.id)
  })

  it('moves the focus to the previous row when the last row disappears', async () => {
    const user = userEvent.setup()
    const rows = makeEditableWorkOrders(3)
    const {rerender} = render(<DataTable<EditableWorkOrder> {...props} rows={rows} />)
    cell(2, 'title').focus()
    await user.keyboard('{Enter}Vanishing')
    rerender(<DataTable<EditableWorkOrder> {...props} rows={rows.slice(0, 2)} />)
    await waitFor(() => expect(cell(1, 'title')).toHaveFocus())
  })

  it('leaves the focus alone when the user has moved on before the row disappears', async () => {
    const user = userEvent.setup()
    const rows = makeEditableWorkOrders(4)
    const {rerender} = render(<DataTable<EditableWorkOrder> {...props} rows={rows} />)
    cell(1, 'title').focus()
    await user.keyboard('{Enter}Vanishing')
    await user.click(cell(3, 'id'))
    rerender(<DataTable<EditableWorkOrder> {...props} rows={rows.filter(row => row.id !== rows[1]!.id)} />)
    await waitFor(() => expect(cell(2, 'id')).toHaveFocus())
  })
})

describe('labels', () => {
  it('takes the texts from the German package', async () => {
    const user = userEvent.setup()
    const save = deferred()
    render(
      <UiI18nProvider {...de}>
        <Harness onCommit={() => save.promise} />
      </UiI18nProvider>,
    )
    cell(0, 'title').focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', {name: 'Title bearbeiten'})).toBeInTheDocument()
    await user.keyboard('x{Enter}')
    await waitFor(() => expect(cell(0, 'title')).toHaveTextContent('Wird gespeichert'))
    await act(async () => {
      save.reject(new Error('Nein'))
      await save.promise.catch(() => undefined)
    })
    await waitFor(() => expect(cell(0, 'title')).toHaveAttribute('title', 'Nicht gespeichert: Nein'))
  })
})
