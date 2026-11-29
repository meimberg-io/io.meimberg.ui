import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {Action} from '../lib/actions'
import type {FieldDefinition} from '../lib/fields'
import {AddIcon} from '../particles/icons'
import {FieldValue} from '../atoms/FieldValue'
import {UiLinkProvider, type LinkComponent} from '../hooks/link-context'
import {RowList} from './RowList'
import {DataTable, type DataTableGroupLabelContext, type DataTableProps} from './DataTable'
import {getWorkOrderId, makeWorkOrder, workOrderFields, type WorkOrder} from '../internal/data-table/story-data'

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
  order('A', {status: 'done', budget: 300, hoursPlanned: 60, hoursBooked: 0}),
  order('B', {status: 'open', budget: 100, hoursPlanned: 0, hoursBooked: 0}),
  order('C', {status: 'done', budget: 200, hoursPlanned: 90, hoursBooked: 99}),
]

function Table(props: Partial<DataTableProps<WorkOrder>>) {
  return <DataTable<WorkOrder> fields={workOrderFields} rows={rows} getRowId={getWorkOrderId} {...props} />
}

const withField = (id: string, extra: Partial<FieldDefinition<WorkOrder>>) =>
  workOrderFields.map(field => (field.id === id ? ({...field, ...extra} as FieldDefinition<WorkOrder>) : field))

const groupRow = (key: string) => document.querySelector<HTMLElement>(`tr[data-key="group:${key}"]`)!
const dataRow = (id: string) => document.querySelector<HTMLElement>(`tr[data-key="row:${id}"]`)!
const cellOf = (id: string, column: string) => {
  const index = screen.getAllByRole('columnheader').findIndex(cell => cell.getAttribute('data-column') === column)
  return dataRow(id).children[index] as HTMLElement
}

describe('actions of a group (gap 42)', () => {
  const addTo = vi.fn()
  const groupActions = ({key, label}: DataTableGroupLabelContext<WorkOrder>): Action[] => [
    {id: 'add', label: `Add to ${label}`, icon: AddIcon, primary: true, run: () => addTo(key)},
    {id: 'collapse', label: 'Archive group', run: () => {}},
  ]

  it('stands in the actions column of the group header: the primary one as an icon button, the rest in a menu', async () => {
    const user = userEvent.setup()
    render(<Table grouping="status" groupActions={groupActions} />)
    const header = groupRow('done')
    const actions = header.querySelector<HTMLElement>('[data-slot="group-actions"]')!
    expect(actions.closest('td')).toBe(header.lastElementChild)
    await user.click(within(actions).getByRole('button', {name: 'Add to Done'}))
    expect(addTo).toHaveBeenCalledWith('done')
    await user.click(within(actions).getByRole('button', {name: 'Group actions'}))
    expect((await screen.findAllByRole('menuitem')).map(item => item.textContent)).toEqual(['Archive group'])
  })

  it('gives a grouped table an actions column also without row actions, and none while it is not grouped', () => {
    const {rerender} = render(<Table grouping="status" groupActions={groupActions} />)
    expect(screen.getByRole('columnheader', {name: 'Actions'})).toBeInTheDocument()
    expect(dataRow('A').querySelector('[data-slot="row-actions"]')).toBeEmptyDOMElement()
    rerender(<Table groupActions={groupActions} />)
    expect(screen.queryByRole('columnheader', {name: 'Actions'})).not.toBeInTheDocument()
  })

  it('reaches the actions with Tab from the focused group header only', () => {
    render(<Table grouping="status" groupActions={groupActions} />)
    const first = groupRow('open')
    expect(within(first).getByRole('button', {name: 'Add to Open'})).toHaveAttribute('tabindex', '0')
    expect(within(groupRow('done')).getByRole('button', {name: 'Add to Done'})).toHaveAttribute('tabindex', '-1')
  })

  it('stands in the group heading of the cards on narrow screens', async () => {
    isMobile.value = true
    const user = userEvent.setup()
    render(<Table grouping="status" groupActions={groupActions} />)
    await user.click(screen.getByRole('button', {name: 'Add to Open'}))
    expect(addTo).toHaveBeenCalledWith('open')
    expect(screen.getAllByRole('button', {name: 'Group actions'})).toHaveLength(2)
  })
})

