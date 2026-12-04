import type {Meta, StoryObj} from '@storybook/react-vite'
import type {ReactNode} from 'react'
import {z} from 'zod'
import {Button} from '../atoms/Button'
import {useRecordForm} from '../hooks/use-record-form'
import {formatPercent} from '../lib/format'
import {defineFields, type FieldOption} from '../lib/fields'
import type {FieldAction, FormSaveResult} from '../lib/form'
import type {RecordSave} from '../lib/record-components'
import {Bot, Check, Cog, Factory, Plus} from '../particles/icons'
import {Form} from '../organisms/Form'
import {FormErrorSummary} from './FormErrorSummary'
import {RecordField} from './RecordField'
import {RecordFields} from '../organisms/RecordFields'
import {SaveBar} from './SaveBar'

const meta: Meta<typeof RecordField> = {
  title: '05 Molecules/RecordField',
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

// --- Fields an app migrating onto the library needed -------------------------------------------------------------

interface Machine {
  id: string
  name: string
  kind: string | null
  site: string | null
  line: string | null
  station: string | null
  shift: string | null
  token: string
  tint: string | null
  weight: number | null
  note: string
  mounting: string | null
  bolts: string
  bay: string
  remarks: string
}

const KINDS: FieldOption[] = [
  {value: 'press', label: 'Press', icon: Factory, description: 'Forms sheet metal'},
  {value: 'lathe', label: 'Lathe', icon: Cog, description: 'Turns round parts'},
  {value: 'robot', label: 'Robot', icon: Bot, description: 'Welds and handles'},
]

const SITES: FieldOption[] = ['North hall', 'South hall', 'Paint shop', 'Assembly', 'Warehouse', 'Test bay', 'Tool room', 'Logistics', 'Office wing'].map(
  (label, index) => ({value: `s${index + 1}`, label}),
)

const STATIONS: Record<string, FieldOption[]> = {
  s1: [{value: 'n1', label: 'Station N1'}, {value: 'n2', label: 'Station N2'}],
  s2: [{value: 'm1', label: 'Station M1'}],
}

/** Loads the lines of a site after a moment, as a server would. */
async function loadLines(context: Record<string, unknown>): Promise<FieldOption[]> {
  await new Promise(resolve => setTimeout(resolve, 600))
  const site = SITES.find(option => option.value === context.site)
  return site === undefined ? [] : [1, 2, 3].map(index => ({value: `${String(context.site)}-l${index}`, label: `${site.label} · line ${index}`}))
}

const machineFields = defineFields<Machine>([
  {id: 'name', label: 'Name', type: 'text', editable: true},
  {id: 'kind', label: 'Kind', type: 'select', editable: true, options: KINDS},
  {id: 'site', label: 'Site', type: 'select', editable: true, options: SITES},
  {id: 'line', label: 'Line', type: 'select', editable: true, dependsOn: 'site', options: [], loadOptionsFor: loadLines},
  {id: 'station', label: 'Station', type: 'select', editable: true, dependsOn: 'site', selectOnlyOption: true, options: Object.values(STATIONS).flat(), optionsFor: context => STATIONS[String(context.site)] ?? []},
  {id: 'shift', label: 'Shift', type: 'select', editable: true, input: 'segmented', options: [{value: 'early', label: 'Early'}, {value: 'late', label: 'Late'}, {value: 'night', label: 'Night'}]},
  {id: 'token', label: 'Access token', type: 'text', editable: true, secret: true},
  {id: 'tint', label: 'Colour', type: 'color', editable: true, fallback: '#2f6f8f'},
  {id: 'weight', label: 'Weight', type: 'number', editable: true, input: 'rating', showValue: true},
  {id: 'note', label: 'Note', type: 'text', editable: true, multiline: {min: 2, max: 8}},
  {id: 'mounting', label: 'Mounting', type: 'select', editable: true, options: [{value: 'floor', label: 'Floor'}, {value: 'wall', label: 'Wall'}]},
  {id: 'bolts', label: 'Floor bolts', type: 'text', editable: true, visibleWhen: values => values.mounting === 'floor'},
  {id: 'bay', label: 'Wall bay', type: 'text', editable: true, visibleWhen: values => values.mounting === 'wall'},
  {id: 'remarks', label: 'Remarks', type: 'richText', editable: true},
])

const machine: Machine = {
  id: 'M-7',
  name: 'Press 7',
  kind: 'press',
  site: 's1',
  line: null,
  station: null,
  shift: null,
  token: 'mw-4f7a1c',
  tint: null,
  weight: 3,
  note: 'Serviced in spring.',
  mounting: 'floor',
  bolts: 'M16, eight',
  bay: '',
  remarks: '',
}

const machineSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name'),
  bolts: z.string().min(1, 'Name the bolts').optional(),
  bay: z.string().min(1, 'Name the bay').optional(),
})

