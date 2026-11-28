// The collection as a table. Below 768 px the table becomes a list of cards;
// switch the Storybook viewport to see it. All stories share one invented data
// set of work orders (see data-table/story-data).

import {useState, type ComponentProps} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect, userEvent, waitFor} from 'storybook/test'
import {Badge, BadgeDot} from '../atoms/Badge'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {formatCurrency} from '../lib/format'
import type {Action, RowActions as RowActionsOf} from '../lib/actions'
import {DeleteIcon, EditIcon, ExternalLink} from '../particles/icons'
import {DataTable, type DataTableCellCommitContext, type DataTableSort} from './DataTable'
import {
  editableWorkOrderFields,
  getWorkOrderId,
  makeEditableWorkOrders,
  makeServerExample,
  makeWorkOrders,
  workOrderFields,
  workOrders,
  type EditableWorkOrder,
  type WorkOrder,
} from '../internal/data-table/story-data'

const meta: Meta<typeof DataTable> = {
  title: '04 Organisms/DataTable',
  component: DataTable,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const FIRST_ROWS = workOrders.slice(0, 12)
const BULK_ROWS = makeWorkOrders(10_000)
const SERVER_EXAMPLE = makeServerExample()

type TableProps = Partial<ComponentProps<typeof DataTable<WorkOrder>>>

function Table(props: TableProps) {
  return <DataTable<WorkOrder> fields={workOrderFields} rows={FIRST_ROWS} getRowId={getWorkOrderId} {...props} />
}

function SortedTable({initial, ...props}: TableProps & {initial: DataTableSort[]}) {
  const [sort, setSort] = useState(initial)
  return <Table sort={sort} onSortChange={setSort} {...props} />
}

function SelectableTable(props: TableProps) {
  const [selection, setSelection] = useState<string[]>(['WO-1002', 'WO-1005'])
  return (
    <div className="flex flex-col gap-3">
      <p className="body-sm text-muted-foreground">{selection.length} selected. Shift+click selects a range; Space toggles the focused row.</p>
      <Table selection={selection} onSelectionChange={setSelection} {...props} />
    </div>
  )
}

function GroupedTable({initialCollapsed = [], ...props}: TableProps & {initialCollapsed?: string[]}) {
  const [collapsed, setCollapsed] = useState(initialCollapsed)
  return <Table grouping="status" collapsedGroups={collapsed} onCollapsedGroupsChange={setCollapsed} {...props} />
}

function ResizableTable(props: TableProps) {
  const [sizes, setSizes] = useState<Record<string, number>>({})
  return <Table columnSizes={sizes} onColumnSizeChange={setSizes} {...props} />
}

const SAVE_DELAY = 600
const REJECTION = 'The amount exceeds the approved limit'

type EditableProps = Partial<ComponentProps<typeof DataTable<EditableWorkOrder>>> & {
  /** Id of the field whose save is rejected. */
  rejectField?: string
}

// The parent owns the rows: a save resolves after a short delay and then updates them.
function EditableTable({rejectField, ...props}: EditableProps) {
  const [rows, setRows] = useState(() => makeEditableWorkOrders(12))
  const onCellCommit = ({row, field, value}: DataTableCellCommitContext<EditableWorkOrder>) => {
    if (field.id === rejectField) return Promise.reject(new globalThis.Error(REJECTION))
    return new Promise<void>(resolve => {
      setTimeout(() => {
        setRows(current => current.map(entry => (entry.id === row.id ? {...entry, [field.id]: value} : entry)))
        resolve()
      }, SAVE_DELAY)
    })
  }
  return (
    <DataTable<EditableWorkOrder>
      fields={editableWorkOrderFields}
      rows={rows}
      getRowId={getWorkOrderId}
      onCellCommit={onCellCommit}
      {...props}
    />
  )
}

const rowActions = (row: WorkOrder): RowActionsOf => {
  const open: Action = {id: 'open', label: `Open ${row.id}`, icon: ExternalLink, run: () => undefined}
  return {
    primary: open,
    menu: [
      {id: 'edit', label: 'Edit', icon: EditIcon, shortcut: 'e', run: () => undefined},
      {id: 'archive', label: 'Archive', disabled: row.status === 'open' ? 'Open orders cannot be archived' : false, run: () => undefined},
      {id: 'delete', label: 'Delete', icon: DeleteIcon, tone: 'destructive', run: () => new Promise<void>(resolve => setTimeout(resolve, 800))},
    ],
  }
}

export const Default: Story = {
  render: () => <Table />,
}

export const Sorted: Story = {
  render: () => <SortedTable initial={[{field: 'due', direction: 'asc'}]} />,
}

export const MultiSort: Story = {
  name: 'Multi-sort (Shift+click)',
  render: () => (
    <SortedTable
      initial={[
        {field: 'status', direction: 'asc'},
        {field: 'budget', direction: 'desc'},
      ]}
    />
  ),
}

export const Selection: Story = {
  render: () => <SelectableTable />,
}

export const Grouped: Story = {
  name: 'Grouped (with sums)',
  render: () => <GroupedTable rows={workOrders} />,
}

export const GroupedCollapsed: Story = {
  render: () => <GroupedTable rows={workOrders} initialCollapsed={['done', 'blocked', 'open']} />,
}

export const Pinned: Story = {
  name: 'Pinned columns (narrow container)',
  render: () => (
    <div style={{maxWidth: 560}}>
      <ResizableTable pinned={['id', 'title']} />
    </div>
  ),
}

export const Thresholds: Story = {
  render: () => <Table columns={['title', 'hoursPlanned', 'hoursBooked', 'utilisation']} rows={workOrders.slice(0, 16)} />,
}

export const RowActions: Story = {
  render: () => <Table rowActions={rowActions} onRowOpen={() => undefined} />,
}

export const Loading: Story = {
  render: () => <Table rows={[]} loading />,
}

export const LoadingMore: Story = {
  name: 'Loading more (rows stay)',
  render: () => <Table loading />,
}

export const Error: Story = {
  render: () => <Table rows={[]} error={{onRetry: () => undefined}} />,
}

export const Empty: Story = {
  render: () => <Table rows={[]} />,
}

export const Compact: Story = {
  render: () => (
    <div data-density="compact">
      <Table rows={workOrders.slice(0, 20)} grouping="status" />
    </div>
  ),
}

export const Virtualised: Story = {
  name: 'Virtualised (10,000 rows)',
  render: () => <Table rows={BULK_ROWS} maxHeight={480} pinned={['title']} />,
}

export const VirtualisedGrouped: Story = {
  name: 'Virtualised, grouped',
  render: () => <GroupedTable rows={BULK_ROWS} maxHeight={480} />,
}

export const ServerMode: Story = {
  name: 'Server mode (rows, groups and totals passed in)',
  render: () => (
    <Table
      mode="server"
      rows={SERVER_EXAMPLE.rows}
      grouping="status"
      groups={SERVER_EXAMPLE.groups}
      totals={SERVER_EXAMPLE.totals}
      maxHeight={480}
    />
  ),
}

export const CustomCells: Story = {
  render: () => (
    <Table
      cells={{
        status: ({value, field}) => {
          const option = field.type === 'select' ? field.options.find(entry => entry.value === value) : undefined
          return (
            <Badge variant="outline" tone={option?.tone} leading={<BadgeDot />}>
              {option?.label}
            </Badge>
          )
        },
        budget: ({value}) => (
          <span className="block text-right font-semibold tabular-nums">{formatCurrency(value as number, {locale: 'en-US', currency: 'EUR', decimals: 0})}</span>
        ),
      }}
    />
  ),
}

export const GermanLocale: Story = {
  render: () => (
    <UiI18nProvider {...de}>
      <SelectableTable grouping="status" rows={workOrders.slice(0, 20)} rowActions={rowActions} />
    </UiI18nProvider>
  ),
}

// Enter, F2, a double click or typing starts an edit; Enter commits and moves down, Tab moves right, Escape cancels.
// Closed orders keep their budget; the Urgent column toggles with Space or a click.
export const Editable: Story = {
  render: () => <EditableTable />,
}

// The save of the budget is rejected: the cell keeps the attempted value and shows the message.
export const EditableError: Story = {
  render: () => <EditableTable rejectField="budget" />,
  play: async ({canvasElement}) => {
    const cell = canvasElement.querySelector<HTMLElement>('tbody td[data-column="budget"]')
    if (!cell) throw new globalThis.Error('Budget cell not found')
    await userEvent.dblClick(cell)
    await userEvent.keyboard('9999{Enter}')
    await waitFor(() => expect(cell).toHaveAttribute('aria-invalid', 'true'))
    await waitFor(() => expect(cell).toHaveFocus())
  },
}

export const EditableCompact: Story = {
  render: () => (
    <div data-density="compact">
      <EditableTable />
    </div>
  ),
}
