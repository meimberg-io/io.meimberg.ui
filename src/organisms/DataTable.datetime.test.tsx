import {useState} from 'react'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {UiI18nProvider} from '../i18n/context'
import {defineFields} from '../lib/fields'
import {DataTable, type DataTableCellCommitContext} from './DataTable'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

beforeEach(() => {
  isMobile.value = false
})

interface Meeting {
  id: string
  title: string
  starts: string | null
}

const fields = defineFields<Meeting>([
  {id: 'title', label: 'Title', type: 'text', primary: true},
  {id: 'starts', label: 'Starts', type: 'datetime', editable: true},
])

const ROWS: Meeting[] = [
  {id: 'a', title: 'Kick-off', starts: '2026-05-19T22:30:00Z'},
  {id: 'b', title: 'Review', starts: '2026-05-20T12:00:00Z'},
  {id: 'c', title: 'Retro', starts: '2026-05-21T08:00:00Z'},
]

type Commit = (context: DataTableCellCommitContext<Meeting>) => void

function Harness({onCommit = () => {}, grouping = null}: {onCommit?: Commit; grouping?: string | null}) {
  const [rows, setRows] = useState(ROWS)
  return (
    <UiI18nProvider locale="de-DE" timeZone="Europe/Berlin" messages={{dataTable: {editCell: '{field} bearbeiten'}}}>
      <DataTable<Meeting>
        fields={fields}
        rows={rows}
        getRowId={row => row.id}
        grouping={grouping}
        onCellCommit={context => {
          onCommit(context)
          setRows(current => current.map(row => (row.id === context.row.id ? {...row, starts: context.value as string | null} : row)))
        }}
      />
    </UiI18nProvider>
  )
}

const bodyRows = () => Array.from(document.querySelectorAll<HTMLElement>('tbody > tr'))
const cell = (rowIndex: number, columnId: string) => bodyRows()[rowIndex]!.querySelector<HTMLElement>(`td[data-column="${columnId}"]`)!

describe('DataTable with a datetime column', () => {
  it('shows date and time in the zone of the provider', () => {
    render(<Harness />)
    expect(cell(0, 'starts')).toHaveTextContent('20.05.2026, 00:30')
    expect(cell(1, 'starts')).toHaveTextContent('20.05.2026, 14:00')
  })

  it('groups by the day in that zone', () => {
    render(<Harness grouping="starts" />)
    const groupHeader = (key: string) => bodyRows().find(row => row.dataset.key === `group:${key}`)
    expect(groupHeader('2026-05-20')).toHaveTextContent('20.05.2026')
    expect(groupHeader('2026-05-21')).toHaveTextContent('21.05.2026')
    expect(groupHeader('2026-05-19')).toBeUndefined()
  })

  it('edits day and time in the cell: Tab moves from the day to the time, Enter commits the instant', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    cell(1, 'starts').focus()
    await user.keyboard('{Enter}')
    const day = screen.getByRole('button', {name: /^Starts bearbeiten/})
    await waitFor(() => expect(day).toHaveFocus())
    await user.keyboard('{Tab}')
    const time = screen.getByRole('textbox', {name: 'Starts bearbeiten, Time'})
    expect(time).toHaveFocus()
    expect(onCommit).not.toHaveBeenCalled()
    await user.clear(time)
    await user.type(time, '9:15{Enter}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onCommit.mock.calls[0]![0].value).toBe('2026-05-20T07:15:00Z')
    await waitFor(() => expect(cell(1, 'starts')).toHaveTextContent('20.05.2026, 09:15'))
  })

  it('discards the edit on Escape', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<Harness onCommit={onCommit} />)
    cell(1, 'starts').focus()
    await user.keyboard('{Enter}{Tab}')
    await user.keyboard('{Backspace}{Backspace}{Escape}')
    expect(onCommit).not.toHaveBeenCalled()
    expect(cell(1, 'starts')).toHaveTextContent('20.05.2026, 14:00')
  })
})
