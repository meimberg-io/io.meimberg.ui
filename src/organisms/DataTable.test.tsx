import {useState} from 'react'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {de} from '../i18n/de'
import {UiI18nProvider} from '../i18n/context'
import {defineFields} from '../lib/fields'
import {DataTable, type DataTableProps} from './DataTable'
import {
  getWorkOrderId,
  makeServerExample,
  makeWorkOrder,
  makeWorkOrders,
  reportWorkOrderFields,
  STORY_TODAY,
  workOrderFields,
  type WorkOrder,
} from '../internal/data-table/story-data'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

beforeEach(() => {
  isMobile.value = false
})
afterEach(() => {
  vi.restoreAllMocks()
})

function order(id: string, overrides: Partial<WorkOrder> = {}): WorkOrder {
  return {...makeWorkOrder(0), id, title: `Order ${id}`, ...overrides}
}

const rows: WorkOrder[] = [
  order('A', {status: 'done', budget: 300, due: '2026-03-01', hoursPlanned: 60, hoursBooked: 30, utilisation: 0.5}),
  order('B', {status: 'open', budget: 100, due: null, hoursPlanned: 120, hoursBooked: 0, utilisation: 0}),
  order('C', {status: 'done', budget: 200, due: '2026-01-15', hoursPlanned: 90, hoursBooked: 99, utilisation: 1.1}),
  order('D', {status: 'active', budget: 400, due: '2026-02-10', hoursPlanned: 30, hoursBooked: 30, utilisation: 1}),
]

function Table(props: Partial<DataTableProps<WorkOrder>>) {
  return <DataTable<WorkOrder> fields={workOrderFields} rows={rows} getRowId={getWorkOrderId} {...props} />
}

const bodyRows = () => Array.from(document.querySelectorAll<HTMLElement>('tbody > tr'))
const rowIds = () => bodyRows().map(row => within(row).queryAllByRole('cell')[0]?.textContent)
const isGroupRow = (row: HTMLElement) => row.dataset.key?.startsWith('group:') === true
const header = (name: string) => screen.getByRole('columnheader', {name: new RegExp(`^${name}`)})

describe('cells by field type', () => {
  const fields = defineFields<Record<string, unknown>>([
    {id: 'name', label: 'Name', type: 'text', primary: true},
    {id: 'count', label: 'Count', type: 'number', decimals: 1, unit: 'pcs'},
    {id: 'price', label: 'Price', type: 'currency', currency: 'EUR'},
    {id: 'share', label: 'Share', type: 'percent', decimals: 1},
    {id: 'time', label: 'Time', type: 'duration'},
    {id: 'day', label: 'Day', type: 'date'},
    {id: 'month', label: 'Month', type: 'month'},
    {id: 'clock', label: 'Clock', type: 'time'},
    {id: 'span', label: 'Span', type: 'dateRange'},
    {id: 'state', label: 'State', type: 'select', options: [{value: 'ok', label: 'Okay', tone: 'success'}]},
    {id: 'tags', label: 'Tags', type: 'multiSelect', options: [{value: 'a', label: 'Alpha'}, {value: 'b', label: 'Beta'}]},
    {id: 'ref', label: 'Ref', type: 'reference'},
    {id: 'who', label: 'Who', type: 'person'},
    {id: 'flag', label: 'Flag', type: 'boolean'},
    {id: 'gone', label: 'Gone', type: 'number'},
  ])
  const row = {
    id: 'r1',
    name: 'First',
    count: 1234.5,
    price: 1234.5,
    share: 0.256,
    time: 90,
    day: '2026-05-19',
    month: '2026-05',
    clock: '14:30',
    span: {from: '2026-05-01', to: '2026-05-19'},
    state: 'ok',
    tags: ['a', 'b'],
    ref: {id: 'x', label: 'Project X'},
    who: {id: 'p', label: 'Ada Example'},
    flag: true,
    gone: null,
  }
  const renderRow = (locale?: boolean) => {
    const table = (
      <DataTable fields={fields} rows={[row]} getRowId={r => String(r.id)} />
    )
    render(locale ? <UiI18nProvider {...de}>{table}</UiI18nProvider> : table)
    return within(bodyRows()[0]!).getAllByRole('cell').map(cell => cell.textContent)
  }

  it('formats every type with the English locale', () => {
    expect(renderRow()).toEqual([
      'First',
      '1,234.5 pcs',
      '€1,234.50',
      '25.6%',
      '1:30',
      '05/19/2026',
      'May 2026',
      '02:30 PM',
      '05/01/2026 – 05/19/2026',
      'Okay',
      'AlphaBeta',
      'Project X',
      'Ada Example',
      'Yes',
      '–',
    ])
  })

  it('formats every type with the German locale', () => {
    expect(renderRow(true)).toEqual([
      'First',
      '1.234,5 pcs',
      '1.234,50\u00a0€',
      '25,6\u00a0%',
      '1:30',
      '19.05.2026',
      'Mai 2026',
      '14:30',
      '01.05.2026 – 19.05.2026',
      'Okay',
      'AlphaBeta',
      'Project X',
      'Ada Example',
      'Ja',
      '–',
    ])
  })

  it('right-aligns numbers with tabular figures and tones them by threshold', () => {
    render(<Table rows={[rows[0]!, rows[2]!]} />)
    const cells = within(bodyRows()[1]!).getAllByRole('cell')
    const utilisation = cells[cells.length - 1]!
    expect(utilisation.className).toContain('text-right')
    expect(utilisation.firstElementChild).toHaveClass('tabular-nums', 'text-destructive-text')
    const first = within(bodyRows()[0]!).getAllByRole('cell')
    expect(first[first.length - 1]!.firstElementChild).toHaveClass('text-warning-text')
  })

  it('shows the placeholder for a missing value and lets `cells` override a field', () => {
    render(<Table rows={[rows[1]!]} cells={{title: ({row, value}) => <em>{`${row.id}:${String(value)}`}</em>}} />)
    const cells = within(bodyRows()[0]!).getAllByRole('cell')
    expect(cells[1]).toHaveTextContent('B:Order B')
    expect(cells[4]).toHaveTextContent('–')
  })

  it('renders the primary field as a button when rows can be opened', async () => {
    const onRowOpen = vi.fn()
    render(<Table onRowOpen={onRowOpen} />)
    await userEvent.click(screen.getByRole('button', {name: 'Order A'}))
    expect(onRowOpen).toHaveBeenCalledWith(rows[0])
  })

  it('applies a view option for the duration display', () => {
    render(<Table rows={[rows[0]!]} durationDisplay="decimal" columns={['hoursPlanned']} />)
    expect(within(bodyRows()[0]!).getByRole('cell')).toHaveTextContent('1.00')
  })
})

