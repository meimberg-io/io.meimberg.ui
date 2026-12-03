// The record page (ST-03) with every zone on an invented service request. The
// stories differ in how the record saves, how many sections it has and the
// state it is in. Each one stands in an area with the height of the viewport,
// like the main area of the app frame, so the save bar sticks to its bottom.
// J and K page through the list, Escape goes back; below `lg` the property
// column moves under the main area. The request has a priority, a due date, an
// area as its context and a done flag, so the head leads with the tick-off
// circle and its meta row reads priority, due date, area and origin as chips.

import {useState} from 'react'
import type {Decorator, Meta, StoryObj} from '@storybook/react-vite'
import {expect, fireEvent, userEvent, within} from 'storybook/test'
import {z} from 'zod'
import {useCollection} from '../hooks/use-collection'
import {useRecordForm} from '../hooks/use-record-form'
import type {Action} from '../lib/actions'
import {defineFields, type FieldReference} from '../lib/fields'
import {actionInput, formValuesOf, type FormSaveResult} from '../lib/form'
import {recordPaging, SEPARATOR, type RecordArea, type RecordHistoryEntry, type RecordKpi, type RecordSection} from '../lib/record'
import type {RecordPageBaseProps, RecordSave} from '../lib/record-components'
import {CollectionSection} from '../organisms/CollectionSection'
import {CollectionTable} from '../organisms/CollectionTable'
import {RecordRows} from '../organisms/RecordRows'
import {CheckCircle2, Mail, Plus, UserRoundPlus} from '../particles/icons'
import {RecordPage} from './RecordPage'

/** An area with a definite height that scrolls, as the main area of `AppShell` is. */
const inMainArea: Decorator = Story => (
  <div className="h-svh overflow-auto">
    <Story />
  </div>
)

const meta: Meta = {
  title: '07 Templates/RecordPage',
  component: RecordPage,
  parameters: {layout: 'fullscreen'},
  decorators: [inMainArea],
}
export default meta

type Story = StoryObj

// --- Invented data ---------------------------------------------------------------

interface Part {
  item: string
  quantity: number | null
  price: number | null
  articleNumber?: string
  unit?: string
  delivery?: string | null
}

interface ServiceRequest {
  id: string
  number: string
  title: string
  description: string
  category: string | null
  location: string
  status: string
  priority: string | null
  area: string | null
  resolved: boolean
  owner: {id: string; label: string} | null
  due: string | null
  estimate: number | null
  tags: string[]
  costCentre: string
  approver: {id: string; label: string} | null
  supplier: string
  orderNumber: string
  warranty: boolean
  parts: Part[]
}

type RequestValues = Omit<ServiceRequest, 'id' | 'number' | 'status'>

const people = [
  {id: 'ana', label: 'Ana Lopez'},
  {id: 'ben', label: 'Ben Okafor'},
  {id: 'cleo', label: 'Cleo Brandt'},
]

