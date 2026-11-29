// The collection as a table. Below 768 px the table becomes a list of cards;
// switch the Storybook viewport to see it. All stories share one invented data
// set of work orders (see data-table/story-data).

import {useRef, useState, type ComponentProps} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect, fireEvent, userEvent, waitFor} from 'storybook/test'
import {Badge, BadgeDot} from '../atoms/Badge'
import {Button} from '../atoms/Button'
import {SegmentedControl} from '../atoms/SegmentedControl'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {applyFilters, type FilterCondition} from '../lib/collection'
import {defineFields, getFieldValue} from '../lib/fields'
import {formatCurrency} from '../lib/format'
import type {Action, RowActions as RowActionsOf} from '../lib/actions'
import {AddIcon, DeleteIcon, EditIcon, ExternalLink} from '../particles/icons'
import {DataTable, type DataTableCellCommitContext, type DataTableSort} from './DataTable'
import {
  editableWorkOrderFields,
  getWorkOrderId,
  makeEditableWorkOrders,
  makeServerExample,
  makeWorkOrders,
  reportWorkOrderFields,
  STORY_TODAY,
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

const TITLE_NOTES = [
  '',
  ' and record every reading in the maintenance log before the shift ends',
  '',
  ' after the supplier has confirmed the delivery of the spare parts, then report to the site lead and attach the photos of the finished work',
  ' together with the neighbouring unit',
]
/** The work orders with titles of very different length: one line, two lines, and more than the cell shows. */
const withLongTitles = (orders: WorkOrder[]): WorkOrder[] => orders.map((order, index) => ({...order, title: `${order.title}${TITLE_NOTES[index % TITLE_NOTES.length]}`}))
const wrappingFields = (wrap: boolean | number) => workOrderFields.map(field => (field.id === 'title' && field.type === 'text' ? {...field, wrap} : field))
const WRAPPING_ROWS = withLongTitles(FIRST_ROWS)
const WRAPPING_BULK_ROWS = withLongTitles(BULK_ROWS)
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

// The sum of the utilisation is the ratio of the two sums beside it, not the mean of the rows, and the thresholds of
// the field colour it in the group headers and the footer as they colour the cells.
export const AggregateFunction: Story = {
  name: 'Aggregate as a function, toned sums',
  render: () => <GroupedTable fields={reportWorkOrderFields} columns={['title', 'hoursPlanned', 'hoursBooked', 'utilisation']} rows={workOrders.slice(0, 20)} />,
}

// Booked hours turn red where they exceed the plan of the same row; a due date turns red while the order is still
// running after it.
export const ToneByRow: Story = {
  name: 'Tone as a function of value and row',
  render: () => (
    <Table fields={reportWorkOrderFields} columns={['title', 'status', 'due', 'hoursPlanned', 'hoursBooked']} rows={workOrders.slice(0, 16)} today={STORY_TODAY} />
  ),
}

// The header shows the short label; the full label and the description appear on hover and on focus.
export const HeaderShortLabels: Story = {
  name: 'Short labels and descriptions in the header',
  render: () => <Table fields={reportWorkOrderFields} columns={['title', 'due', 'hoursPlanned', 'hoursBooked', 'utilisation']} />,
  play: async ({canvasElement}) => {
    const button = canvasElement.querySelector<HTMLElement>('th[data-column="utilisation"] button')
    if (!button) throw new globalThis.Error('Header of the utilisation column not found')
    button.focus()
    // A page that does not hold the focus of the window fires no focus event of its own.
    await fireEvent.focusIn(button)
    await waitFor(() => expect(document.body.querySelector('[role="tooltip"]')).not.toBeNull())
  },
}

// The due date groups by how far it is from a fixed today. Its column is hidden while the table is grouped by it.
export const GroupedByDue: Story = {
  name: 'Grouped by due date (overdue, today, this week …)',
  render: () => <Table fields={reportWorkOrderFields} rows={workOrders} grouping="due" today={STORY_TODAY} />,
}

export const GroupedByDueGerman: Story = {
  name: 'Grouped by due date, German',
  render: () => (
    <UiI18nProvider {...de}>
      <Table fields={reportWorkOrderFields} rows={workOrders.slice(0, 24)} grouping="due" today={STORY_TODAY} />
    </UiI18nProvider>
  ),
}

// "Due month" is a field with `column: false`: it groups the table and never becomes a column.
export const GroupedByFieldWithoutColumn: Story = {
  name: 'Grouped by a field that is no column',
  render: () => <Table fields={reportWorkOrderFields} rows={workOrders.slice(0, 24)} grouping="dueMonth" />,
}

export const GroupedColumnShown: Story = {
  name: 'Grouped, column of the grouping field kept',
  render: () => <GroupedTable rows={workOrders.slice(0, 20)} hideGroupedColumn={false} />,
}

export const RowActions: Story = {
  render: () => <Table rowActions={rowActions} onRowOpen={() => undefined} />,
}

// A right click (or the context menu key, or Shift+F10) on a row opens its actions: the primary action first, then the menu.
export const ContextMenu: Story = {
  render: () => <Table rowActions={rowActions} onRowOpen={() => undefined} />,
  play: async ({canvasElement}) => {
    const row = canvasElement.querySelectorAll<HTMLElement>('tbody tr[data-key^="row:"]')[2]
    if (!row) throw new globalThis.Error('Third row not found')
    const box = row.getBoundingClientRect()
    await userEvent.pointer({keys: '[MouseRight]', target: row, coords: {clientX: box.left + 240, clientY: box.top + box.height / 2}})
    await waitFor(() => expect(document.body.querySelector('[role="menu"]')).not.toBeNull())
  },
}

export const Loading: Story = {
  render: () => <Table rows={[]} loading />,
}

/** The rows stay and stay operable; a thin line under the header row says that the table reloads. On a narrow screen it stands at the top of the cards. */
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

const SERVER_DELAY = 500

/** A fake server: answers after `SERVER_DELAY` ms with the rows ordered by the first sort entry. */
function fetchWorkOrders(sort: DataTableSort[]): Promise<WorkOrder[]> {
  const [first] = sort
  const field = workOrderFields.find(entry => entry.id === first?.field)
  const ordered = [...workOrders.slice(0, 12)]
  if (first && field) {
    const sign = first.direction === 'desc' ? -1 : 1
    ordered.sort((a, b) => {
      const left = getFieldValue(field, a)
      const right = getFieldValue(field, b)
      return sign * (left === right ? 0 : String(left) < String(right) ? -1 : 1)
    })
  }
  return new Promise(resolve => setTimeout(() => resolve(ordered), SERVER_DELAY))
}

function ServerDelayedTable({initial}: {initial: WorkOrder[]}) {
  const [rows, setRows] = useState(initial)
  const [sort, setSort] = useState<DataTableSort[]>([])
  const [loading, setLoading] = useState(false)
  const latest = useRef(0)

  const load = async (next: DataTableSort[]) => {
    const request = (latest.current += 1)
    setSort(next)
    setLoading(true)
    const result = await fetchWorkOrders(next)
    if (request !== latest.current) return
    setRows(result)
    setLoading(false)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setRows([])
            void load(sort)
          }}
        >
          Reload
        </Button>
        <p className="body-sm text-muted-foreground">The server answers after {SERVER_DELAY} ms. Sorting and reloading show the loading state.</p>
      </div>
      <Table mode="server" rows={rows} sort={sort} onSortChange={next => void load(next)} loading={loading} />
    </div>
  )
}