function MachineForm({children}: {children: ReactNode}) {
  const form = useRecordForm<Machine, Record<string, unknown>>({
    fields: machineFields,
    record: machine,
    recordKey: machine.id,
    schema: machineSchema as never,
    save: {mode: 'explicit', submit: () => ({ok: true})},
  })
  return (
    <Form form={form} className="flex max-w-xl flex-col gap-4">
      <FormErrorSummary />
      {children}
      <SaveBar position="static" />
    </Form>
  )
}

/** Gap 110: an option carries an icon and a second line; a list of more than seven options takes a search. */
export const OptionsWithIconsAndSearch: Story = {
  name: 'Options with icons and search',
  render: () => (
    <MachineForm>
      <RecordFields fields={['kind', 'site']} />
    </MachineForm>
  ),
}

/** Gap 127: the lines load for the chosen site; the input shows loading, an empty answer and an error with retry. */
export const OptionsLoadedForAnotherField: Story = {
  name: 'Options loaded for another field',
  render: () => (
    <MachineForm>
      <RecordFields fields={['site', 'line']} />
    </MachineForm>
  ),
}

/** Gap 119: a site with a single station chooses it once the site changes. */
export const OnlyOptionChosen: Story = {
  name: 'Only option chosen',
  render: () => (
    <MachineForm>
      <RecordFields fields={['site', 'station']} />
    </MachineForm>
  ),
}

/** Gap 128: a select as segments; without a value no segment is chosen. */
export const Segments: Story = {
  render: () => (
    <MachineForm>
      <RecordFields fields={['shift']} />
    </MachineForm>
  ),
}

/** Gaps 122, 123, 117, 115: a secret, a colour with its fallback, a rating with its value, a text area that grows. */
export const SecretColourRatingGrowingText: Story = {
  name: 'Secret, colour, rating value, growing text',
  render: () => (
    <MachineForm>
      <RecordFields fields={['token', 'tint', 'weight', 'note']} />
      <RecordFields fields={[{field: 'token', readOnly: true, label: 'Token as it reads'}]} />
    </MachineForm>
  ),
}

/** Gaps 120, 129: a field locked with its reason, and an element inside the input. */
export const LockedAndTrailing: Story = {
  name: 'Locked with reason, element in the input',
  render: () => (
    <MachineForm>
      <RecordFields
        fields={[
          {field: 'name', trailing: <Check aria-label="Checked" className="size-4 text-success-text" />},
          {field: 'shift', disabled: 'The plant plans shifts centrally.'},
        ]}
      />
    </MachineForm>
  ),
}

/** Gap 125: the fields of the mounting stand only for it; the schema neither sees nor sends the hidden one. */
export const FieldsUnderACondition: Story = {
  name: 'Fields under a condition',
  render: () => (
    <MachineForm>
      <RecordFields fields={['mounting', 'bolts', 'bay']} />
    </MachineForm>
  ),
}

/**
 * Gap 111, E-08: a chip row with the app's display in one chip and the app's editor in another. The chip of the
 * editor is the library's, in the form of the row; the editor fills its popover and closes it with `onCommit`.
 */
export const ChipsWithEditorAndDisplay: Story = {
  name: 'Chips with editor and display',
  render: () => (
    <MachineForm>
      <RecordFields
        layout="chips"
        fields={[
          {
            field: 'kind',
            display: ({value}) => {
              const option = KINDS.find(entry => entry.value === value)
              return <span>{option?.label ?? String(value)} (own display)</span>
            },
          },
          {
            field: 'shift',
            editor: ({value, onChange, onCommit, disabled}) => (
              <div role="group" aria-label="Shift" className="flex flex-col gap-0.5">
                {['early', 'late', 'night'].map(shift => (
                  <Button
                    key={shift}
                    variant={value === shift ? 'outline' : 'ghost'}
                    size="md"
                    disabled={disabled}
                    onClick={() => {
                      onChange(shift)
                      onCommit()
                    }}
                  >
                    {shift}
                  </Button>
                ))}
              </div>
            ),
          },
        ]}
      />
    </MachineForm>
  ),
}

/** Gaps 130, 113: the hint of a dependent field names the place's label; formatted text reads its placeholder. */
export const PlacedLabelsAndEmptyText: Story = {
  name: 'Placed labels and empty text',
  render: () => (
    <MachineForm>
      <RecordFields title="Placement" fields={[{field: 'site', label: 'Plant area'}, 'station']} />
      <RecordFields fields={[{field: 'remarks', readOnly: true, placeholder: 'Add remarks…'}]} />
    </MachineForm>
  ),
}

// --- Loaded options, several dependencies, reasons of locked chips --------------------

interface Cell extends FieldOption {
  /** What the cell builds, as the server names it. */
  products: string[]
}

/** Loads the cells of a site and shift after a moment, as a server would; each cell carries what it builds. */
async function loadCells(context: Record<string, unknown>): Promise<Cell[]> {
  await new Promise(resolve => setTimeout(resolve, 600))
  const site = SITES.find(option => option.value === context.site)
  if (site === undefined || typeof context.shift !== 'string') return []
  return [1, 2].map(index => ({
    value: `${String(context.site)}-${context.shift}-c${index}`,
    label: `${site.label} · ${context.shift} · cell ${index}`,
    products: index === 1 ? ['Brackets', 'Hinges'] : ['Housings'],
  }))
}