const requestFields = defineFields<ServiceRequest>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'description', label: 'Description', type: 'richText', editable: true},
  {
    id: 'category',
    label: 'Category',
    type: 'select',
    editable: true,
    options: [
      {value: 'hardware', label: 'Hardware'},
      {value: 'software', label: 'Software'},
      {value: 'facility', label: 'Facility'},
    ],
  },
  {id: 'location', label: 'Location', type: 'text', editable: true},
  {
    id: 'priority',
    label: 'Priority',
    type: 'select',
    role: 'priority',
    editable: true,
    options: [
      {value: 'urgent', label: 'Urgent', pressure: 1},
      {value: 'high', label: 'High', pressure: 2},
      {value: 'normal', label: 'Normal', pressure: 3},
      {value: 'low', label: 'Low', pressure: 4},
    ],
  },
  {
    id: 'area',
    label: 'Area',
    type: 'select',
    role: 'context',
    editable: true,
    options: [
      {value: 'office', label: 'Office', tint: 'teal'},
      {value: 'warehouse', label: 'Warehouse', tint: 'indigo'},
      {value: 'shop', label: 'Shop floor', tint: 'green'},
    ],
  },
  {id: 'resolved', label: 'Resolved', type: 'boolean', role: 'done', editable: true},
  {id: 'owner', label: 'Owner', type: 'person', editable: true, options: people},
  {id: 'due', label: 'Due', type: 'date', role: 'due', editable: true},
  {id: 'estimate', label: 'Estimate', type: 'duration', editable: true},
  {
    id: 'tags',
    label: 'Tags',
    type: 'multiSelect',
    editable: true,
    options: [
      {value: 'printer', label: 'Printer'},
      {value: 'vendor', label: 'Vendor'},
      {value: 'floor-2', label: 'Floor 2'},
    ],
  },
  {id: 'costCentre', label: 'Cost centre', type: 'text', editable: true},
  {id: 'approver', label: 'Approver', type: 'person', editable: true, options: people},
  {id: 'supplier', label: 'Supplier', type: 'text', editable: true},
  {id: 'orderNumber', label: 'Order number', type: 'text', editable: true},
  {id: 'warranty', label: 'Under warranty', type: 'boolean', editable: true},
])

const partFields = defineFields<Part>([
  {id: 'item', label: 'Item', type: 'text', editable: true, width: 260},
  {id: 'quantity', label: 'Quantity', type: 'number', editable: true, aggregate: 'sum'},
  {id: 'price', label: 'Price', type: 'currency', currency: 'EUR', editable: true, aggregate: 'sum'},
])

const serviceRequest: ServiceRequest = {
  id: 'SR-10423',
  number: 'SR-10423',
  title: 'Printer on floor 2 jams on every second page',
  description: 'Since Monday the printer next to the kitchen **jams** on every second page.\n\n- Paper tray 2 is affected\n- Tray 1 prints fine',
  category: 'hardware',
  location: 'Floor 2, kitchen',
  status: 'active',
  priority: 'urgent',
  area: 'office',
  resolved: false,
  owner: people[1],
  due: '2026-11-27',
  estimate: 90,
  tags: ['printer', 'floor-2'],
  costCentre: 'CC-4100',
  approver: people[2],
  supplier: 'Office Supply Partners',
  orderNumber: 'PO-58122',
  warranty: true,
  parts: [
    {item: 'Fuser unit', quantity: 1, price: 189, articleNumber: 'FU-4410-02', unit: 'piece', delivery: '2026-12-01'},
    {item: 'Pickup roller', quantity: 2, price: 24, articleNumber: 'PR-0112', unit: 'piece', delivery: '2026-12-01'},
    {item: 'Service call, flat rate', quantity: 1, price: 95, articleNumber: 'SV-FLAT', unit: 'flat', delivery: null},
  ],
}

const requestSchema = z.object({
  title: z.string().min(5, 'Describe the request in a few words'),
  description: z.string(),
  category: z.string().nullable(),
  location: z.string().min(1, 'Name the location'),
  priority: z.string().nullable(),
  area: z.string().nullable(),
  resolved: z.boolean(),
  owner: z.object({id: z.string(), label: z.string()}).nullable(),
  due: z.string().nullable(),
  estimate: z.number().nullable(),
  tags: z.array(z.string()),
  costCentre: z.string().regex(/^CC-\d{4}$/, 'Use the form CC-1234'),
  approver: z.object({id: z.string(), label: z.string()}).nullable(),
  supplier: z.string(),
  orderNumber: z.string(),
  warranty: z.boolean(),
  parts: z.array(
    z.object({
      item: z.string().min(1, 'Name the item'),
      quantity: z.number({message: 'Enter a quantity'}).positive('Enter a quantity above zero'),
      price: z.number({message: 'Enter a price'}).min(0, 'A price cannot be negative'),
      articleNumber: z.string().optional(),
      unit: z.string().optional(),
      delivery: z.string().nullable().optional(),
    }),
  ),
})

const NOW = new Date('2026-11-29T12:00:00+01:00')
const now = () => NOW