describe('sorting', () => {
  it('cycles ascending, descending, none on a header click', async () => {
    const user = userEvent.setup()
    render(<Table />)
    expect(rowIds()).toEqual(['A', 'B', 'C', 'D'])
    expect(header('Budget')).toHaveAttribute('aria-sort', 'none')
    await user.click(within(header('Budget')).getByRole('button'))
    expect(rowIds()).toEqual(['B', 'C', 'A', 'D'])
    expect(header('Budget')).toHaveAttribute('aria-sort', 'ascending')
    await user.click(within(header('Budget')).getByRole('button'))
    expect(rowIds()).toEqual(['D', 'A', 'C', 'B'])
    expect(header('Budget')).toHaveAttribute('aria-sort', 'descending')
    await user.click(within(header('Budget')).getByRole('button'))
    expect(rowIds()).toEqual(['A', 'B', 'C', 'D'])
    expect(header('Budget')).toHaveAttribute('aria-sort', 'none')
  })

  it('puts missing values last in both directions', async () => {
    const user = userEvent.setup()
    render(<Table />)
    await user.click(within(header('Due')).getByRole('button'))
    expect(rowIds()).toEqual(['C', 'D', 'A', 'B'])
    await user.click(within(header('Due')).getByRole('button'))
    expect(rowIds()).toEqual(['A', 'D', 'C', 'B'])
  })

  it('adds a secondary sort with Shift+click and shows the order numbers', async () => {
    const user = userEvent.setup()
    render(<Table />)
    await user.click(within(header('Status')).getByRole('button'))
    await user.keyboard('{Shift>}')
    await user.click(within(header('Budget')).getByRole('button'))
    await user.keyboard('{/Shift}')
    expect(rowIds()).toEqual(['B', 'D', 'C', 'A'])
    expect(within(header('Status')).getByText('1')).toBeInTheDocument()
    expect(within(header('Budget')).getByText('2')).toBeInTheDocument()
    expect(header('Status')).toHaveAttribute('aria-sort', 'ascending')
    expect(header('Budget')).toHaveAttribute('aria-sort', 'ascending')
  })

  it('sorts select fields by option order, not alphabetically', async () => {
    const user = userEvent.setup()
    render(<Table />)
    await user.click(within(header('Status')).getByRole('button'))
    expect(rowIds()).toEqual(['B', 'D', 'A', 'C'])
  })

  it('sorts text with the locale collator', async () => {
    const user = userEvent.setup()
    const names = [order('1', {title: 'zebra'}), order('2', {title: 'Ärger'}), order('3', {title: 'apple'})]
    render(
      <UiI18nProvider locale="de-DE">
        <Table rows={names} />
      </UiI18nProvider>,
    )
    await user.click(within(header('Title')).getByRole('button'))
    expect(rowIds()).toEqual(['3', '2', '1'])
  })

  it('does not offer sorting on a field with sortable: false', () => {
    const fields = workOrderFields.map(field => (field.id === 'budget' ? {...field, sortable: false} : field))
    render(<Table fields={fields} />)
    expect(within(header('Budget')).queryByRole('button')).toBeNull()
    expect(header('Budget')).not.toHaveAttribute('aria-sort')
  })

  it('works controlled: the value decides, the callback reports', async () => {
    const user = userEvent.setup()
    const onSortChange = vi.fn()
    const {rerender} = render(<Table sort={[{field: 'budget', direction: 'desc'}]} onSortChange={onSortChange} />)
    expect(rowIds()).toEqual(['D', 'A', 'C', 'B'])
    await user.click(within(header('Budget')).getByRole('button'))
    expect(onSortChange).toHaveBeenCalledWith([])
    expect(rowIds()).toEqual(['D', 'A', 'C', 'B'])
    rerender(<Table sort={[]} onSortChange={onSortChange} />)
    expect(rowIds()).toEqual(['A', 'B', 'C', 'D'])
  })

  it('works uncontrolled and still reports', async () => {
    const user = userEvent.setup()
    const onSortChange = vi.fn()
    render(<Table onSortChange={onSortChange} />)
    await user.click(within(header('Budget')).getByRole('button'))
    expect(onSortChange).toHaveBeenLastCalledWith([{field: 'budget', direction: 'asc'}])
    expect(rowIds()).toEqual(['B', 'C', 'A', 'D'])
  })
})

describe('selection', () => {
  function Selectable(props: Partial<DataTableProps<WorkOrder>> & {initial?: string[]}) {
    const [selection, setSelection] = useState<string[]>(props.initial ?? [])
    return <Table {...props} selection={selection} onSelectionChange={setSelection} />
  }
  const checkboxes = () => screen.getAllByRole('checkbox')

  it('has no selection column without selection props', () => {
    render(<Table />)
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
  })

  it('shows the header as unchecked, indeterminate and checked', async () => {
    const user = userEvent.setup()
    render(<Selectable />)
    const all = () => screen.getByRole('checkbox', {name: 'Select all rows'})
    expect(all()).toHaveAttribute('aria-checked', 'false')
    await user.click(screen.getAllByRole('checkbox', {name: 'Select row'})[0]!)
    expect(all()).toHaveAttribute('aria-checked', 'mixed')
    await user.click(all())
    expect(all()).toHaveAttribute('aria-checked', 'true')
    expect(bodyRows().every(row => row.getAttribute('aria-selected') === 'true')).toBe(true)
    await user.click(all())
    expect(all()).toHaveAttribute('aria-checked', 'false')
  })

  it('selects every row with select all, collapsed groups included, and reflects them in the header', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    render(<Table grouping="status" collapsedGroups={['done']} selection={['B']} onSelectionChange={onSelectionChange} />)
    const all = screen.getByRole('checkbox', {name: 'Select all rows'})
    // B is one of four rows: the header shows a part, not everything.
    expect(all).toHaveAttribute('aria-checked', 'mixed')
    await user.click(all)
    expect([...onSelectionChange.mock.calls.at(-1)![0]].sort()).toEqual(['A', 'B', 'C', 'D'])
  })

  it('shows the header as checked only when the rows of collapsed groups are selected too', () => {
    const {rerender} = render(<Table grouping="status" collapsedGroups={['done']} selection={['B', 'D']} onSelectionChange={() => {}} />)
    expect(screen.getByRole('checkbox', {name: 'Select all rows'})).toHaveAttribute('aria-checked', 'mixed')
    rerender(<Table grouping="status" collapsedGroups={['done']} selection={['A', 'B', 'C', 'D']} onSelectionChange={() => {}} />)
    expect(screen.getByRole('checkbox', {name: 'Select all rows'})).toHaveAttribute('aria-checked', 'true')
  })

  it('selects a range with Shift+click', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    function Spy() {
      const [selection, setSelection] = useState<string[]>([])
      return (
        <Table
          selection={selection}
          onSelectionChange={ids => {
            onSelectionChange(ids)
            setSelection(ids)
          }}
        />
      )
    }
    render(<Spy />)
    const rowBoxes = () => screen.getAllByRole('checkbox', {name: 'Select row'})
    await user.click(rowBoxes()[0]!)
    await user.keyboard('{Shift>}')
    await user.click(rowBoxes()[2]!)
    await user.keyboard('{/Shift}')
    expect(onSelectionChange).toHaveBeenLastCalledWith(['A', 'B', 'C'])
  })

  it('selects the rows of a group with the group checkbox', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    render(<Table grouping="status" onSelectionChange={onSelectionChange} />)
    const groupRow = bodyRows().find(row => within(row).queryByRole('checkbox', {name: 'Select group'}))!
    await user.click(within(groupRow).getByRole('checkbox', {name: 'Select group'}))
    expect(onSelectionChange).toHaveBeenLastCalledWith(expect.arrayContaining(['B']))
    expect(onSelectionChange.mock.calls[0]![0]).toHaveLength(1)
  })

  it('toggles the focused row with Space and sets aria-selected', async () => {
    const user = userEvent.setup()
    render(<Selectable />)
    bodyRows()[1]!.focus()
    await user.keyboard(' ')
    expect(bodyRows()[1]).toHaveAttribute('aria-selected', 'true')
    expect(bodyRows()[0]).toHaveAttribute('aria-selected', 'false')
    await user.keyboard(' ')
    expect(bodyRows()[1]).toHaveAttribute('aria-selected', 'false')
  })

  it('works uncontrolled when only the callback is given', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    render(<Table onSelectionChange={onSelectionChange} />)
    await user.click(screen.getAllByRole('checkbox', {name: 'Select row'})[3]!)
    expect(onSelectionChange).toHaveBeenCalledWith(['D'])
    expect(bodyRows()[3]).toHaveAttribute('aria-selected', 'true')
  })

  it('works controlled: the value decides', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    render(<Table selection={['A']} onSelectionChange={onSelectionChange} />)
    expect(bodyRows()[0]).toHaveAttribute('aria-selected', 'true')
    await user.click(checkboxes()[2]!)
    expect(onSelectionChange).toHaveBeenCalledWith(['A', 'B'])
    expect(bodyRows()[1]).toHaveAttribute('aria-selected', 'false')
  })
})