// The first answer is awaited before the story renders, so the first frame shows the rows; the loading state follows
// a sort or a reload.
export const ServerDelayed: Story = {
  name: 'Server mode (delayed answer)',
  loaders: [async () => ({initial: await fetchWorkOrders([])})],
  render: (_args, {loaded}) => <ServerDelayedTable initial={loaded.initial as WorkOrder[]} />,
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

/** `wrap` at a text field: the title breaks into up to two lines, the rest is cut off. Rows differ in height. */
export const WrappingCells: Story = {
  render: () => <Table fields={wrappingFields(true)} rows={WRAPPING_ROWS} onRowOpen={() => undefined} />,
}

/** `wrap: 4` shows up to four lines; in the compact density a one-line row keeps the height of the tier, also with a title that opens the row. */
export const WrappingCellsCompact: Story = {
  render: () => (
    <div data-density="compact">
      <Table fields={wrappingFields(4)} rows={WRAPPING_ROWS} grouping="status" onRowOpen={() => undefined} />
    </div>
  ),
}

/** Rows of different height are measured as they render: the window stays bounded and the keyboard reaches every row. */
export const VirtualisedWrapping: Story = {
  name: 'Virtualised, wrapping titles (10,000 rows)',
  render: () => <SelectableTable fields={wrappingFields(true)} rows={WRAPPING_BULK_ROWS} maxHeight={480} pinned={['title']} />,
}

export const VirtualisedWrappingGrouped: Story = {
  name: 'Virtualised, wrapping titles, grouped',
  render: () => <GroupedTable fields={wrappingFields(3)} rows={WRAPPING_BULK_ROWS} maxHeight={480} />,
}

/** A group header says more than its label: a muted description after the count and a passive summary before the sums. */
export const GroupDescriptionAndSummary: Story = {
  render: () => (
    <GroupedTable
      rows={workOrders}
      groupDescription={({key}) =>
        key === 'blocked' ? 'Waiting for material or a decision' : key === 'done' ? 'Closed and ready for invoicing' : undefined
      }
      groupSummary={({rows}) => {
        const unscheduled = rows.filter(row => row.due === null).length
        const overPlan = rows.filter(row => row.hoursBooked > row.hoursPlanned).length
        return (
          <>
            {unscheduled > 0 && <Badge compact>{unscheduled} unscheduled</Badge>}
            {overPlan > 0 && (
              <Badge compact tone="warning">
                {overPlan} over plan
              </Badge>
            )}
          </>
        )
      }}
    />
  ),
}

/**
 * Actions of a group in the actions column of its header: "Add" as an icon button, the rest in its menu. The label
 * keeps the default text of the group and puts the dot of its status before it.
 */
export const GroupActionsAndLabel: Story = {
  render: () => (
    <GroupedTable
      rows={workOrders}
      rowActions={rowActions}
      groupLabel={({field, key, label}) => {
        const tone = field.type === 'select' ? field.options.find(option => option.value === key)?.tone : undefined
        return (
          <span className="inline-flex items-center gap-2">
            <Badge variant="plain" tone={tone} iconOnly leading={<BadgeDot className="size-2" />}>
              {label}
            </Badge>
            {label}
          </span>
        )
      }}
      groupActions={({label}) => [
        {id: 'add', label: `Add an order to ${label}`, icon: AddIcon, primary: true, run: () => undefined},
        {id: 'assign', label: 'Assign all', run: () => undefined},
        {id: 'archive', label: 'Archive the group', run: () => undefined},
      ]}
    />
  ),
}

const emphasisFields = workOrderFields.map(field => {
  if (field.id === 'id') return {...field, opensRow: true}
  if (field.id === 'budget') return {...field, emphasis: true}
  if (field.id === 'hoursBooked') return {...field, hideZero: true}
  return field
})

/**
 * Three options of a field: the number opens the row like the title (`opensRow`), the budget stands out as a tinted
 * column (`emphasis`), and booked hours of 0 stay empty (`hideZero`) while the sums keep them.
 */
export const OpensRowEmphasisAndHiddenZero: Story = {
  render: () => <GroupedTable fields={emphasisFields} rows={workOrders} rowHref={row => `#${row.id}`} pinned={['id']} />,
}

/** Grouped by the month of the due date, the orders without one stand first (`noValueGroup: 'first'`). */
export const NoValueGroupFirst: Story = {
  render: () => (
    <Table
      fields={workOrderFields.map(field => (field.id === 'due' && field.type === 'date' ? {...field, groupBy: 'month' as const, noValueGroup: 'first' as const} : field))}
      rows={workOrders}
      grouping="due"
    />
  ),
}

interface SiteReport {
  id: string
  title: string
  notes: string | null
  files: {id: string; name: string}[]
  tags: string[]
}

const SITE_REPORT_FIELDS = defineFields<SiteReport>([
  {id: 'title', label: 'Title', type: 'text', primary: true, width: 200},
  {id: 'notes', label: 'Notes', type: 'richText', width: 320},
  {id: 'files', label: 'Files', type: 'files', width: 200},
  {
    id: 'tags',
    label: 'Tags',
    type: 'multiSelect',
    options: [{value: 'urgent', label: 'Urgent', tone: 'warning'}, {value: 'safety', label: 'Safety', tone: 'destructive'}],
    create: label => ({value: label, label}),
  },
])

const SITE_REPORTS: SiteReport[] = [
  {
    id: 'SR-1',
    title: 'Pump hall 2',
    notes: '# Leak at the pump\n\nThe **seal** of pump 3 leaks at [the valve](https://example.com/valve). Order *two* seals and check the pressure after the exchange.',
    files: [{id: 'f1', name: 'Offer seal exchange.pdf'}, {id: 'f2', name: 'Photo leak.jpg'}, {id: 'f3', name: 'Wiring plan.png'}],
    tags: ['urgent', 'night shift'],
  },
  {
    id: 'SR-2',
    title: 'Roof access',
    notes: '- [x] Ladder checked\n- [ ] Railing on the north side\n\n> Keep the hatch closed in wind',
    files: [{id: 'f4', name: 'Inspection report 2026-11.pdf'}],
    tags: ['safety'],
  },
  {id: 'SR-3', title: 'Lighting car park', notes: null, files: [], tags: []},
  {id: 'SR-4', title: 'Door controller', notes: 'Run `reset --hard` on the controller, then log the code.', files: [], tags: ['firmware']},
]

/**
 * Field types of a record in the table: rich text as its plain text in one line, files as the first name and the
 * number of the others (the full list for assistive technology and as a tooltip), tags as badges including values
 * that are no option. Below, the notes wrap into three lines.
 */
export const RichTextFilesAndTags: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <DataTable<SiteReport> fields={SITE_REPORT_FIELDS} rows={SITE_REPORTS} getRowId={row => row.id} />
      <DataTable<SiteReport>
        fields={SITE_REPORT_FIELDS.map(field => (field.type === 'richText' ? {...field, wrap: 3} : field))}
        rows={SITE_REPORTS}
        getRowId={row => row.id}
      />
    </div>
  ),
}