const historyEntries: RecordHistoryEntry[] = [
  {id: 'h5', kind: 'message', at: '2026-11-29T10:12:00+01:00', author: people[1], text: 'The fuser unit is ordered, delivery on **Tuesday**.'},
  {id: 'h4', kind: 'change', at: '2026-11-29T09:40:00+01:00', author: people[1], changes: [{field: 'priority', from: 'normal', to: 'urgent'}]},
  {id: 'h3', kind: 'change', at: '2026-11-28T15:05:00+01:00', author: people[0], changes: [{field: 'owner', from: null, to: people[1]}, {field: 'due', from: null, to: '2026-11-27'}]},
  {id: 'h2', kind: 'message', at: '2026-11-28T14:58:00+01:00', author: people[0], text: 'Tray 1 prints fine, tray 2 jams. Probably the pickup roller.'},
  {id: 'h1', kind: 'event', at: '2026-11-27T08:30:00+01:00', text: 'Created from an e-mail', icon: Mail},
]

/** The head's meta row: priority, due date and area as chips of their role, and where the request came from. */
const requestMeta: RecordPageBaseProps['meta'] = [
  {kind: 'field', name: 'priority', readOnly: true},
  {kind: 'field', name: 'due', readOnly: true},
  {kind: 'field', name: 'area', readOnly: true},
  {kind: 'origin', label: 'Mail', icon: Mail, reference: 'MSG-4471'},
]

const listIds = ['SR-10419', 'SR-10420', 'SR-10421', 'SR-10422', 'SR-10423', 'SR-10424', 'SR-10425']

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

const saveFieldOnServer = async (): Promise<FormSaveResult> => {
  await wait(500)
  return {ok: true}
}

/** A server that also checks across fields: an order number needs a supplier, and the cost centre must exist. */
async function submitOnServer(values: RequestValues): Promise<FormSaveResult> {
  await wait(700)
  const fieldErrors: Record<string, string[]> = {}
  if (values.costCentre !== 'CC-4100') fieldErrors.costCentre = ['This cost centre does not exist']
  if (values.orderNumber !== '' && values.supplier === '') fieldErrors.supplier = ['An order needs a supplier']
  if (Object.keys(fieldErrors).length > 0) return {ok: false, message: 'The request was not saved.', fieldErrors}
  return {ok: true}
}

// --- Actions --------------------------------------------------------------------

interface HandOver {
  owner: {id: string; label: string} | null
  note: string
}

const handOver: Action = {
  id: 'hand-over',
  label: 'Hand over',
  icon: UserRoundPlus,
  input: actionInput<HandOver>({
    description: 'The new owner gets a message with the note.',
    fields: defineFields<HandOver>([
      {id: 'owner', label: 'New owner', type: 'person', options: people},
      {id: 'note', label: 'Note', type: 'text'},
    ]),
    schema: z.object({owner: z.object({id: z.string(), label: z.string()}, {message: 'Choose the new owner'}), note: z.string()}),
    submit: async () => {
      await wait(500)
      return {ok: true}
    },
  }),
}

const headerActions: Action[] = [
  {id: 'resolve', label: 'Resolve', icon: CheckCircle2, run: () => {}},
  handOver,
  {id: 'duplicate', label: 'Duplicate', run: () => {}},
  {id: 'print', label: 'Print', run: () => {}},
]

interface TimeBooking {
  minutes: number | null
  activity: string
}

const bookTime: Action = {
  id: 'book-time',
  label: 'Book time',
  input: actionInput<TimeBooking>({
    submitLabel: 'Book',
    fields: defineFields<TimeBooking>([
      {id: 'minutes', label: 'Time', type: 'duration'},
      {id: 'activity', label: 'Activity', type: 'text'},
    ]),
    schema: z.object({minutes: z.number({message: 'Enter the time'}).positive('Enter the time'), activity: z.string().min(1, 'Name the activity')}),
    submit: async () => {
      await wait(500)
      return {ok: true}
    },
  }),
}