describe('default label in the context of a group (gap 43)', () => {
  it('hands the label the header shows by default to groupLabel, groupDescription, groupSummary and groupActions', () => {
    const groupLabel = vi.fn(({label}: DataTableGroupLabelContext<WorkOrder>) => `★ ${label}`)
    const groupDescription = vi.fn(({label}: DataTableGroupLabelContext<WorkOrder>) => `All ${label.toLowerCase()} orders`)
    render(<Table grouping="status" groupLabel={groupLabel} groupDescription={groupDescription} />)
    expect(within(groupRow('done')).getByText('★ Done')).toBeInTheDocument()
    expect(within(groupRow('open')).getByText('All open orders')).toBeInTheDocument()
    expect(groupLabel).toHaveBeenCalledWith({field: workOrderFields[2], key: 'done', rows: [rows[0], rows[2]], label: 'Done'})
  })

  it('names the group without a value by the label of the table', () => {
    const groupLabel = vi.fn(({label}: DataTableGroupLabelContext<WorkOrder>) => label)
    render(<Table rows={[order('A', {due: null})]} grouping="due" groupLabel={groupLabel} />)
    expect(groupLabel).toHaveBeenCalledWith(expect.objectContaining({key: '', label: 'No value'}))
  })
})

describe('zero as an empty cell (gap 45)', () => {
  it('shows a value of 0 as an empty cell with hideZero and keeps the sums', () => {
    render(<Table fields={withField('hoursBooked', {hideZero: true})} />)
    expect(cellOf('A', 'hoursBooked')).toBeEmptyDOMElement()
    expect(cellOf('C', 'hoursBooked')).toHaveTextContent('1:39')
    // Without the option a 0 reads as 0.
    expect(cellOf('B', 'hoursPlanned')).toHaveTextContent('0:00')
    expect(screen.getAllByRole('row').at(-1)).toHaveTextContent('1 hr 39 min')
  })

  it('shows nothing in FieldValue either, and the empty mark for a missing value', () => {
    const field = {...workOrderFields[6]!, hideZero: true} as FieldDefinition<WorkOrder>
    const {container, rerender} = render(<FieldValue field={field} value={0} />)
    expect(container.querySelector('[data-slot="field-value"]')).toBeEmptyDOMElement()
    rerender(<FieldValue field={field} value={null} />)
    expect(container).toHaveTextContent('–')
  })
})

describe('emphasis of a column (gap 46)', () => {
  it('tints the header, the cells and the sums of the column', () => {
    render(<Table fields={withField('budget', {emphasis: true})} grouping="status" />)
    const header = screen.getAllByRole('columnheader').find(cell => cell.getAttribute('data-column') === 'budget')!
    expect(header).toHaveAttribute('data-emphasis', 'true')
    expect(header.className).toContain('bg-[linear-gradient(')
    expect(cellOf('A', 'budget')).toHaveAttribute('data-emphasis', 'true')
    expect(cellOf('A', 'title')).not.toHaveAttribute('data-emphasis')
    const sum = within(groupRow('done')).getByText('€500.00').closest('td')!
    expect(sum).toHaveAttribute('data-emphasis', 'true')
    expect(within(screen.getAllByRole('row').at(-1)!).getByText('€600.00').closest('td')).toHaveAttribute('data-emphasis', 'true')
  })

  it('tints the cells of a table with editing in the cell as well', () => {
    render(<Table fields={withField('budget', {emphasis: true, editable: true})} onCellCommit={() => {}} />)
    expect(cellOf('A', 'budget')).toHaveAttribute('data-emphasis', 'true')
  })
})

describe('any field as the link to its row (gap 48)', () => {
  it('makes the cell a link to the row with rowHref, beside the primary text', () => {
    render(<Table fields={withField('id', {opensRow: true})} rowHref={row => `/orders/${row.id}`} />)
    const link = within(cellOf('A', 'id')).getByRole('link', {name: 'A'})
    expect(link).toHaveAttribute('href', '/orders/A')
    expect(within(cellOf('A', 'title')).getByRole('link', {name: 'Order A'})).toHaveAttribute('href', '/orders/A')
  })

  it('opens the row through a button with onRowOpen, around a custom cell too', async () => {
    const user = userEvent.setup()
    const onRowOpen = vi.fn()
    render(<Table fields={withField('id', {opensRow: true})} onRowOpen={onRowOpen} cells={{id: ({row}) => <span>No. {row.id}</span>}} />)
    await user.click(within(cellOf('C', 'id')).getByRole('button', {name: 'No. C'}))
    expect(onRowOpen).toHaveBeenCalledWith(rows[2])
  })

  it('stays plain text without rowHref and onRowOpen, and without the option', () => {
    const {rerender} = render(<Table fields={withField('id', {opensRow: true})} />)
    expect(within(cellOf('A', 'id')).queryByRole('button')).toBeNull()
    rerender(<Table onRowOpen={() => {}} />)
    expect(within(cellOf('A', 'id')).queryByRole('button')).toBeNull()
  })

  it('opens the row from the card on narrow screens', async () => {
    isMobile.value = true
    const user = userEvent.setup()
    const onRowOpen = vi.fn()
    render(<Table fields={withField('id', {opensRow: true})} onRowOpen={onRowOpen} />)
    await user.click(screen.getByRole('button', {name: 'B'}))
    expect(onRowOpen).toHaveBeenCalledWith(rows[1])
  })
})