describe('grouping and totals', () => {
  it('orders groups by option order, counts rows and sums the aggregate fields', () => {
    render(<Table grouping="status" />)
    const groupRows = bodyRows().filter(row => isGroupRow(row))
    expect(groupRows.map(row => within(row).getByText(/^Open|^Done|^In progress/).textContent)).toEqual(['Open', 'In progress', 'Done'])
    const done = groupRows[2]!
    expect(within(done).getByText('2')).toBeInTheDocument()
    expect(done).toHaveTextContent('€500.00')
    expect(done).toHaveTextContent('2 hr 30 min')
  })

  // The column of the grouping field is hidden by default; the test sorts through its header, so it keeps the column.
  it('follows the sort direction of the grouping field', async () => {
    const user = userEvent.setup()
    render(<Table grouping="status" hideGroupedColumn={false} />)
    await user.click(within(header('Status')).getByRole('button'))
    await user.click(within(header('Status')).getByRole('button'))
    const labels = bodyRows().filter(row => isGroupRow(row)).map(row => row.textContent)
    expect(labels[0]).toContain('Done')
    expect(labels[2]).toContain('Open')
  })

  it('collapses a group and reports it', async () => {
    const user = userEvent.setup()
    const onCollapsedGroupsChange = vi.fn()
    render(<Table grouping="status" onCollapsedGroupsChange={onCollapsedGroupsChange} />)
    expect(bodyRows()).toHaveLength(3 + 4)
    await user.click(screen.getAllByRole('button', {name: 'Collapse group'})[2]!)
    expect(onCollapsedGroupsChange).toHaveBeenCalledWith(['done'])
    expect(bodyRows()).toHaveLength(3 + 2)
    expect(screen.getByRole('button', {name: 'Expand group'})).toHaveAttribute('aria-expanded', 'false')
    expect(bodyRows().filter(isGroupRow).map(row => row.dataset.state)).toEqual(['expanded', 'expanded', 'collapsed'])
  })

  it('takes collapsed groups from the prop when controlled', () => {
    render(<Table grouping="status" collapsedGroups={['done', 'open']} onCollapsedGroupsChange={() => {}} />)
    expect(bodyRows()).toHaveLength(3 + 1)
  })

  it('renders a custom group label', () => {
    render(<Table grouping="status" groupLabel={({key, rows: inGroup}) => `${key.toUpperCase()} (${inGroup.length})`} />)
    expect(screen.getByText('DONE (2)')).toBeInTheDocument()
  })

  it('keeps one column header while grouped', () => {
    render(<Table grouping="status" />)
    expect(screen.getAllByRole('columnheader').filter(h => h.textContent?.startsWith('Title'))).toHaveLength(1)
  })

  it('shows the totals row with the count and the sums of all rows', () => {
    render(<Table grouping="status" collapsedGroups={['done']} onCollapsedGroupsChange={() => {}} />)
    const footer = screen.getAllByRole('row').at(-1)!
    expect(footer).toHaveTextContent('Total')
    expect(footer).toHaveTextContent('4 rows')
    expect(footer).toHaveTextContent('€1,000.00')
  })

  it('shows the sum of the first field column next to the label in group headers and the footer', () => {
    render(<Table grouping="status" columns={['budget', 'hoursPlanned', 'title']} />)
    const footer = screen.getAllByRole('row').at(-1)!
    const firstCell = footer.querySelector('td')!
    expect(firstCell).toHaveTextContent('Total')
    expect(firstCell).toHaveTextContent('4 rows')
    expect(firstCell).toHaveTextContent('€1,000.00')
    const doneHeader = bodyRows().find(row => row.dataset.key === 'group:done')!
    const doneCell = doneHeader.querySelector('td')!
    expect(doneCell).toHaveTextContent('Done')
    expect(doneCell).toHaveTextContent('€500.00')
  })

  it('counts one row in the singular', () => {
    render(<Table rows={[rows[0]!]} grouping="status" />)
    const footer = screen.getAllByRole('row').at(-1)!
    expect(footer).toHaveTextContent('1 row')
    expect(footer).not.toHaveTextContent('1 rows')
    expect(bodyRows()[0]).toHaveTextContent('1 row')
  })

  it('counts one row in the singular in German', () => {
    render(
      <UiI18nProvider {...de}>
        <Table rows={[rows[0]!]} />
      </UiI18nProvider>,
    )
    expect(screen.getAllByRole('row').at(-1)).toHaveTextContent('1 Zeile')
  })

  it('hides the footer with showFooter false and shows it without aggregates when asked', () => {
    const {rerender} = render(<Table showFooter={false} />)
    expect(screen.queryByText('Total')).toBeNull()
    rerender(<Table columns={['title']} showFooter />)
    expect(screen.getByText('4 rows')).toBeInTheDocument()
  })
})

describe('server mode', () => {
  const server = makeServerExample(rows)

  it('takes counts and sums from the server', () => {
    const groups = server.groups.map(group => ({...group, count: group.count + 100}))
    render(<Table mode="server" rows={server.rows} grouping="status" groups={groups} totals={{count: 999, aggregates: {budget: 123456}}} />)
    const groupRows = bodyRows().filter(row => isGroupRow(row))
    expect(groupRows).toHaveLength(3)
    expect(groupRows[0]).toHaveTextContent('101')
    const footer = screen.getAllByRole('row').at(-1)!
    expect(footer).toHaveTextContent('999 rows')
    expect(footer).toHaveTextContent('€123,456.00')
  })

  it('keeps the order of the rows it is given inside a group', () => {
    const done = [rows[2]!, rows[0]!]
    render(<Table mode="server" rows={done} grouping="status" groups={[{key: 'done', label: 'Done', count: 2}]} />)
    expect(rowIds().filter(id => id !== undefined && id.length === 1)).toEqual(['C', 'A'])
  })

  it('does not sort the rows itself but reports the sort', async () => {
    const user = userEvent.setup()
    const onSortChange = vi.fn()
    const unsorted = [rows[0]!, rows[1]!, rows[3]!]
    render(<Table mode="server" rows={unsorted} onSortChange={onSortChange} />)
    await user.click(within(header('Budget')).getByRole('button'))
    expect(onSortChange).toHaveBeenCalledWith([{field: 'budget', direction: 'asc'}])
    expect(rowIds()).toEqual(['A', 'B', 'D'])
  })

  // The rows are one page of the answer: only the groups with rows on it get a header, unless a group asks for it.
  it('shows the headers of the groups with loaded rows in the given order, and of a group marked always', () => {
    const groups = [
      {key: 'done', label: 'Finished', count: 5},
      {key: 'active', label: 'Running', count: 3},
      {key: 'open', label: 'Not started', count: 1},
    ]
    const {rerender} = render(<Table mode="server" rows={[rows[1]!]} grouping="status" groups={groups} />)
    const labels = () => bodyRows().filter(row => isGroupRow(row)).map(row => row.textContent)
    expect(labels()).toHaveLength(1)
    expect(labels()[0]).toContain('Not started')

    rerender(<Table mode="server" rows={[rows[1]!]} grouping="status" groups={groups.map(group => (group.key === 'done' ? {...group, always: true} : group))} />)
    expect(labels()).toHaveLength(2)
    expect(labels()[0]).toContain('Finished')
    expect(labels()[1]).toContain('Not started')
  })
})