// --- Page -----------------------------------------------------------------------

interface WorkLogEntry {
  id: string
  date: string
  person: {id: string; label: string}
  activity: string
  minutes: number
}

const workLogFields = defineFields<WorkLogEntry>([
  {id: 'date', label: 'Date', type: 'date'},
  {id: 'person', label: 'Person', type: 'person', options: people},
  {id: 'activity', label: 'Activity', type: 'text', primary: true},
  {id: 'minutes', label: 'Time', type: 'duration', aggregate: 'sum'},
])

const workLog: WorkLogEntry[] = [
  {id: 'w1', date: '2026-11-28', person: people[0], activity: 'Diagnosis at the device', minutes: 30},
  {id: 'w2', date: '2026-11-29', person: people[1], activity: 'Ordered spare parts', minutes: 15},
]

function useWorkLog() {
  return useCollection<WorkLogEntry>({id: 'work-log', fields: workLogFields, rows: workLog, getRowId: entry => entry.id})
}

const kpis: RecordKpi[] = [
  {label: 'Time booked', value: '0:45', of: '2:00', progress: 0.375},
  {label: 'Estimate left', value: '1:15'},
  {label: 'Parts', value: '237 €'},
  {label: 'Open for', value: '2 days', tone: 'warning'},
  {label: 'Visits', value: 3, hint: 'last 6 weeks', trend: [0, 1, 0, 1, 0, 1], delta: {value: 1, direction: 'up', isPositive: false}, comparison: 'vs. previous 6 weeks'},
]

const historySection: RecordSection = {
  id: 'history',
  title: 'History',
  history: {
    entries: historyEntries,
    timeZone: 'Europe/Berlin',
    now,
    compose: {
      author: people[2],
      submit: async () => {
        await wait(400)
        return {ok: true}
      },
    },
  },
}

type PageOverrides = Partial<RecordPageBaseProps>

interface RequestPageProps extends PageOverrides {
  save: RecordSave<RequestValues, RequestValues>
  /** Builds the sections with the work log of the page. */
  sectionsWith?: (workLogSection: RecordSection) => RecordSection[]
}

function RequestPage({save, sectionsWith = defaultSections, ...props}: RequestPageProps) {
  const [current, setCurrent] = useState(serviceRequest.id)
  const form = useRecordForm<ServiceRequest, RequestValues>({
    fields: requestFields,
    record: serviceRequest,
    recordKey: serviceRequest.id,
    defaultValues: {...(formValuesOf(requestFields, serviceRequest) as RequestValues), parts: serviceRequest.parts},
    schema: requestSchema,
    save,
    today: NOW,
  })
  const collection = useWorkLog()
  const workLogSection: RecordSection = {
    id: 'work-log',
    title: 'Work log',
    framed: false,
    content: (
      <CollectionSection framed title="Work log" collection={collection} actions={[{id: 'add-time', label: 'Add', run: () => {}}]}>
        <CollectionTable aria-label="Work log" />
      </CollectionSection>
    ),
  }
  const paging = recordPaging(listIds, current)
  return (
    <RecordPage
      form={form}
      identifier={serviceRequest.number}
      title={serviceRequest.title}
      titleField="title"
      status={[{kind: 'badge', label: 'In progress', tone: 'info', dot: true}]}
      meta={requestMeta}
      actions={headerActions}
      back={{label: 'Service requests', onClick: () => {}}}
      paging={paging === null ? null : {...paging, onNavigate: setCurrent}}
      kpis={kpis}
      sections={[
        ...sectionsWith(workLogSection),
        ...(props.areas === undefined ? [historySection] : []),
      ]}
      properties={{
        fields: ['priority', 'owner', {field: 'due', actions: ['now', 'clear']}, 'estimate', 'area', 'tags'],
      }}
      {...props}
    />
  )
}

