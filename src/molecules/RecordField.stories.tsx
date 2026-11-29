import type {Meta, StoryObj} from '@storybook/react-vite'
import type {ReactNode} from 'react'
import {z} from 'zod'
import {useRecordForm} from '../hooks/use-record-form'
import {formatPercent} from '../lib/format'
import {defineFields, type FieldOption} from '../lib/fields'
import type {FieldAction, FormSaveResult} from '../lib/form'
import type {RecordSave} from '../lib/record-components'
import {Plus} from '../particles/icons'
import {Form} from './Form'
import {FormErrorSummary} from './FormErrorSummary'
import {RecordField} from './RecordField'
import {RecordFields} from './RecordFields'
import {SaveBar} from './SaveBar'

const meta: Meta<typeof RecordField> = {
  title: '03 Molecules/RecordField',
  component: RecordField,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

interface Ticket {
  id: string
  title: string
  status: string | null
  due: string | null
  area: string | null
  list: string | null
  hours: number | null
  description: string
  number: string
}

type TicketValues = Omit<Ticket, 'id'>

const areas: FieldOption[] = [
  {value: 'it', label: 'IT'},
  {value: 'facilities', label: 'Facilities'},
]

const listsByArea: Record<string, FieldOption[]> = {
  it: [
    {value: 'printers', label: 'Printers'},
    {value: 'network', label: 'Network'},
  ],
  facilities: [
    {value: 'rooms', label: 'Meeting rooms'},
    {value: 'parking', label: 'Parking'},
  ],
}

const fields = defineFields<Ticket>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    editable: true,
    options: [
      {value: 'open', label: 'Open', tone: 'info'},
      {value: 'waiting', label: 'Waiting', tone: 'warning'},
      {value: 'done', label: 'Done', tone: 'success'},
    ],
  },
  {id: 'due', label: 'Due', type: 'date', editable: true},
  {id: 'area', label: 'Area', type: 'select', editable: true, options: areas},
  {
    id: 'list',
    label: 'List',
    type: 'select',
    editable: true,
    dependsOn: 'area',
    options: Object.values(listsByArea).flat(),
    optionsFor: context => listsByArea[String(context.area)] ?? [],
  },
  {id: 'hours', label: 'Hours', type: 'number', decimals: 1, unit: 'h', editable: true},
  {id: 'description', label: 'Description', type: 'richText', editable: true},
  {id: 'number', label: 'Number', type: 'text'},
])

const schema = z.object({
  title: z.string().min(3, 'Enter at least three characters'),
  status: z.string().nullable(),
  due: z.string().nullable(),
  area: z.string().nullable(),
  list: z.string().nullable(),
  hours: z.number().min(0, 'Hours cannot be negative').nullable(),
  description: z.string(),
  number: z.string(),
})

const ticket: Ticket = {
  id: 'T-1042',
  title: 'Printer on floor 3 jams',
  status: 'open',
  due: '2026-12-04',
  area: 'it',
  list: 'printers',
  hours: 1.5,
  description: 'Paper jams **every morning** after the first print job.',
  number: 'T-1042',
}

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

/** A server that refuses the title `taken`. */
async function server(values: Partial<TicketValues>): Promise<FormSaveResult> {
  await wait(700)
  if (values.title === 'taken') return {ok: false, fieldErrors: {title: ['A ticket with this title exists']}}
  return {ok: true}
}

const assign: FieldAction = {id: 'create-list', label: 'New list', icon: Plus, run: () => window.alert('The app opens its own dialog here.')}

function TicketForm({save, children}: {save: RecordSave<TicketValues, TicketValues>; children: ReactNode}) {
  const form = useRecordForm<Ticket, TicketValues>({fields, record: ticket, schema, save})
  return (
    <div className="w-[560px] rounded-lg border border-border bg-card">
      <Form form={form} className="flex flex-col gap-4 p-6">
        <FormErrorSummary />
        {children}
        {form.saveMode === 'explicit' && <SaveBar position="static" />}
      </Form>
    </div>
  )
}

const perField: RecordSave<TicketValues, TicketValues> = {mode: 'field', saveField: ({name, value}) => server({[name]: value})}
const explicit: RecordSave<TicketValues, TicketValues> = {mode: 'explicit', submit: values => server(values)}

/** Reads as text; click, Enter or F2 opens the input, which saves when the user is done. The title `taken` fails. */
export const QuietPerField: Story = {
  render: () => (
    <TicketForm save={perField}>
      <RecordField name="number" />
      <RecordField name="title" />
      <RecordField name="status" />
      <RecordField name="due" actions={['now', 'clear']} />
      <RecordField name="area" />
      <RecordField name="list" actions={[assign]} hint="depends on the area" />
      <RecordField name="hours" placeholder="Not booked yet" />
      <RecordField name="description" />
    </TicketForm>
  ),
}

/** The inputs stand open and save with the bar. */
export const OpenExplicit: Story = {
  render: () => (
    <TicketForm save={explicit}>
      <RecordField name="number" />
      <RecordField name="title" required />
      <RecordField name="status" />
      <RecordField name="due" actions={['now', 'clear']} />
      <RecordField name="area" />
      <RecordField name="list" />
      <RecordField name="description" />
    </TicketForm>
  ),
}