/** The select column and the actions column take 40 and 80 px, in both densities; a click anywhere in a select cell toggles its row. */
export const ControlColumns: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <SelectableTable rowActions={rowActions} pinned={['title']} />
      <div data-density="compact">
        <SelectableTable rowActions={rowActions} pinned={['title']} grouping="status" />
      </div>
    </div>
  ),
}

/**
 * Below 768 px the table is a list of cards. A long list is windowed against the page or the ancestor that scrolls
 * it: of 10,000 rows only the cards in view are in the DOM. On a wide screen this story is the virtualised table.
 */
export const NarrowCards: Story = {
  name: 'Card list on a narrow screen (10,000 rows)',
  render: () => <SelectableTable fields={wrappingFields(true)} rows={WRAPPING_BULK_ROWS} maxHeight={480} grouping="status" rowActions={rowActions} />,
}

interface Appointment {
  id: string
  title: string
  starts: string | null
  ends: string | null
}

const APPOINTMENT_FIELDS = defineFields<Appointment>([
  {id: 'title', label: 'Termin', type: 'text', primary: true},
  {id: 'starts', label: 'Beginn', type: 'datetime', editable: true},
  {id: 'ends', label: 'Ende (New York)', type: 'datetime', timeZone: 'America/New_York'},
])

const APPOINTMENTS: Appointment[] = [
  {id: 'A-1', title: 'Abnahme Pumpenhalle', starts: '2026-05-19T21:30:00Z', ends: '2026-05-19T23:00:00Z'},
  {id: 'A-2', title: 'Kick-off Dachsanierung', starts: '2026-05-19T22:30:00Z', ends: '2026-05-20T00:00:00Z'},
  {id: 'A-3', title: 'Lieferung Ersatzteile', starts: '2026-05-20T12:00:00+02:00', ends: '2026-05-20T11:00:00Z'},
  {id: 'A-4', title: 'Wartung Tor 3', starts: '2026-05-21T06:15:00Z', ends: '2026-05-21T08:00:00Z'},
  {id: 'A-5', title: 'Begehung Parkhaus', starts: '2026-05-27T07:00:00Z', ends: '2026-05-27T09:30:00Z'},
  {id: 'A-6', title: 'Offener Termin', starts: null, ends: null},
]