const partsSection: RecordSection = {
  id: 'parts',
  title: 'Spare parts',
  content: (
    <RecordRows<Part>
      name="parts"
      fields={partFields}
      createRow={() => ({item: '', quantity: 1, price: 0})}
      rowLabel={(row, index) => row.item || `Part ${index + 1}`}
      aria-label="Spare parts"
    />
  ),
}

function defaultSections(workLogSection: RecordSection): RecordSection[] {
  return [
    {id: 'request', title: 'Request', fields: ['description']},
    {id: 'classification', title: 'Classification', width: 'half', fields: ['category', 'location']},
    {id: 'booking', title: 'Book time', width: 'half', action: bookTime},
    {id: 'purchasing', title: 'Purchasing', columns: 3, fields: ['costCentre', 'approver', 'supplier', 'orderNumber', 'warranty']},
    partsSection,
    workLogSection,
  ]
}

/** The parts with every column: too wide for the main area beside the property column. */
const widePartFields = defineFields<Part>([
  {id: 'item', label: 'Item', type: 'text', editable: true, width: 260, wrap: true},
  {id: 'articleNumber', label: 'Article number', type: 'text', editable: true, width: 150},
  {
    id: 'unit',
    label: 'Unit',
    type: 'select',
    editable: true,
    width: 120,
    options: [
      {value: 'piece', label: 'Piece'},
      {value: 'flat', label: 'Flat rate'},
    ],
  },
  {id: 'quantity', label: 'Quantity', type: 'number', editable: true, width: 110},
  {id: 'price', label: 'Unit price', type: 'currency', currency: 'EUR', decimals: 2, editable: true, width: 130},
  {
    id: 'amount',
    label: 'Amount',
    type: 'currency',
    currency: 'EUR',
    decimals: 2,
    width: 130,
    aggregate: 'sum',
    value: part => (part.quantity === null || part.price === null ? null : part.quantity * part.price),
  },
  {id: 'delivery', label: 'Delivery', type: 'date', editable: true, width: 140},
])

/** The parts as a wide child table under the main area and the property column, numbered and reorderable. */
function sectionsWithWideParts(workLogSection: RecordSection): RecordSection[] {
  return [
    {id: 'request', title: 'Request', fields: ['description']},
    {id: 'classification', title: 'Classification', columns: 2, fields: ['category', 'location']},
    {
      id: 'parts',
      title: 'Spare parts',
      description: 'The sum of the parts is charged with the request.',
      placement: 'below',
      content: (
        <RecordRows<Part>
          name="parts"
          fields={widePartFields}
          createRow={() => ({item: '', quantity: 1, price: 0, articleNumber: '', unit: 'piece', delivery: null})}
          rowLabel={(row, index) => row.item || `Part ${index + 1}`}
          numbered
          reorderable
          aria-label="Spare parts"
          labels={{add: 'Add part', delete: 'Delete part', rowCount: '{count} parts', rowCountOne: '{count} part'}}
        />
      ),
    },
    {...workLogSection, placement: 'below'},
  ]
}

/** Nine sections: the page groups them into tabs, the two purchasing sections share one. */
function nineSections(workLogSection: RecordSection): RecordSection[] {
  return [
    {id: 'request', title: 'Request', fields: ['description']},
    {id: 'classification', title: 'Classification', columns: 2, fields: ['category', 'location']},
    {id: 'purchasing', title: 'Purchasing', tab: 'Purchasing', width: 'half', fields: ['costCentre', 'approver']},
    {id: 'supplier', title: 'Supplier', tab: 'Purchasing', width: 'half', fields: ['supplier', 'orderNumber', 'warranty']},
    partsSection,
    {id: 'booking', title: 'Book time', action: bookTime},
    workLogSection,
    {id: 'documents', title: 'Documents', content: <p className="body-sm text-muted-foreground">No documents attached yet.</p>},
    {id: 'notes', title: 'Internal notes', content: <p className="body-sm text-muted-foreground">Only the service team sees this section.</p>},
  ]
}

// --- Stories --------------------------------------------------------------------