describe('columns, pinning and resizing', () => {
  it('shows the visible columns in the given order', () => {
    render(<Table columns={['budget', 'title']} />)
    expect(screen.getAllByRole('columnheader').map(h => h.textContent)).toEqual(['Budget', 'Title'])
  })

  it('pins columns with sticky offsets after the selection column', () => {
    render(<Table pinned={['title', 'id']} selection={[]} onSelectionChange={() => {}} rowActions={() => ({menu: [{id: 'x', label: 'X'}]})} />)
    const heads = screen.getAllByRole('columnheader')
    const byName = (name: string) => heads.find(h => h.getAttribute('data-column') === name)!
    expect(byName('__select').style.left).toBe('0px')
    expect(byName('title').style.left).toBe('40px')
    expect(byName('id').style.left).toBe(`${40 + 280}px`)
    expect(byName('title').style.position).toBe('sticky')
    expect(byName('__actions').style.right).toBe('0px')
    expect(heads.map(h => h.getAttribute('data-column')).slice(0, 3)).toEqual(['__select', 'title', 'id'])
    expect(byName('status').style.position).toBe('')
  })

  it('uses the width of the field and the sizes prop', () => {
    const {container} = render(<Table columns={['title', 'budget']} columnSizes={{budget: 200}} />)
    const widths = Array.from(container.querySelectorAll('col')).map(col => col.style.width)
    // The last column is the filler: it has no width and takes what the others leave.
    expect(widths).toEqual(['280px', '200px', ''])
  })

  it('ends with a filler column that is hidden from assistive technology', () => {
    const {container} = render(<Table columns={['title', 'budget']} rowActions={() => ({menu: [{id: 'x', label: 'X'}]})} />)
    const heads = Array.from(container.querySelectorAll('thead th'))
    // The filler sits before the pinned actions column, so the actions stay at the right edge.
    expect(heads.map(head => head.getAttribute('data-column'))).toEqual(['title', 'budget', null, '__actions'])
    expect(heads[2]).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getAllByRole('columnheader')).toHaveLength(3)
    expect(container.querySelector('table')).toHaveAttribute('aria-colcount', '3')
    const widths = Array.from(container.querySelectorAll('col')).map(col => col.style.width)
    expect(widths).toEqual(['280px', '128px', '', '80px'])
    expect(bodyRows()[0]!.querySelectorAll('td')).toHaveLength(4)
  })

  it('gives the resize handle its minimum and maximum', () => {
    render(<Table columns={['budget']} onColumnSizeChange={() => {}} />)
    const handle = screen.getByRole('separator', {name: 'Resize column Budget'})
    expect(handle).toHaveAttribute('aria-valuemin', '64')
    expect(handle).toHaveAttribute('aria-valuemax', '1200')
  })

  it('does not grow a column beyond the maximum', async () => {
    const user = userEvent.setup()
    const onColumnSizeChange = vi.fn()
    render(<Table columns={['budget']} columnSizes={{budget: 1196}} onColumnSizeChange={onColumnSizeChange} />)
    screen.getByRole('separator', {name: 'Resize column Budget'}).focus()
    await user.keyboard('{ArrowRight}')
    expect(onColumnSizeChange).toHaveBeenLastCalledWith({budget: 1200})
  })

  it('resizes a column with the arrow keys, 16 px per step, down to the minimum width', async () => {
    const user = userEvent.setup()
    const onColumnSizeChange = vi.fn()
    const fields = workOrderFields.map(field => (field.id === 'budget' ? {...field, minWidth: 100} : field))
    render(<Table fields={fields} onColumnSizeChange={onColumnSizeChange} />)
    const handle = screen.getByRole('separator', {name: 'Resize column Budget'})
    handle.focus()
    await user.keyboard('{ArrowRight}')
    expect(onColumnSizeChange).toHaveBeenLastCalledWith({budget: 144})
    await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}')
    expect(onColumnSizeChange).toHaveBeenLastCalledWith({budget: 100})
    expect(handle).toHaveAttribute('aria-valuenow', '100')
  })

  it('resizes by dragging the handle', () => {
    const onColumnSizeChange = vi.fn()
    render(<Table onColumnSizeChange={onColumnSizeChange} />)
    const handle = screen.getByRole('separator', {name: 'Resize column Budget'})
    fireEvent.pointerDown(handle, {clientX: 100, pointerId: 1})
    fireEvent.pointerMove(handle, {clientX: 120, pointerId: 1})
    fireEvent.pointerMove(handle, {clientX: 150, pointerId: 1})
    expect(handle).toHaveAttribute('aria-valuenow', '178')
    expect(onColumnSizeChange).not.toHaveBeenCalled()
    fireEvent.pointerUp(handle, {pointerId: 1})
    expect(onColumnSizeChange).toHaveBeenLastCalledWith({budget: 178})
    fireEvent.pointerMove(handle, {clientX: 400, pointerId: 1})
    expect(onColumnSizeChange).toHaveBeenCalledTimes(1)
  })

  it('reports nothing when a drag ends where it began', () => {
    const onColumnSizeChange = vi.fn()
    render(<Table onColumnSizeChange={onColumnSizeChange} />)
    const handle = screen.getByRole('separator', {name: 'Resize column Budget'})
    fireEvent.pointerDown(handle, {clientX: 100, pointerId: 1})
    fireEvent.pointerUp(handle, {pointerId: 1})
    expect(onColumnSizeChange).not.toHaveBeenCalled()
  })

  it('has no resize handles without onColumnSizeChange', () => {
    render(<Table columnSizes={{budget: 200}} />)
    expect(screen.queryByRole('separator')).toBeNull()
  })

  it('works controlled for the sizes', async () => {
    const user = userEvent.setup()
    const {container} = render(<Table columnSizes={{budget: 200}} onColumnSizeChange={() => {}} columns={['budget']} />)
    screen.getByRole('separator').focus()
    await user.keyboard('{ArrowRight}')
    expect(container.querySelector('col')!.style.width).toBe('200px')
  })

  it('works uncontrolled for the sizes', async () => {
    const user = userEvent.setup()
    const {container} = render(<Table onColumnSizeChange={() => {}} columns={['budget']} />)
    screen.getByRole('separator').focus()
    await user.keyboard('{ArrowRight}')
    expect(container.querySelector('col')!.style.width).toBe('144px')
  })
})

describe('accessible name and attributes', () => {
  it('names the table and its scroll area, a group rather than a landmark, with aria-label and passes data attributes to the frame', () => {
    const {container} = render(<Table aria-label="Work orders" data-testid="orders" onCellCommit={() => {}} />)
    expect(screen.getByRole('group', {name: 'Work orders'})).toBeInTheDocument()
    expect(screen.queryByRole('region')).toBeNull()
    expect(screen.getByRole('grid', {name: 'Work orders'})).toBeInTheDocument()
    expect(container.querySelector('[data-slot="data-table"]')).toHaveAttribute('data-testid', 'orders')
  })

  it('names the table by aria-labelledby, which wins over aria-label', () => {
    render(
      <>
        <h2 id="title">Open work orders</h2>
        <Table aria-labelledby="title" aria-label="Ignored" />
      </>,
    )
    expect(screen.getByRole('group', {name: 'Open work orders'})).toBeInTheDocument()
    expect(screen.getByRole('table', {name: 'Open work orders'})).toBeInTheDocument()
  })

  it('falls back to the region label', () => {
    render(<Table />)
    expect(screen.getByRole('group', {name: 'Data table'})).toBeInTheDocument()
    expect(screen.getByRole('table', {name: 'Data table'})).toBeInTheDocument()
  })

  it('names and marks the card list on narrow screens only when asked to', () => {
    isMobile.value = true
    const {container, rerender} = render(<Table aria-label="Work orders" data-testid="orders" />)
    expect(screen.getByRole('group', {name: 'Work orders'})).toHaveAttribute('data-testid', 'orders')
    rerender(<Table />)
    expect(container.querySelector('[role="group"]')).toBeNull()
  })
})