/** Label in a column beside the value, as in a property column. */
export const Inline: Story = {
  render: () => (
    <TicketForm save={perField}>
      <RecordField name="status" layout="inline" />
      <RecordField name="due" layout="inline" actions={['now']} />
      <RecordField name="area" layout="inline" />
      <RecordField name="list" layout="inline" />
      <RecordField name="hours" layout="inline" />
    </TicketForm>
  ),
}

/** A field that waits for the field it depends on. */
export const Locked: Story = {
  render: () => {
    function Unassigned() {
      const form = useRecordForm<Ticket, TicketValues>({fields, record: {...ticket, area: null, list: null}, schema, save: perField})
      return (
        <div className="w-[560px] rounded-lg border border-border bg-card">
          <Form form={form} className="flex flex-col gap-4 p-6">
            <RecordField name="area" />
            <RecordField name="list" />
          </Form>
        </div>
      )
    }
    return <Unassigned />
  },
}

/** Each field as a compact chip, as in the property row of a dialog. */
export const Chips: Story = {
  render: () => (
    <TicketForm save={explicit}>
      <div className="flex flex-wrap gap-2">
        <RecordField name="status" appearance="chip" />
        <RecordField name="due" appearance="chip" />
        <RecordField name="area" appearance="chip" />
        <RecordField name="hours" appearance="chip" />
      </div>
    </TicketForm>
  ),
}

interface Booking {
  id: string
  task: string
  minutes: number | null
  totalMinutes: number
  progress: number | null
  weight: number | null
  summary: string
}

type BookingValues = Omit<Booking, 'id' | 'totalMinutes'>

const bookingFields = defineFields<Booking>([
  {id: 'task', label: 'Task', type: 'text', editable: true},
  {
    id: 'minutes',
    label: 'Effort',
    type: 'duration',
    editable: true,
    // The share of the effort in the total of the order, from the draft as the user types.
    suffix: (value, row) => (typeof value === 'number' && row !== undefined ? `${formatPercent(value / row.totalMinutes, {locale: 'en-US'})} of the order` : null),
  },
  {id: 'progress', label: 'Progress', type: 'percent', input: 'slider', display: 'bar', step: 5, editable: true},
  {id: 'weight', label: 'Weight', type: 'number', input: 'rating', editable: true},
  {id: 'summary', label: 'Summary', type: 'text', multiline: 4, editable: true},
])

const booking: Booking = {
  id: 'B-1',
  task: 'Migrate the archive',
  minutes: 150,
  totalMinutes: 1200,
  progress: 0.35,
  weight: 4,
  summary: 'Export done.\nImport waits for the new schema.',
}

function BookingForm({mode, children}: {mode: 'field' | 'explicit'; children: ReactNode}) {
  const form = useRecordForm<Booking, BookingValues>({
    fields: bookingFields,
    record: booking,
    save: mode === 'field' ? {mode: 'field', saveField: async () => wait(400)} : {mode: 'explicit', submit: async () => wait(400)},
  })
  return (
    <div className="w-[560px] rounded-lg border border-border bg-card">
      <Form form={form} className="flex flex-col gap-4 p-6">
        {children}
        {form.saveMode === 'explicit' && <SaveBar position="static" />}
      </Form>
    </div>
  )
}

/**
 * The inputs of gaps 61, 62, 71 and 72 at a record: a slider that reads as a bar, a rating that stands open, a text of several lines
 * that keeps its breaks, and a passive `suffix` beside the effort that follows the draft.
 */
export const SliderRatingSuffix: Story = {
  name: 'Slider, rating, several lines, suffix',
  render: () => (
    <BookingForm mode="field">
      <RecordField name="task" />
      <RecordField name="minutes" />
      <RecordField name="progress" />
      <RecordField name="weight" />
      <RecordField name="summary" />
    </BookingForm>
  ),
}

/** Gap 75: in a form whose inputs stand open, one long text reads quietly with its pencil through `presentation` at its placement. */
export const QuietFieldInExplicitForm: Story = {
  name: 'One quiet field in an explicit form',
  render: () => (
    <BookingForm mode="explicit">
      <RecordFields fields={['task', 'minutes', 'progress', {field: 'summary', presentation: 'quiet'}]} />
    </BookingForm>
  ),
}

/**
 * Gap 79: `labelHidden` at the placement hides the label from sight; it stays the accessible name of the input. A row
 * of a list shows its slider and dots without repeating their labels in every row.
 */
export const HiddenLabel: Story = {
  name: 'Hidden label',
  render: () => (
    <BookingForm mode="field">
      <div className="flex items-center gap-4">
        <span className="body min-w-0 flex-1 truncate font-medium">{booking.task}</span>
        <RecordField name="progress" presentation="control" labelHidden className="w-44" />
        <RecordField name="weight" labelHidden />
      </div>
    </BookingForm>
  ),
}

/**
 * Gap 90: a read value and its `suffix` are one run of text. In a narrow place the suffix breaks with the value instead
 * of standing beside it as a box of its own.
 */
export const SuffixBreaksWithValue: Story = {
  name: 'Suffix breaks with the value',
  render: () => (
    <BookingForm mode="field">
      <div className="w-44">
        <RecordField name="minutes" mode="read" />
      </div>
    </BookingForm>
  ),
}