/**
 * Saves per field: a field reads as text and becomes its input on click, Enter or F2; it saves when the user is
 * done with it. No save bar. The title is edited in place; J and K page through the list.
 */
export const PerField: Story = {
  render: () => <RequestPage save={{mode: 'field', saveField: saveFieldOnServer, saveRow: saveFieldOnServer}} />,
}

/**
 * Saves explicitly: the inputs stand open, the save bar appears with the first change, Cmd+S saves. The server
 * refuses the changed cost centre and an order number without supplier; the overview above the sections jumps to
 * each field.
 */
export const ExplicitWithServerErrors: Story = {
  render: () => <RequestPage save={{mode: 'explicit', submit: submitOnServer}} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement)
    // `userEvent.type` loses its text when the browser window has no system focus: Chrome then fires no focus event,
    // user-event never wraps the field's value setter, and React's value tracker swallows the input event. The values
    // come as input events instead.
    fireEvent.input(await canvas.findByLabelText('Cost centre'), {target: {value: 'CC-4999'}})
    fireEvent.input(canvas.getByLabelText('Supplier'), {target: {value: ''}})
    await userEvent.click(await canvas.findByRole('button', {name: 'Save'}))
    const summary = await canvas.findByRole('alert', {}, {timeout: 3000})
    await expect(summary).toHaveTextContent('The request was not saved.')
    await expect(within(summary).getByRole('button', {name: /Cost centre/})).toBeInTheDocument()
  },
}

/** People on leave this week; the page knows it, the definitions do not. */
const AWAY = new Set(['ben'])

const availability = (reference: FieldReference) => (
  <span className="flex min-w-0 items-center gap-2">
    <span aria-hidden className={AWAY.has(reference.id) ? 'size-2 shrink-0 rounded-full bg-warning' : 'size-2 shrink-0 rounded-full bg-success'} />
    <span className="truncate">{reference.label}</span>
    {AWAY.has(reference.id) && <span className="caption text-muted-foreground">away</span>}
  </span>
)

function sectionsWithRendering(workLogSection: RecordSection): RecordSection[] {
  const purchasing: RecordSection = {
    id: 'purchasing',
    title: 'Purchasing',
    columns: 3,
    fields: ['costCentre', {field: 'approver', renderOption: availability, renderValue: availability}, 'supplier', 'orderNumber', 'warranty'],
  }
  return defaultSections(workLogSection).map(section => (section.id === purchasing.id ? purchasing : section))
}

/**
 * The rendering of a field at its place (gap 85): the approver shows who is away, in the list and as the chosen
 * value, and the estimate its share of a two-hour budget. The definitions stay data without JSX.
 */
export const RenderingAtPlacement: Story = {
  render: () => (
    <RequestPage
      save={{mode: 'explicit', submit: submitOnServer}}
      sectionsWith={sectionsWithRendering}
      properties={{
        fields: ['priority', 'owner', 'due', {field: 'estimate', suffix: value => (typeof value === 'number' ? `${Math.round((value / 120) * 100)} % of 2:00` : null)}, 'area', 'tags'],
      }}
    />
  ),
}

/** Nine sections, from the eighth on in tabs; Supplier shares the tab of Purchasing. Errors jump into closed tabs. */
export const WithTabs: Story = {
  render: () => <RequestPage save={{mode: 'explicit', submit: submitOnServer}} sectionsWith={nineSections} kpis={undefined} />,
}

/** The tabs on a narrow screen: those that do not fit move into "More"; a tab with an error shows a mark. */
export const WithTabsNarrow: Story = {
  globals: {viewport: {value: 'mobile1', isRotated: false}},
  render: () => <RequestPage save={{mode: 'explicit', submit: submitOnServer}} sectionsWith={nineSections} kpis={undefined} />,
}

/**
 * A section with `placement: 'below'` stands under the main area and the property column across the whole width of
 * the page, so a wide child table shows its columns instead of scrolling beside the property column. Below `lg` it
 * follows the property column.
 */