describe('context menu', () => {
  const actions = (row: WorkOrder) => ({
    primary: {id: 'open', label: `Open ${row.id}`, run: vi.fn()},
    menu: [
      {id: 'edit', label: 'Edit', run: vi.fn()},
      {id: 'hidden', label: 'Hidden', hidden: true},
      {id: 'delete', label: 'Delete', tone: 'destructive' as const, run: vi.fn()},
    ],
  })

  it('opens the actions of the row on a right click, the primary action first', async () => {
    const user = userEvent.setup()
    render(<Table rowActions={actions} />)
    await user.pointer({keys: '[MouseRight]', target: bodyRows()[1]!})
    const menu = await screen.findByRole('menu', {name: 'More actions'})
    expect(within(menu).getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Open B', 'Edit', 'Delete'])
  })

  it('runs the chosen action', async () => {
    const user = userEvent.setup()
    const run = vi.fn()
    render(<Table rowActions={() => ({menu: [{id: 'edit', label: 'Edit', run}]})} />)
    await user.pointer({keys: '[MouseRight]', target: bodyRows()[0]!})
    await user.click(await screen.findByRole('menuitem', {name: 'Edit'}))
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('opens from the keyboard with the context menu key and with Shift+F10', async () => {
    const user = userEvent.setup()
    render(<Table rowActions={actions} />)
    bodyRows()[0]!.focus()
    await user.keyboard('{ContextMenu}')
    expect(await screen.findByRole('menu')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(bodyRows()[0]).toHaveFocus()
    await user.keyboard('{Shift>}{F10}{/Shift}')
    expect(await screen.findByRole('menu')).toBeInTheDocument()
  })

  it('leaves the browser menu to rows without actions', () => {
    render(<Table rowActions={row => (row.id === 'B' ? {} : {menu: [{id: 'x', label: 'X'}]})} />)
    expect(fireEvent.contextMenu(bodyRows()[1]!)).toBe(true)
    expect(screen.queryByRole('menu')).toBeNull()
    expect(fireEvent.contextMenu(bodyRows()[0]!)).toBe(false)
  })

  it('has no context menu without row actions', () => {
    render(<Table />)
    expect(fireEvent.contextMenu(bodyRows()[0]!)).toBe(true)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('shows the same items as the row menu', async () => {
    const user = userEvent.setup()
    render(<Table rowActions={() => ({menu: [{id: 'edit', label: 'Edit', shortcut: 'e'}, {id: 'archive', label: 'Archive', disabled: 'Not now'}]})} />)
    await user.click(within(bodyRows()[0]!).getByRole('button', {name: 'More actions'}))
    const dropdown = (await screen.findAllByRole('menuitem')).map(item => item.textContent)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    await user.pointer({keys: '[MouseRight]', target: bodyRows()[0]!})
    const context = (await screen.findAllByRole('menuitem')).map(item => item.textContent)
    expect(context).toEqual(dropdown)
  })
})

describe('row actions', () => {
  it('renders the primary action as an icon button and the rest in a menu', async () => {
    const user = userEvent.setup()
    const run = vi.fn()
    render(
      <Table
        rowActions={row => ({
          primary: {id: 'open', label: `Open ${row.id}`, icon: () => <svg data-testid="icon" />, run},
          menu: [{id: 'delete', label: 'Delete', tone: 'destructive', run}],
        })}
      />,
    )
    const first = bodyRows()[0]!
    await user.click(within(first).getByRole('button', {name: 'Open A'}))
    expect(run).toHaveBeenCalledTimes(1)
    await user.click(within(first).getByRole('button', {name: 'More actions'}))
    await user.click(await screen.findByRole('menuitem', {name: 'Delete'}))
    expect(run).toHaveBeenCalledTimes(2)
  })

  it('reveals the primary action on hover and focus', () => {
    render(<Table rowActions={() => ({primary: {id: 'open', label: 'Open', icon: () => <svg />}})} />)
    const button = within(bodyRows()[0]!).getByRole('button', {name: 'Open'})
    expect(button.parentElement).toHaveClass('hover-reveal')
    expect(bodyRows()[0]).toHaveClass('group')
  })

  it('keeps the actions of rows other than the focused one out of the tab order', () => {
    render(<Table rowActions={() => ({menu: [{id: 'x', label: 'X'}]})} />)
    const menus = screen.getAllByRole('button', {name: 'More actions'})
    expect(menus[0]).toHaveAttribute('tabindex', '0')
    expect(menus[1]).toHaveAttribute('tabindex', '-1')
  })
})

describe('keyboard', () => {
  it('is one tab stop on the body, moved by the arrow keys', async () => {
    const user = userEvent.setup()
    render(<Table />)
    expect(bodyRows().map(row => row.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1'])
    bodyRows()[0]!.focus()
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(bodyRows()[2]).toHaveFocus()
    expect(bodyRows().map(row => row.getAttribute('tabindex'))).toEqual(['-1', '-1', '0', '-1'])
    await user.keyboard('{End}')
    expect(bodyRows()[3]).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(bodyRows()[3]).toHaveFocus()
    await user.keyboard('{Home}')
    expect(bodyRows()[0]).toHaveFocus()
    await user.keyboard('{ArrowUp}')
    expect(bodyRows()[0]).toHaveFocus()
  })

  it('opens the focused row with Enter', async () => {
    const user = userEvent.setup()
    const onRowOpen = vi.fn()
    render(<Table onRowOpen={onRowOpen} />)
    bodyRows()[1]!.focus()
    await user.keyboard('{Enter}')
    expect(onRowOpen).toHaveBeenCalledWith(rows[1])
  })

  it('collapses and expands a group header with Enter', async () => {
    const user = userEvent.setup()
    render(<Table grouping="status" />)
    bodyRows()[0]!.focus()
    await user.keyboard('{Enter}')
    expect(bodyRows()).toHaveLength(3 + 3)
    await user.keyboard('{Enter}')
    expect(bodyRows()).toHaveLength(3 + 4)
  })

  it('makes the scroll area focusable when it scrolls', () => {
    const scrollHeight = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(900)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300)
    render(<Table />)
    expect(screen.getByRole('group', {name: 'Data table'})).toHaveAttribute('tabindex', '0')
    scrollHeight.mockRestore()
  })

  it('leaves the scroll area out of the tab order when nothing scrolls', () => {
    render(<Table />)
    expect(screen.getByRole('group', {name: 'Data table'})).not.toHaveAttribute('tabindex')
  })
})

describe('states', () => {
  it('shows skeleton rows under the real header while loading without rows', () => {
    const {container} = render(<Table rows={[]} loading />)
    expect(screen.getAllByRole('columnheader').length).toBeGreaterThan(1)
    expect(container.querySelectorAll('tbody tr')).toHaveLength(8)
    expect(container.querySelectorAll('.skeleton-shimmer').length).toBeGreaterThan(8)
    expect(screen.getByRole('status')).toHaveTextContent('Loading')
  })

  it('keeps the rows at full contrast while more are loading', () => {
    const {container} = render(<Table loading />)
    expect(bodyRows()).toHaveLength(4)
    expect(screen.getByRole('group', {name: 'Data table'})).toHaveAttribute('aria-busy', 'true')
    expect(container.querySelector('tbody')).toHaveClass('cursor-progress')
  })

  it('shows an error block with a retry button', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(<Table error={{onRetry, title: 'Offline'}} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Offline')
    expect(bodyRows()).toHaveLength(0)
    await user.click(screen.getByRole('button', {name: 'Try again'}))
    expect(onRetry).toHaveBeenCalled()
  })

  it('shows the default empty state or the empty prop', () => {
    const {rerender} = render(<Table rows={[]} />)
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
    rerender(<Table rows={[]} empty={<p>No orders</p>} />)
    expect(screen.getByText('No orders')).toBeInTheDocument()
    expect(screen.queryByText('Nothing here yet')).toBeNull()
  })

  it('takes labels from the German package and from the labels prop', () => {
    render(
      <UiI18nProvider {...de}>
        <Table rows={[]} labels={{emptyTitle: 'Keine Aufträge'}} />
      </UiI18nProvider>,
    )
    expect(screen.getByText('Keine Aufträge')).toBeInTheDocument()
    expect(screen.getByText('Es gibt keine Zeilen zum Anzeigen.')).toBeInTheDocument()
  })

  it('merges className on the frame', () => {
    const {container} = render(<Table className="mt-4" />)
    expect(container.firstElementChild).toHaveClass('mt-4')
  })
})

describe('virtualisation', () => {
  it('renders the header, the footer and only a window of the rows with maxHeight', () => {
    render(<Table rows={makeWorkOrders(2000)} maxHeight={300} />)
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByText('2000 rows')).toBeInTheDocument()
    expect(document.querySelectorAll('tbody > tr[data-key]').length).toBeLessThan(100)
    expect(screen.getByRole('group', {name: 'Data table'})).toHaveStyle({maxHeight: '300px'})
  })

  it('renders every row without maxHeight', () => {
    render(<Table rows={makeWorkOrders(200)} />)
    expect(document.querySelectorAll('tbody > tr[data-key]')).toHaveLength(200)
  })
})

describe('aggregate as a function', () => {
  const groupHeader = (key: string) => bodyRows().find(row => row.dataset.key === `group:${key}`)!
  const footer = () => screen.getAllByRole('row').at(-1)!

  it('shows the ratio of the sums in group headers and the footer, not the mean of the rows', () => {
    render(<Table fields={reportWorkOrderFields} grouping="status" />)
    // done: booked 30 + 99 of planned 60 + 90
    expect(groupHeader('done')).toHaveTextContent('86%')
    expect(groupHeader('open')).toHaveTextContent('0%')
    // all rows: booked 159 of planned 300
    expect(footer()).toHaveTextContent('53%')
  })

  it('tones an aggregate by the thresholds of its field', () => {
    render(<Table fields={reportWorkOrderFields} grouping="status" />)
    const cellOf = (row: HTMLElement) => within(row).getAllByRole('cell').at(-1)!.firstElementChild
    expect(cellOf(groupHeader('done'))).toHaveClass('text-success-text')
    expect(cellOf(groupHeader('open'))).toHaveClass('text-warning-text')
    expect(cellOf(footer())).toHaveClass('text-warning-text')
  })

  it('leaves a sum without thresholds and a count without a tone', () => {
    const fields = workOrderFields.map(field => (field.id === 'utilisation' && field.type === 'percent' ? {...field, aggregate: 'count' as const} : field))
    render(<Table fields={fields} />)
    const cells = within(footer()).getAllByRole('cell')
    expect(cells.at(-1)).toHaveTextContent('4')
    expect(cells.at(-1)!.firstElementChild!.className).not.toMatch(/text-(success|warning|destructive)/)
    expect(cells.at(-2)).toHaveTextContent('€1,000.00')
    expect(cells.at(-2)!.firstElementChild!.className).not.toMatch(/text-(success|warning|destructive)/)
  })

  it('takes the value of a function aggregate from the server as it is', () => {
    const server = makeServerExample(rows)
    render(
      <Table
        fields={reportWorkOrderFields}
        mode="server"
        rows={server.rows}
        grouping="status"
        groups={server.groups.map(group => ({...group, aggregates: {...group.aggregates, utilisation: 1.2}}))}
        totals={{count: 4, aggregates: {utilisation: 0.7}}}
      />,
    )
    expect(groupHeader('done')).toHaveTextContent('120%')
    expect(within(groupHeader('done')).getAllByRole('cell').at(-1)!.firstElementChild).toHaveClass('text-destructive-text')
    expect(footer()).toHaveTextContent('70%')
  })
})

describe('tone as a function', () => {
  const cell = (rowIndex: number, columnId: string) => {
    const index = screen.getAllByRole('columnheader').findIndex(th => th.dataset.column === columnId)
    return bodyRows()[rowIndex]!.children[index] as HTMLElement
  }

  it('tones a number against a value of the same row', () => {
    render(<Table fields={reportWorkOrderFields} />)
    // C has booked 99 of 90 planned minutes, A 30 of 60.
    expect(cell(2, 'hoursBooked').firstElementChild).toHaveClass('text-destructive-text')
    expect(cell(0, 'hoursBooked').firstElementChild).not.toHaveClass('text-destructive-text')
  })

  it('tones a date as text colour and reads the row', () => {
    render(<Table fields={reportWorkOrderFields} today={STORY_TODAY} />)
    // D is active and was due on 10 February; C was due earlier but is done; B has no date.
    expect(cell(3, 'due').firstElementChild).toHaveClass('text-destructive-text')
    expect(cell(2, 'due').firstElementChild).not.toHaveClass('text-destructive-text')
    expect(cell(1, 'due')).toHaveTextContent('–')
  })

  it('prefers the tone of the function to the thresholds and falls back to them', () => {
    const fields = workOrderFields.map(field =>
      field.id === 'utilisation' && field.type === 'percent' ? {...field, tone: (value: number) => (value === 1 ? ('info' as const) : undefined)} : field,
    )
    render(<Table fields={fields} />)
    expect(cell(3, 'utilisation').firstElementChild).toHaveClass('text-info-text')
    expect(cell(2, 'utilisation').firstElementChild).toHaveClass('text-destructive-text')
  })
})

describe('short label and description', () => {
  it('shows the short label and keeps the full label as the name of the header', () => {
    render(<Table fields={reportWorkOrderFields} />)
    const column = header('Utilisation')
    expect(within(column).getByText('Util.')).toBeVisible()
    expect(within(column).getByRole('button')).toHaveAccessibleName('Utilisation')
    expect(header('Hours booked')).toHaveTextContent('Booked')
    expect(screen.queryByRole('columnheader', {name: /^Util\./})).toBeNull()
  })

  it('describes the header by the description of the field without making it part of the name', () => {
    render(<Table fields={reportWorkOrderFields} />)
    expect(header('Utilisation')).toHaveAccessibleDescription(/^Booked hours divided by planned hours\./)
    expect(header('Due')).toHaveAccessibleDescription('The day the order has to be finished.')
    expect(header('Title')).not.toHaveAttribute('aria-describedby')
  })

  it('shows the full label and the description as a tooltip on focus', async () => {
    const user = userEvent.setup()
    render(<Table fields={reportWorkOrderFields} />)
    const button = within(header('Utilisation')).getByRole('button')
    expect(button).not.toHaveAttribute('title')
    await user.tab()
    for (let step = 0; step < 12 && document.activeElement !== button; step += 1) await user.tab()
    expect(button).toHaveFocus()
    const tooltip = await screen.findByRole('tooltip')
    expect(tooltip).toHaveTextContent('Utilisation')
    expect(tooltip).toHaveTextContent('A sum shows the ratio of the two sums')
    expect(tooltip).toHaveTextContent('Sort ascending')
  })

  it('keeps the sort hint as the title of a header without short label and description', () => {
    render(<Table fields={reportWorkOrderFields} />)
    expect(within(header('Title')).getByRole('button')).toHaveAttribute('title', 'Sort ascending')
  })

  it('names the cards on narrow screens by the full label', () => {
    isMobile.value = true
    render(<Table fields={reportWorkOrderFields} />)
    expect(screen.getAllByText('Utilisation').length).toBeGreaterThan(0)
    expect(screen.queryByText('Util.')).toBeNull()
  })
})

describe('grouping by a date field', () => {
  const groupLabels = () => bodyRows().filter(row => isGroupRow(row)).map(row => row.querySelector('span.truncate')?.textContent)
  const groupKeys = () => bodyRows().filter(row => isGroupRow(row)).map(row => row.dataset.key)
  const dated = [
    order('A', {due: '2026-02-10'}),
    order('B', {due: '2026-02-16'}),
    order('C', {due: '2026-02-20'}),
    order('D', {due: '2026-02-25'}),
    order('E', {due: '2026-04-02'}),
    order('F', {due: null}),
    order('G', {due: '2026-02-12'}),
  ]

  it('groups by how far the date is from today, in the order of time', () => {
    render(<Table fields={reportWorkOrderFields} rows={dated} grouping="due" today={STORY_TODAY} />)
    expect(groupLabels()).toEqual(['Overdue', 'Today', 'This week', 'Next week', 'Later', 'No date'])
    expect(groupKeys()).toEqual(['group:overdue', 'group:today', 'group:thisWeek', 'group:nextWeek', 'group:later', 'group:'])
    expect(bodyRows().find(row => row.dataset.key === 'group:overdue')).toHaveTextContent('2')
  })

  it('reverses the groups when the field is sorted descending', () => {
    render(<Table fields={reportWorkOrderFields} rows={dated} grouping="due" today={STORY_TODAY} sort={[{field: 'due', direction: 'desc'}]} />)
    expect(groupLabels()).toEqual(['Later', 'Next week', 'This week', 'Today', 'Overdue', 'No date'])
    // The rows inside a group follow the sort as well.
    expect(rowIds().filter(id => id !== undefined && id.length === 1).slice(-3)).toEqual(['G', 'A', 'F'])
  })

  it('takes the labels of the groups from the language package', () => {
    render(
      <UiI18nProvider {...de}>
        <Table fields={reportWorkOrderFields} rows={dated} grouping="due" today={STORY_TODAY} />
      </UiI18nProvider>,
    )
    expect(groupLabels()).toEqual(['Überfällig', 'Heute', 'Diese Woche', 'Nächste Woche', 'Später', 'Ohne Datum'])
  })

  it('groups by week and by month', () => {
    const by = (groupBy: 'week' | 'month') => reportWorkOrderFields.map(field => (field.id === 'due' && field.type === 'date' ? {...field, groupBy} : field))
    const {rerender} = render(<Table fields={by('week')} rows={dated} grouping="due" />)
    expect(groupKeys()).toEqual(['group:2026-02-08', 'group:2026-02-15', 'group:2026-02-22', 'group:2026-03-29', 'group:'])
    expect(groupLabels()[0]).toBe('02/08/2026 – 02/14/2026')
    rerender(<Table fields={by('month')} rows={dated} grouping="due" />)
    expect(groupLabels()).toEqual(['Feb 2026', 'Apr 2026', 'No value'])
  })

  it('starts the week on the first day of the date locale', () => {
    const byWeek = reportWorkOrderFields.map(field => (field.id === 'due' && field.type === 'date' ? {...field, groupBy: 'week' as const} : field))
    render(
      <UiI18nProvider {...de}>
        <Table fields={byWeek} rows={dated} grouping="due" />
      </UiI18nProvider>,
    )
    expect(groupKeys()).toEqual(['group:2026-02-09', 'group:2026-02-16', 'group:2026-02-23', 'group:2026-03-30', 'group:'])
  })

  it('assigns the rows of a server to its groups by the same keys', () => {
    render(
      <Table
        fields={reportWorkOrderFields}
        mode="server"
        rows={[dated[0]!, dated[6]!, dated[1]!]}
        grouping="due"
        today={STORY_TODAY}
        groups={[
          {key: 'overdue', label: 'Late', count: 12},
          {key: 'today', label: 'Now', count: 1},
          {key: 'later', label: 'Some day', count: 30},
        ]}
      />,
    )
    expect(groupLabels()).toEqual(['Late', 'Now'])
    expect(rowIds().filter(id => id !== undefined && id.length === 1)).toEqual(['A', 'G', 'B'])
  })
})

describe('fields that are no column', () => {
  it('never shows a field with column false, also when the columns name it', () => {
    const {rerender} = render(<Table fields={reportWorkOrderFields} />)
    expect(screen.queryByRole('columnheader', {name: /^Due month/})).toBeNull()
    expect(screen.getAllByRole('columnheader')).toHaveLength(workOrderFields.length)
    rerender(<Table fields={reportWorkOrderFields} columns={['title', 'dueMonth', 'budget']} />)
    expect(screen.getAllByRole('columnheader').map(th => th.dataset.column).filter(Boolean)).toEqual(['title', 'budget'])
  })

  it('groups and sorts by it', () => {
    render(<Table fields={reportWorkOrderFields} grouping="dueMonth" sort={[{field: 'dueMonth', direction: 'desc'}]} />)
    const labels = bodyRows().filter(row => isGroupRow(row)).map(row => row.querySelector('span.truncate')?.textContent)
    expect(labels).toEqual(['Mar 2026', 'Feb 2026', 'Jan 2026', 'No value'])
  })
})

describe('column of the grouping field', () => {
  const columnIds = () => screen.getAllByRole('columnheader').map(th => th.dataset.column).filter(Boolean)

  it('is hidden while the table is grouped and back without grouping', () => {
    const {rerender} = render(<Table grouping="status" />)
    expect(columnIds()).not.toContain('status')
    expect(columnIds()).toHaveLength(workOrderFields.length - 1)
    rerender(<Table grouping={null} />)
    expect(columnIds()).toContain('status')
  })

  it('stays with hideGroupedColumn false', () => {
    render(<Table grouping="status" hideGroupedColumn={false} />)
    expect(columnIds()).toContain('status')
  })

  it('keeps the order of the groups a sort of the hidden column sets', () => {
    render(<Table grouping="status" sort={[{field: 'status', direction: 'desc'}]} />)
    const labels = bodyRows().filter(row => isGroupRow(row)).map(row => row.querySelector('span.truncate')?.textContent)
    expect(labels).toEqual(['Done', 'In progress', 'Open'])
  })

  it('is hidden on the cards of narrow screens as well', () => {
    isMobile.value = true
    render(<Table grouping="status" />)
    expect(screen.queryByText('Status')).toBeNull()
  })

  it('ignores a grouping by an unknown field', () => {
    render(<Table grouping="gone" />)
    expect(columnIds()).toHaveLength(workOrderFields.length)
    expect(bodyRows().filter(row => isGroupRow(row))).toHaveLength(0)
  })
})

describe('one page of a longer list in client mode', () => {
  it('takes count and sums of a group and of the footer from the props, by key', () => {
    render(
      <Table
        rows={[rows[0]!, rows[1]!]}
        grouping="status"
        groups={[{key: 'done', label: 'Done', count: 12, aggregates: {budget: 9000}}]}
        totals={{count: 40, aggregates: {budget: 12345}}}
      />,
    )
    const done = bodyRows().find(row => row.dataset.key === 'group:done')!
    expect(done).toHaveTextContent('12')
    expect(done).toHaveTextContent('€9,000.00')
    // A group without an entry shows the numbers of its own rows.
    const open = bodyRows().find(row => row.dataset.key === 'group:open')!
    expect(open).toHaveTextContent('1')
    expect(open).toHaveTextContent('€100.00')
    const footer = screen.getAllByRole('row').at(-1)!
    expect(footer).toHaveTextContent('40 rows')
    expect(footer).toHaveTextContent('€12,345.00')
  })
})

describe('narrow screens', () => {
  beforeEach(() => {
    isMobile.value = true
  })

  it('renders one card per row with the primary field as title and label/value lines', () => {
    const {container} = render(<Table onRowOpen={() => {}} />)
    expect(screen.queryByRole('table')).toBeNull()
    const cards = container.querySelectorAll('[data-key]')
    expect(cards).toHaveLength(4)
    const first = within(cards[0] as HTMLElement)
    expect(first.getByRole('button', {name: 'Order A'})).toBeInTheDocument()
    expect(first.getByText('Budget')).toBeInTheDocument()
    expect(first.getByText('€300.00')).toBeInTheDocument()
  })

  it('puts selection and row actions on the card', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    render(<Table onSelectionChange={onSelectionChange} rowActions={() => ({menu: [{id: 'x', label: 'X'}]})} />)
    await user.click(screen.getAllByRole('checkbox', {name: 'Select row'})[1]!)
    expect(onSelectionChange).toHaveBeenCalledWith(['B'])
    expect(screen.getAllByRole('button', {name: 'More actions'})).toHaveLength(4)
  })

  it('shows group headers as headings with count and sums and collapses them', async () => {
    const user = userEvent.setup()
    render(<Table grouping="status" />)
    const headings = screen.getAllByRole('heading', {level: 3})
    expect(headings.map(h => h.textContent)).toEqual(expect.arrayContaining([expect.stringContaining('Done')]))
    expect(screen.getAllByText('Budget').length).toBeGreaterThan(4)
    // The heading keeps its name: the group label and the count.
    const toggle = within(headings[0]!).getByRole('button')
    expect(toggle).toHaveAccessibleName(/Open.*1 row/)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Order B')).toBeNull()
  })

  it('shows the empty, error and loading states', () => {
    const {rerender} = render(<Table rows={[]} />)
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
    rerender(<Table rows={[]} error={{}} />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    rerender(<Table rows={[]} loading />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading')
  })
})

describe('rich text, files and tags', () => {
  interface Report {
    id: string
    title: string
    notes: string | null
    files: {id: string; name: string}[]
    tags: string[]
  }
  const reportFields = defineFields<Report>([
    {id: 'title', label: 'Title', type: 'text', primary: true},
    {id: 'notes', label: 'Notes', type: 'richText'},
    {id: 'files', label: 'Files', type: 'files'},
    {id: 'tags', label: 'Tags', type: 'multiSelect', options: [{value: 'urgent', label: 'Urgent', tone: 'warning'}], create: label => ({value: label, label})},
  ])
  const reports: Report[] = [
    {
      id: 'r1',
      title: 'Pump',
      notes: '# Leak\n\nThe **pump** leaks at [the valve](https://example.com).\n\n- Order seals',
      files: [{id: 'f1', name: 'Offer.pdf'}, {id: 'f2', name: 'Photo.jpg'}, {id: 'f3', name: 'Plan.png'}],
      tags: ['urgent', 'night shift'],
    },
    {id: 'r2', title: 'Valve', notes: '---', files: [{id: 'f4', name: 'Report.pdf'}], tags: []},
    {id: 'r3', title: 'Seal', notes: null, files: [], tags: ['night shift']},
  ]
  const withWrap = (wrap: boolean | number) => reportFields.map(field => (field.type === 'richText' ? {...field, wrap} : field))
  const cellOf = (row: number, column: number) => within(bodyRows()[row]!).getAllByRole('cell')[column]!

  it('shows rich text as its plain text in one line, cut off', () => {
    render(<DataTable fields={reportFields} rows={reports} getRowId={row => row.id} />)
    expect(cellOf(0, 1)).toHaveTextContent(/^Leak The pump leaks at the valve\. Order seals$/)
    expect(cellOf(0, 1).className).toContain('truncate')
    expect(cellOf(0, 1).querySelector('[data-lines]')).toBeNull()
    expect(cellOf(1, 1)).toHaveTextContent(/^–$/)
    expect(cellOf(2, 1)).toHaveTextContent(/^–$/)
  })

  it('lets rich text wrap into the lines `wrap` names', () => {
    render(<DataTable fields={withWrap(3)} rows={reports} getRowId={row => row.id} />)
    const text = cellOf(0, 1).querySelector<HTMLElement>('[data-lines]')!
    expect(text).toHaveAttribute('data-lines', '3')
    expect(text.style.webkitLineClamp).toBe('3')
  })

  it('shows the first file and the number of the others, and gives the full list to assistive technology', () => {
    render(<DataTable fields={reportFields} rows={reports} getRowId={row => row.id} />)
    const files = cellOf(0, 2)
    const summary = files.querySelector<HTMLElement>('[aria-hidden]')!
    expect(summary).toHaveTextContent(/^Offer\.pdf\+2$/)
    const list = within(files).getByRole('list')
    expect(list).toHaveClass('sr-only')
    expect(within(list).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Offer.pdf', 'Photo.jpg', 'Plan.png'])
    expect(files.querySelector('[data-slot="files-value"]')).toHaveAttribute('title', 'Offer.pdf\nPhoto.jpg\nPlan.png')
    expect(cellOf(1, 2).querySelector('[aria-hidden]')).toHaveTextContent(/^Report\.pdf$/)
    expect(cellOf(2, 2)).toHaveTextContent(/^–$/)
  })

  it('sorts files by their number and rich text by its plain text', async () => {
    const user = userEvent.setup()
    render(<DataTable fields={reportFields} rows={reports} getRowId={row => row.id} />)
    const titles = () => bodyRows().map(row => within(row).getAllByRole('cell')[0]!.textContent)
    await user.click(within(header('Files')).getByRole('button'))
    expect(titles()).toEqual(['Valve', 'Pump', 'Seal'])
    await user.click(within(header('Notes')).getByRole('button'))
    expect(titles()).toEqual(['Pump', 'Valve', 'Seal'])
  })

  it('shows a tag that is no option as a neutral badge', () => {
    render(<DataTable fields={reportFields} rows={reports} getRowId={row => row.id} />)
    expect(cellOf(0, 3)).toHaveTextContent(/^Urgentnight shift$/)
  })

  it('shows the whole plain text of a wrapping rich text on a narrow screen', () => {
    isMobile.value = true
    const {container} = render(<DataTable fields={withWrap(true)} rows={reports} getRowId={row => row.id} />)
    const card = within(container.querySelector<HTMLElement>('[data-key]')!)
    expect(card.getByText('Leak The pump leaks at the valve. Order seals')).toHaveAttribute('data-lines', 'all')
    expect(card.getByRole('list')).toHaveTextContent('Offer.pdfPhoto.jpgPlan.png')
  })
})

describe('current row', () => {
  it('marks the row open elsewhere and makes it the row the Tab key enters on', () => {
    const {rerender} = render(<Table currentRowId="C" />)
    const row = (id: string) => bodyRows().find(element => element.dataset.key === `row:${id}`)!
    expect(row('C')).toHaveAttribute('aria-current', 'true')
    expect(row('C')).toHaveAttribute('tabindex', '0')
    expect(row('A')).not.toHaveAttribute('aria-current')
    expect(row('A')).toHaveAttribute('tabindex', '-1')

    rerender(<Table currentRowId="D" />)
    expect(row('D')).toHaveAttribute('aria-current', 'true')
    expect(row('C')).not.toHaveAttribute('aria-current')
  })

  it('scrolls the current row into view when it changes', () => {
    const scrolled: string[] = []
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      scrolled.push((this as HTMLElement).dataset.key ?? '')
    })
    const {rerender} = render(<Table />)
    expect(scrolled).toEqual([])
    rerender(<Table currentRowId="B" />)
    expect(scrolled).toEqual(['row:B'])
  })

  it('marks no row without a current row', () => {
    render(<Table />)
    expect(document.querySelector('[aria-current]')).toBeNull()
  })
})
