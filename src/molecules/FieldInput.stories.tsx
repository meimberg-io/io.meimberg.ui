import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {BadgeDot} from '../particles/BadgeDot'
import {UiCurrentPersonProvider} from '../hooks/current-person-context'
import {defineFields, type FieldFile, type FieldOption, type FieldReference} from '../lib/fields'
import {fieldOptionsFor, type FieldEdgeActions} from '../lib/form'
import {FieldActions, FieldInput} from './FieldInput'
import {FormField} from './FormField'

const meta: Meta<typeof FieldInput> = {
  title: '05 Molecules/FieldInput',
  parameters: {
    docs: {
      description: {
        component:
          'The input of one field, chosen by its type; controlled, without label. `onCommit` says the user is done: text and numbers on Enter ' +
          'and on leaving, pickers on choosing, multi selects and tags on leaving, check boxes on toggling, files after each upload. The form ' +
          '`chip` shows the value as a compact trigger whose picker or popover edits it (a property row). `FieldActions` renders up to three ' +
          'actions beside the field, never inside it, and a menu for more (R-19); `clear`, `now`, `tomorrow` and `me` are built in, an ' +
          'action with `pressed` is a toggle.',
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof FieldInput>

type Ticket = Record<string, unknown>

const STATUS: FieldOption[] = [
  {value: 'open', label: 'Open', tone: 'info'},
  {value: 'progress', label: 'In progress', tone: 'warning'},
  {value: 'done', label: 'Done', tone: 'success'},
]

const PRIORITY: FieldOption[] = [
  {value: 'low', label: 'Low'},
  {value: 'normal', label: 'Normal'},
  {value: 'high', label: 'High'},
]

const PEOPLE: FieldReference[] = [
  {id: 'ana', label: 'Ana Lima'},
  {id: 'ben', label: 'Ben Okafor'},
  {id: 'chen', label: 'Chen Wei'},
]

const AREAS: FieldOption[] = [
  {value: 'sales', label: 'Sales'},
  {value: 'ops', label: 'Operations'},
]

const LISTS: Record<string, FieldOption[]> = {
  sales: [
    {value: 'leads', label: 'Leads'},
    {value: 'deals', label: 'Deals'},
  ],
  ops: [
    {value: 'tickets', label: 'Tickets'},
    {value: 'releases', label: 'Releases'},
  ],
}

async function upload(files: File[]): Promise<FieldFile[]> {
  await new Promise(resolve => setTimeout(resolve, 1200))
  return files.map(file => ({id: `${file.name}-${Date.now()}`, name: file.name, size: file.size}))
}

const fields = defineFields<Ticket>([
  {id: 'title', label: 'Title', type: 'text'},
  {id: 'description', label: 'Description', type: 'richText'},
  {id: 'quantity', label: 'Quantity', type: 'number', unit: 'pcs'},
  {id: 'budget', label: 'Budget', type: 'currency', currency: 'EUR'},
  {id: 'progress', label: 'Progress', type: 'percent'},
  {id: 'effort', label: 'Effort', type: 'duration'},
  {id: 'due', label: 'Due', type: 'date'},
  {id: 'start', label: 'Start', type: 'time'},
  {id: 'period', label: 'Period', type: 'month'},
  {id: 'span', label: 'Span', type: 'dateRange'},
  {id: 'status', label: 'Status', type: 'select', options: STATUS},
  {id: 'teams', label: 'Teams', type: 'multiSelect', options: PRIORITY},
  {id: 'tags', label: 'Tags', type: 'multiSelect', options: [{value: 'urgent', label: 'Urgent'}], create: label => ({value: label.toLowerCase(), label})},
  {id: 'customer', label: 'Customer', type: 'reference', options: [{id: 'acme', label: 'Acme Ltd.'}, {id: 'globex', label: 'Globex'}]},
  {id: 'owner', label: 'Owner', type: 'person', options: PEOPLE},
  {id: 'billable', label: 'Billable', type: 'boolean'},
  {id: 'files', label: 'Files', type: 'files', upload, maxSize: 10 * 1024 * 1024},
  {id: 'priority', label: 'Priority', type: 'select', options: PRIORITY},
  {
    id: 'scale',
    label: 'Priority on a scale',
    type: 'select',
    role: 'priority',
    input: 'scale',
    options: [1, 2, 3, 4, 5].map(level => ({value: String(level), label: String(level), pressure: level as 1 | 2 | 3 | 4 | 5})),
  },
])

const START: Ticket = {
  title: 'Monthly report for the board',
  description: 'Export from the **billing** system.',
  quantity: 12,
  budget: 4800,
  progress: 0.4,
  effort: 150,
  due: '2026-12-04',
  start: '09:30',
  period: '2026-12',
  span: {from: '2026-12-01', to: '2026-12-12'},
  status: 'progress',
  teams: ['normal'],
  tags: ['urgent'],
  customer: {id: 'acme', label: 'Acme Ltd.'},
  owner: PEOPLE[0],
  billable: true,
  files: [{id: 'f1', name: 'Offer.pdf', size: 245_760}],
  priority: 'high',
  scale: '2',
}

function useValues(start: Ticket) {
  const [values, setValues] = useState(start)
  const [commits, setCommits] = useState<string[]>([])
  const set = (id: string) => (value: unknown) => setValues(previous => ({...previous, [id]: value}))
  const commit = (id: string) => () => setCommits(previous => [id, ...previous].slice(0, 5))
  return {values, set, commit, commits}
}

function CommitLog({commits}: {commits: string[]}) {
  return <p className="caption text-muted-foreground">Last commits: {commits.length === 0 ? '–' : commits.join(', ')}</p>
}

function AllTypesDemo({empty = false, disabled = false, invalid = false}: {empty?: boolean; disabled?: boolean; invalid?: boolean}) {
  const {values, set, commit, commits} = useValues(empty ? {} : START)
  return (
    <div className="flex w-[40rem] flex-col gap-4">
      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        {fields
          .filter(field => field.id !== 'priority')
          .map(field => (
            <div key={field.id} className={field.type === 'richText' || field.type === 'files' ? 'col-span-2' : undefined}>
              <FormField label={field.label} error={invalid ? 'Check this value.' : undefined}>
                <FieldInput
                  field={field}
                  value={values[field.id] ?? (field.type === 'multiSelect' || field.type === 'files' ? [] : field.type === 'dateRange' ? {from: null, to: null} : field.type === 'boolean' ? false : field.type === 'text' || field.type === 'richText' ? '' : null)}
                  onChange={set(field.id)}
                  onCommit={commit(field.id)}
                  disabled={disabled}
                  invalid={invalid}
                />
              </FormField>
            </div>
          ))}
      </div>
      <CommitLog commits={commits} />
    </div>
  )
}

export const AllTypes: Story = {
  name: 'Every field type',
  render: () => <AllTypesDemo />,
}

export const Empty: Story = {
  render: () => <AllTypesDemo empty />,
}

export const Invalid: Story = {
  render: () => <AllTypesDemo invalid />,
}

export const Disabled: Story = {
  render: () => <AllTypesDemo disabled />,
}

function ChipsDemo() {
  const {values, set, commit, commits} = useValues(START)
  const row = ['status', 'priority', 'owner', 'due', 'effort', 'teams', 'tags', 'billable']
  return (
    <div className="flex w-[44rem] flex-col gap-3">
      <div role="group" aria-label="Properties" className="flex flex-wrap items-center gap-2">
        {row.map(id => {
          const field = fields.find(candidate => candidate.id === id)
          if (!field) return null
          return <FieldInput key={id} field={field} appearance="chip" value={values[id]} onChange={set(id)} onCommit={commit(id)} />
        })}
      </div>
      <CommitLog commits={commits} />
    </div>
  )
}

export const Chips: Story = {
  name: 'Chips (property row)',
  render: () => <ChipsDemo />,
}

const dependent = defineFields<Ticket>([
  {id: 'area', label: 'Area', type: 'select', options: AREAS},
  {
    id: 'list',
    label: 'List',
    type: 'select',
    dependsOn: 'area',
    options: Object.values(LISTS).flat(),
    optionsFor: context => LISTS[String(context.area)] ?? [],
  },
])

function DependentDemo() {
  const [area, setArea] = useState<unknown>('sales')
  const [list, setList] = useState<unknown>('leads')
  const [areaField, listField] = dependent
  return (
    <div className="flex w-80 flex-col gap-3">
      <FormField label="Area">
        <FieldInput
          field={areaField}
          value={area}
          onChange={next => {
            setArea(next)
            const valid = fieldOptionsFor(listField, {area: next}).some(option => option.value === list)
            if (!valid) setList(null)
          }}
        />
      </FormField>
      <FormField label="List" description="Offers the lists of the chosen area (`optionsFor`).">
        <FieldInput field={listField} value={list} context={{area}} onChange={setList} disabled={area === null} />
      </FormField>
    </div>
  )
}

export const DependentOptions: Story = {
  render: () => <DependentDemo />,
}

function ActionsDemo() {
  const {values, set, commit} = useValues({due: '2026-12-04', start: null, owner: PEOPLE[1], customer: null})
  const [showAll, setShowAll] = useState(false)
  const entries: Array<{id: string; actions: FieldEdgeActions; menu?: Parameters<typeof FieldActions>[0]['menuActions']}> = [
    {id: 'due', actions: ['now', 'tomorrow', 'clear']},
    {id: 'start', actions: ['now']},
    {
      id: 'owner',
      actions: ['me', {id: 'team-lead', label: 'Team lead', run: ({setValue}) => setValue(PEOPLE[2])}, 'clear'],
      menu: [{id: 'creator', label: 'Back to the creator', run: ({setValue}) => setValue(PEOPLE[1])}],
    },
    {id: 'customer', actions: [{id: 'all', label: 'Show all', pressed: () => showAll, run: () => setShowAll(shown => !shown)}]},
  ]
  return (
    <UiCurrentPersonProvider currentPerson={PEOPLE[0]!}>
    <div className="flex w-96 flex-col gap-3">
      {entries.map(({id, actions, menu}) => {
        const field = fields.find(candidate => candidate.id === id)
        if (!field) return null
        return (
          <FormField key={id} label={field.label}>
            <div className="flex items-center gap-1">
              <FieldInput field={field} value={values[id] ?? null} onChange={set(id)} onCommit={commit(id)} />
              <FieldActions field={field} value={values[id] ?? null} values={values} onChange={set(id)} onCommit={commit(id)} actions={actions} menuActions={menu} />
            </div>
          </FormField>
        )
      })}
    </div>
    </UiCurrentPersonProvider>
  )
}

export const EdgeActions: Story = {
  name: 'Actions at the edge (R-19)',
  render: () => <ActionsDemo />,
}

function CompactDemo() {
  const {values, set, commit} = useValues(START)
  return (
    <div className="grid w-[36rem] grid-cols-3 gap-2">
      {['title', 'quantity', 'due', 'status', 'owner', 'teams'].map(id => {
        const field = fields.find(candidate => candidate.id === id)
        if (!field) return null
        return <FieldInput key={id} field={field} size="sm" aria-label={field.label} value={values[id]} onChange={set(id)} onCommit={commit(id)} />
      })}
    </div>
  )
}

export const SmallSize: Story = {
  name: 'Size sm',
  render: () => <CompactDemo />,
}

const datetimeFields = defineFields<Ticket>([
  {id: 'starts', label: 'Starts', type: 'datetime'},
  {id: 'deadline', label: 'Deadline (New York)', type: 'datetime', timeZone: 'America/New_York'},
])

function DateTimeDemo() {
  const [starts, deadline] = datetimeFields
  const {values, set, commit, commits} = useValues({starts: '2026-12-04T08:30:00Z', deadline: null})
  const actions: FieldEdgeActions = ['now', 'clear']
  return (
    <div className="flex w-[30rem] flex-col gap-4">
      <FormField label="Starts" description="Day and time in the user's zone; `now` sets the current minute.">
        <div className="flex items-center gap-1">
          <FieldInput field={starts} value={values.starts ?? null} onChange={set('starts')} onCommit={commit('starts')} />
          <FieldActions field={starts} value={values.starts ?? null} onChange={set('starts')} onCommit={commit('starts')} actions={actions} />
        </div>
      </FormField>
      <FormField label="Deadline (New York)" description="The field names its own zone: `timeZone: 'America/New_York'`.">
        <FieldInput field={deadline} value={values.deadline ?? null} onChange={set('deadline')} onCommit={commit('deadline')} />
      </FormField>
      <div className="flex flex-wrap items-center gap-2">
        <FieldInput field={starts} appearance="chip" value={values.starts ?? null} onChange={set('starts')} onCommit={commit('starts')} actions={actions} />
      </div>
      <p className="caption text-muted-foreground">Values: {JSON.stringify(values)}</p>
      <CommitLog commits={commits} />
    </div>
  )
}

/** A `datetime` field as a field and as a chip: a day and a time of day, the value an instant in ISO 8601. */
export const DateTime: Story = {
  name: 'Date with time',
  render: () => <DateTimeDemo />,
}

type FollowUp = FieldReference & {status: 'open' | 'progress' | 'done'}

const FOLLOW_UPS: FollowUp[] = [
  {id: 'T-101', label: 'T-101 Printer jams', status: 'open'},
  {id: 'T-102', label: 'T-102 Toner empty', status: 'progress'},
  {id: 'T-103', label: 'T-103 New badge reader', status: 'done'},
]

function StatusOption({reference}: {reference: FieldReference}) {
  const option = STATUS.find(candidate => candidate.value === (reference as FollowUp).status)
  return (
    <span className="flex min-w-0 items-center gap-2">
      <BadgeDot className={option?.tone === 'success' ? 'text-success-text' : option?.tone === 'warning' ? 'text-warning-text' : 'text-info-text'} />
      <span className="truncate">{reference.label}</span>
      <span className="caption shrink-0 text-muted-foreground">{option?.label}</span>
    </span>
  )
}

const inputFields = defineFields<Ticket>([
  {id: 'progress', label: 'Progress', type: 'percent', input: 'slider', step: 5},
  {id: 'fontSize', label: 'Font size', type: 'number', input: 'slider', min: 8, max: 24, unit: 'pt'},
  {id: 'weight', label: 'Weight', type: 'number', input: 'rating', max: 5},
  {id: 'notes', label: 'Notes', type: 'text', multiline: 4},
  {
    id: 'followUp',
    label: 'Follow-up of',
    type: 'reference',
    options: FOLLOW_UPS,
    renderOption: reference => <StatusOption reference={reference} />,
    renderValue: reference => <StatusOption reference={reference} />,
  },
])

function InputsDemo({appearance = 'field'}: {appearance?: 'field' | 'chip'}) {
  const {values, set, commit, commits} = useValues({progress: 0.4, fontSize: 11, weight: 3, notes: 'Call the vendor.\nOrder toner.', followUp: FOLLOW_UPS[1]})
  if (appearance === 'chip') {
    return (
      <div className="flex w-[40rem] flex-col gap-3">
        <div role="group" aria-label="Properties" className="flex flex-wrap items-center gap-2">
          {inputFields.map(field => (
            <FieldInput key={field.id} field={field} appearance="chip" value={values[field.id] ?? null} onChange={set(field.id)} onCommit={commit(field.id)} />
          ))}
        </div>
        <CommitLog commits={commits} />
      </div>
    )
  }
  return (
    <div className="flex w-[30rem] flex-col gap-4">
      {inputFields.map(field => (
        <FormField key={field.id} label={field.label}>
          <FieldInput field={field} value={values[field.id] ?? null} onChange={set(field.id)} onCommit={commit(field.id)} />
        </FormField>
      ))}
      <CommitLog commits={commits} />
    </div>
  )
}

/**
 * The inputs of gaps 61, 62, 69 and 71: a slider for a percent and a number (`input: 'slider'` with `min`, `max`, `step`), a rating
 * (`input: 'rating'`), a text of several lines (`multiline`) and a reference with its own option and value (`renderOption`,
 * `renderValue`). The slider commits when the pointer lets go and on Enter or leaving after keys, the rating on a click, the text area on
 * Cmd+Enter or leaving.
 */
export const SliderRatingMultiline: Story = {
  name: 'Slider, rating, several lines, own option',
  render: () => <InputsDemo />,
}

export const SliderRatingMultilineChips: Story = {
  name: 'Slider, rating, several lines, own option as chips',
  render: () => <InputsDemo appearance="chip" />,
}