type AppointmentFilter = 'all' | 'today' | 'thisWeek'

// A fixed "today" so the filter does not follow the clock.
const APPOINTMENTS_TODAY = new Date(2026, 4, 20)

function AppointmentTable() {
  const [filter, setFilter] = useState<AppointmentFilter>('today')
  const [rows, setRows] = useState(APPOINTMENTS)
  const conditions: FilterCondition[] = filter === 'all' ? [] : [{field: 'starts', operator: 'eq', values: [`@${filter}`]}]
  const shown = applyFilters(rows, APPOINTMENT_FIELDS, conditions, {today: APPOINTMENTS_TODAY, timeZone: 'Europe/Berlin'})
  return (
    <UiI18nProvider {...de} timeZone="Europe/Berlin">
      <div className="flex flex-col gap-3">
        <SegmentedControl<AppointmentFilter>
          size="xs"
          className="self-start"
          aria-label="Beginn"
          value={filter}
          onChange={setFilter}
          options={[
            {value: 'all', label: 'Alle'},
            {value: 'today', label: 'Heute'},
            {value: 'thisWeek', label: 'Diese Woche'},
          ]}
        />
        <DataTable<Appointment>
          fields={APPOINTMENT_FIELDS}
          rows={shown}
          getRowId={row => row.id}
          sort={[{field: 'starts', direction: 'asc'}]}
          onCellCommit={({row, value}) => setRows(current => current.map(entry => (entry.id === row.id ? {...entry, starts: value as string | null} : entry)))}
        />
      </div>
    </UiI18nProvider>
  )
}