export const WideChildTable: Story = {
  name: 'Wide child table below',
  render: () => <RequestPage save={{mode: 'explicit', submit: submitOnServer}} sectionsWith={sectionsWithWideParts} />,
}

/** Below `lg` every section takes the full width and the property column stands under the main area. */
export const Narrow: Story = {
  globals: {viewport: {value: 'mobile1', isRotated: false}},
  render: () => <RequestPage save={{mode: 'field', saveField: saveFieldOnServer, saveRow: saveFieldOnServer}} />,
}

/** The record loads: back link and paging stand, the zones show placeholders. */
export const Loading: Story = {
  render: () => <RequestPage save={{mode: 'field', saveField: saveFieldOnServer}} loading title="" />,
}

/** Loading failed; the retry runs the app's loader. */
export const LoadError: Story = {
  render: () => <RequestPage save={{mode: 'field', saveField: saveFieldOnServer}} error={{onRetry: () => {}}} title="" />,
}

/** The record does not exist; the user pages on or goes back to the list. */
export const NotFound: Story = {
  render: () => <RequestPage save={{mode: 'field', saveField: saveFieldOnServer}} notFound title="" />,
}

/**
 * Two thirds beside a third and three quarters beside a quarter (gaps 64 and 73), on twelve columns from `lg`. The
 * work log is a framed collection section, its actions an icon and a link. Placed directly as content the page takes
 * it as its frame; inside a component of the app, as here, the section says `framed: false`.
 */
function sectionsInThirds(): RecordSection[] {
  return [
    {id: 'request', title: 'Request', width: 'twoThirds', fields: ['description']},
    {id: 'classification', title: 'Classification', width: 'third', fields: ['category', 'location']},
    {id: 'work-log', title: 'Work log', width: 'threeQuarters', framed: false, content: <FramedWorkLog />},
    {id: 'booking', title: 'Book time', width: 'quarter', action: bookTime},
  ]
}

function FramedWorkLog() {
  const collection = useWorkLog()
  return (
    <CollectionSection
      framed
      title="Work log"
      description="Every booking on this request."
      collection={collection}
      actions={[
        {id: 'all', label: 'Show all', href: '#work-log', link: true},
        {id: 'add-time', label: 'Add booking', icon: Plus, iconOnly: true, run: () => {}},
      ]}
    >
      <CollectionTable aria-label="Work log" />
    </CollectionSection>
  )
}

export const SectionsInThirdsAndQuarters: Story = {
  render: () => <RequestPage save={{mode: 'field', saveField: saveFieldOnServer}} sectionsWith={sectionsInThirds} properties={undefined} kpis={undefined} />,
}

const requestAreas: RecordArea[] = [
  {id: 'request', title: 'The request', description: 'What was reported and where it belongs.'},
  {id: 'purchasing', title: 'Purchasing', columns: 3},
  {id: 'work', title: 'Work', columns: ['fill', 'side']},
  {id: 'log', title: 'Log'},
]

/** Every section names its area; `purchasing` and `work` stand in columns, the others in rows of twelve columns. */
function sectionsInAreas(workLogSection: RecordSection): RecordSection[] {
  return [
    {id: 'request', area: 'request', title: 'Request', width: 'twoThirds', fields: ['description']},
    {id: 'classification', area: 'request', title: 'Classification', width: 'third', fields: ['category', 'location']},
    {id: 'costs', area: 'purchasing', title: 'Costs', column: 1, fields: ['costCentre', 'approver']},
    {id: 'supply', area: 'purchasing', title: 'Supply', column: 2, fields: ['supplier', 'orderNumber']},
    {id: 'terms', area: 'purchasing', title: 'Terms', column: 3, fields: ['warranty']},
    {...workLogSection, area: 'work', column: 1},
    {id: 'booking', area: 'work', title: 'Book time', column: 2, action: bookTime},
    {
      id: 'history',
      area: 'log',
      title: 'History',
      history: {entries: historyEntries, timeZone: 'Europe/Berlin', now},
    },
  ]
}

