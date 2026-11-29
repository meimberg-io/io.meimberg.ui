import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {defineFields, type FieldFile, type FieldOption, type FieldReference} from '../lib/fields'
import {fieldOptionsFor, type FieldEdgeActions} from '../lib/form'
import {FieldActions, FieldInput} from './FieldInput'
import {FormField} from './FormField'

const meta: Meta<typeof FieldInput> = {
  title: '03 Molecules/FieldInput',
  parameters: {
    docs: {
      description: {
        component:
          'The input of one field, chosen by its type; controlled, without label. `onCommit` says the user is done: text and numbers on Enter ' +
          'and on leaving, pickers on choosing, multi selects and tags on leaving, switches on toggling, files after each upload. The form ' +
          '`chip` shows the value as a compact trigger whose picker or popover edits it (a property row). `FieldActions` renders up to two ' +
          'actions at the field\'s edge and a menu for more (R-19); `clear` and `now` are built in.',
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
  const {values, set, commit} = useValues({due: '2026-12-04', start: null, owner: PEOPLE[1]})
  const entries: Array<{id: string; actions: FieldEdgeActions; menu?: Parameters<typeof FieldActions>[0]['menuActions']}> = [
    {id: 'due', actions: ['now', 'clear']},
    {id: 'start', actions: ['now']},
    {
      id: 'owner',
      actions: [{id: 'me', label: 'Assign to me', run: ({setValue}) => setValue(PEOPLE[0])}, 'clear'],
      menu: [{id: 'team-lead', label: 'Assign to the team lead', run: ({setValue}) => setValue(PEOPLE[2])}],
    },
  ]
  return (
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