/**
 * A `datetime` column in the zone of the provider (Europe/Berlin), the end in the zone of its field (New York). The
 * filter "today" takes the whole day of 20 May in Berlin: 00:30 on the 20th is in, 23:30 on the 19th is not, though
 * both are the 19th in UTC. A cell edits day and time; Tab moves from the day to the time.
 */
export const DateTimeColumn: Story = {
  render: () => <AppointmentTable />,
}

/** Grouped by a `datetime` field: one group per day in the display zone. */
export const DateTimeGroupedByDay: Story = {
  render: () => (
    <UiI18nProvider {...de} timeZone="Europe/Berlin">
      <DataTable<Appointment> fields={APPOINTMENT_FIELDS} rows={APPOINTMENTS} getRowId={row => row.id} grouping="starts" sort={[{field: 'starts', direction: 'asc'}]} />
    </UiI18nProvider>
  ),
}

interface Objective {
  id: string
  title: string
  progress: number | null
  weight: number | null
  notes: string
}

const OBJECTIVE_FIELDS = defineFields<Objective>([
  {id: 'title', label: 'Objective', type: 'text', primary: true, editable: true, width: 200},
  {id: 'progress', label: 'Progress', type: 'percent', input: 'slider', display: 'bar', step: 5, editable: true, width: 180},
  {id: 'weight', label: 'Weight', type: 'number', input: 'rating', editable: true, width: 140},
  {id: 'notes', label: 'Notes', type: 'text', multiline: true, wrap: 2, editable: true, width: 260},
])

const OBJECTIVES: Objective[] = [
  {id: 'o-1', title: 'Migrate the archive', progress: 0.35, weight: 4, notes: 'Export done.\nImport waits for the new schema.'},
  {id: 'o-2', title: 'Train the support team', progress: 1, weight: 2, notes: 'Two sessions held.'},
  {id: 'o-3', title: 'Retire the old portal', progress: 0.8, weight: 5, notes: 'Redirects in place.\nDNS in two weeks.'},
]

function ObjectiveTable() {
  const [rows, setRows] = useState(OBJECTIVES)
  return (
    <DataTable<Objective>
      fields={OBJECTIVE_FIELDS}
      rows={rows}
      getRowId={row => row.id}
      onCellCommit={({row, field, value}) => setRows(current => current.map(entry => (entry.id === row.id ? {...entry, [field.id]: value} : entry)))}
    />
  )
}

/**
 * Editing a slider, a rating and a text of several lines in the cell. Enter opens; a slider moves under the arrow keys and saves
 * on Enter or when the pointer lets go, a rating saves a click at once, the text area breaks lines on Enter and saves on Cmd+Enter.
 * A typed character opens only the text.
 */
export const EditingSliderRatingLines: Story = {
  name: 'Editing a slider, a rating, several lines',
  render: () => <ObjectiveTable />,
}