describe('the link component of the providers', () => {
  const AppLink: LinkComponent = ({href, children, ...rest}) => (
    <a href={href} data-app-link="" {...rest}>
      {children}
    </a>
  )

  it('renders the row links of a table with the component of UiLinkProvider, without a prop at the table', () => {
    render(
      <UiLinkProvider linkComponent={AppLink}>
        <Table fields={withField('id', {opensRow: true})} rowHref={row => `/orders/${row.id}`} />
      </UiLinkProvider>,
    )
    expect(within(cellOf('A', 'title')).getByRole('link', {name: 'Order A'})).toHaveAttribute('data-app-link')
    expect(within(cellOf('A', 'id')).getByRole('link', {name: 'A'})).toHaveAttribute('data-app-link')
  })

  it('takes the prop of the table before the provider', () => {
    const Own: LinkComponent = ({href, children, ...rest}) => (
      <a href={href} data-own-link="" {...rest}>
        {children}
      </a>
    )
    render(
      <UiLinkProvider linkComponent={AppLink}>
        <Table rowHref={row => `/orders/${row.id}`} linkComponent={Own} />
      </UiLinkProvider>,
    )
    expect(within(cellOf('A', 'title')).getByRole('link', {name: 'Order A'})).toHaveAttribute('data-own-link')
  })

  it('renders the entries of a row list with it as well', () => {
    render(
      <UiLinkProvider linkComponent={AppLink}>
        <RowList<WorkOrder> rows={rows} getRowId={getWorkOrderId} rowHref={row => `/orders/${row.id}`} renderRow={row => ({title: row.title})} />
      </UiLinkProvider>,
    )
    expect(document.querySelectorAll('[data-slot="row-link"][data-app-link]')).toHaveLength(3)
  })
})

describe('groups without rows (gap 106)', () => {
  const groupKeys = () => Array.from(document.querySelectorAll<HTMLElement>('tr[data-key^="group:"]')).map(row => row.dataset.key)
  const hint = (key: string) => groupRow(key).nextElementSibling as HTMLElement

  it('puts a group of alwaysGroups the rows do not reach in the order of the options, with the hint of groupEmpty', () => {
    render(<Table grouping="status" alwaysGroups={['active', 'open']} groupEmpty={({label}) => `Nothing ${label.toLowerCase()}`} />)
    expect(groupKeys()).toEqual(['group:open', 'group:active', 'group:done'])
    expect(within(groupRow('active')).getByText('0 rows')).toBeInTheDocument()
    expect(within(groupRow('active')).getByText('In progress')).toBeInTheDocument()
    expect(hint('active')).toHaveAttribute('data-slot', 'group-empty')
    expect(hint('active')).toHaveTextContent('Nothing in progress')
    expect(hint('active').querySelector('td')).toHaveAttribute('colspan', String(document.querySelector('thead tr')!.children.length))
    expect(hint('open')).not.toHaveAttribute('data-slot', 'group-empty')
  })

  it('shows every option with alwaysGroups true, in the direction the grouping field is sorted', () => {
    render(<Table grouping="status" alwaysGroups sort={[{field: 'status', direction: 'desc'}]} />)
    const options = workOrderFields.find(field => field.id === 'status')
    const values = options?.type === 'select' ? options.options.map(option => `group:${option.value}`) : []
    expect(groupKeys()).toEqual([...values].reverse())
  })

  it('passes the hint by with the arrow keys', async () => {
    const user = userEvent.setup()
    render(<Table grouping="status" alwaysGroups={['active']} groupEmpty={() => 'Empty'} />)
    groupRow('active').focus()
    await user.keyboard('{ArrowDown}')
    expect(document.activeElement).toBe(groupRow('done'))
    await user.keyboard('{ArrowUp}')
    expect(document.activeElement).toBe(groupRow('active'))
  })

  it('marks the server groups of alwaysGroups as always and shows the hint only for a group that counts no row', () => {
    render(
      <Table
        mode="server"
        grouping="status"
        rows={rows.filter(row => row.status === 'done')}
        groups={[
          {key: 'done', label: 'Done', count: 2},
          {key: 'open', label: 'Open', count: 5},
          {key: 'active', label: 'In progress', count: 0},
        ]}
        alwaysGroups={['open', 'active']}
        groupEmpty={() => 'Empty'}
      />,
    )
    expect(groupKeys()).toEqual(['group:done', 'group:open', 'group:active'])
    expect(hint('open')).not.toHaveAttribute('data-slot', 'group-empty')
    expect(hint('active')).toHaveTextContent('Empty')
  })

  it('shows the hint on narrow screens under the heading of the group', () => {
    isMobile.value = true
    render(<Table grouping="status" alwaysGroups={['active']} groupEmpty={() => 'Nothing in progress'} />)
    expect(screen.getByText('Nothing in progress')).toHaveAttribute('data-slot', 'group-empty')
  })
})