/**
 * Areas group the cards under headings without a card of their own. An area with `columns` stacks its cards in
 * columns: three equal ones for the purchasing, and a wide one with a side column of the property column's width for
 * the work, whose last cards grow to the bottom of the area. Narrower than `lg` everything stacks in section order.
 */
export const AreasAndColumns: Story = {
  render: () => <RequestPage save={{mode: 'explicit', submit: submitOnServer}} sectionsWith={sectionsInAreas} areas={requestAreas} properties={undefined} kpis={undefined} />,
}

function sectionsWithLabelColumn(): RecordSection[] {
  return [
    {
      id: 'purchasing',
      title: 'Purchasing',
      layout: 'inline',
      fields: [
        'costCentre',
        'approver',
        SEPARATOR,
        'supplier',
        'orderNumber',
        SEPARATOR,
        {field: 'estimate', collapsed: true},
        {field: 'due', collapsed: true},
        {field: 'warranty', collapsed: true},
      ],
    },
  ]
}

/**
 * `layout: 'inline'` puts one label column over the whole card: as wide as the longest label, at most 40 %, labels
 * right-aligned; below a card width of 28rem the labels stand above their fields. `SEPARATOR` splits the card into
 * sub-groups by a hairline. Adjacent empty fields shown on request (`collapsed`) stand as one row naming their
 * labels with "empty"; a click opens all of them, and a field with a value always stands open.
 */
export const LabelColumnSeparatorAndCollapsedGroup: Story = {
  render: () => <RequestPage save={{mode: 'explicit', submit: submitOnServer}} sectionsWith={sectionsWithLabelColumn} properties={undefined} kpis={undefined} />,
}

function sectionsWithFooter(): RecordSection[] {
  return [
    {
      id: 'request',
      title: 'Request',
      fields: ['description'],
      footer: ['owner', 'approver', 'tags'],
    },
  ]
}

/**
 * `footer` names fields that classify the content: they stand in one row at the foot of the card, below a hairline, on
 * the surface of the card's head. Tag fields among `fields` move there on their own.
 */
export const CardFooter: Story = {
  render: () => <RequestPage save={{mode: 'explicit', submit: submitOnServer}} sectionsWith={sectionsWithFooter} properties={undefined} kpis={undefined} />,
}

/**
 * With `framedHeader` the key figures (`kpis`: label, value, `of`, `progress`, `tone`, and `hint`, `trend` and `delta`
 * for a figure over time) stand as a strip inside the header's card under the identity line; without it as tiles above
 * the sections. They are computed, never editable.
 */
export const KeyFiguresInFramedHeader: Story = {
  render: () => <RequestPage save={{mode: 'explicit', submit: submitOnServer}} framedHeader />,
}

/**
 * Without a form (gap 67) the page reads: every field shows its value, also those the definitions mark editable, the
 * title is no input, and there is no save bar. Header actions, the pinned booking and the history work.
 */
export const ReadOnly: Story = {
  render: () => (
    <RecordPage
      fields={requestFields}
      record={serviceRequest}
      identifier={serviceRequest.number}
      title={serviceRequest.title}
      titleField="title"
      status={[{kind: 'badge', label: 'In progress', tone: 'info', dot: true}]}
      meta={requestMeta}
      actions={headerActions}
      back={{label: 'Service requests', onClick: () => {}}}
      sections={[
        {id: 'request', title: 'Request', width: 'twoThirds', fields: ['description']},
        {id: 'classification', title: 'Classification', width: 'third', fields: ['category', 'location']},
        {id: 'purchasing', title: 'Purchasing', columns: 3, fields: ['costCentre', 'approver', 'supplier', 'orderNumber', 'warranty']},
        {id: 'booking', title: 'Book time', action: bookTime},
        {id: 'history', title: 'History', history: {entries: historyEntries, timeZone: 'Europe/Berlin', now}},
      ]}
      properties={{fields: ['priority', 'owner', 'due', 'estimate', 'area', 'tags']}}
    />
  ),
}