interface Assignment {
  id: string
  site: string | null
  shift: string | null
  line: string | null
  cell: string | null
  status: string | null
  owner: string | null
  due: string | null
}

const assignmentFields = defineFields<Assignment>([
  {id: 'site', label: 'Site', type: 'select', editable: true, options: SITES},
  {id: 'shift', label: 'Shift', type: 'select', editable: true, input: 'segmented', options: [{value: 'early', label: 'Early'}, {value: 'late', label: 'Late'}]},
  {id: 'line', label: 'Line', type: 'select', editable: true, dependsOn: 'site', options: [], loadOptionsFor: loadLines},
  {id: 'cell', label: 'Cell', type: 'select', editable: true, dependsOn: ['site', 'shift'], options: [], loadOptionsFor: loadCells},
  {id: 'status', label: 'Status', type: 'select', editable: true, options: [{value: 'planned', label: 'Planned'}, {value: 'running', label: 'Running'}]},
  {id: 'owner', label: 'Owner', type: 'select', editable: true, options: [{value: 'a', label: 'Shift lead'}, {value: 'b', label: 'Plant office'}]},
  {id: 'due', label: 'Due', type: 'date', editable: true},
])

const assignment: Assignment = {id: 'A-12', site: 's1', shift: 'early', line: 's1-l2', cell: 's1-early-c1', status: 'planned', owner: 'a', due: '2026-12-04'}

function AssignmentForm({children}: {children: (form: ReturnType<typeof useRecordForm<Assignment, Record<string, unknown>>>) => ReactNode}) {
  const form = useRecordForm<Assignment, Record<string, unknown>>({
    fields: assignmentFields,
    record: assignment,
    recordKey: assignment.id,
    save: {mode: 'field', saveField: () => ({ok: true})},
  })
  return (
    <Form form={form} className="flex max-w-xl flex-col gap-4">
      {children(form)}
    </Form>
  )
}

/** Gap 142: a stored line and cell read by their labels before an input opens; the page reads the loaded cells with what they build. */
export const StoredValueOfLoadedOptions: Story = {
  name: 'Stored value of loaded options',
  render: () => (
    <AssignmentForm>
      {form => {
        const cells = form.optionsOf<Cell>('cell')
        const chosen = cells.options.find(option => option.value === form.methods.getValues('cell'))
        return (
          <>
            <RecordFields fields={['line', 'cell']} />
            <p className="body-sm text-muted-foreground" data-testid="cell-products">
              {cells.status === 'ready' ? `Builds: ${chosen?.products.join(', ') ?? '–'}` : 'Loading the cells…'}
            </p>
          </>
        )
      }}
    </AssignmentForm>
  ),
}

/** Gap 143: the cell depends on site and shift; it loads per combination and a change of either clears it. */
export const SeveralDependencies: Story = {
  name: 'Depends on several fields',
  render: () => <AssignmentForm>{() => <RecordFields presentation="control" fields={['site', 'shift', 'cell']} />}</AssignmentForm>,
}

/** Gap 145: a row of chips states each reason once; a locked chip shows its reason as a tooltip. */
export const ChipReasonsOnce: Story = {
  name: 'Reasons of locked chips once',
  render: () => (
    <AssignmentForm>
      {() => (
        <RecordFields
          layout="chips"
          fields={[
            {field: 'status', disabled: 'Set by the planning board.'},
            {field: 'owner', disabled: 'Set by the planning board.'},
            {field: 'due', disabled: 'The order fixes the date.'},
            'site',
          ]}
        />
      )}
    </AssignmentForm>
  ),
}

/**
 * Audit A-42: a place waits for what the app loads, e.g. options it fetches itself. The field keeps its label and
 * stands as a busy placeholder in the shape of its input, in a form and in a row of chips.
 */
export const WaitingForTheApp: Story = {
  name: 'Waiting for the app (loading)',
  render: () => (
    <MachineForm>
      <RecordFields fields={['name', {field: 'site', loading: true}, {field: 'remarks', loading: true}]} />
      <RecordFields layout="chips" fields={['kind', {field: 'shift', loading: true}]} />
    </MachineForm>
  ),
}

/**
 * Audit A-42: fields shown on request. In place of an empty field stands a link-shaped button; pressing it shows the
 * field and moves the focus into it. A field that holds a value stands as usual.
 */
export const ShownOnRequest: Story = {
  name: 'Shown on request (collapsed)',
  render: () => (
    <MachineForm>
      <RecordFields fields={['name', {field: 'remarks', collapsed: 'Add remarks'}, {field: 'tint', collapsed: true}, {field: 'note', collapsed: 'Add a note'}]} />
    </MachineForm>
  ),
}
