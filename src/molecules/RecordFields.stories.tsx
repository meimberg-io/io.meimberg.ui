import type {Meta, StoryObj} from '@storybook/react-vite'
import type {ReactNode} from 'react'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import type {RecordSave} from '../lib/record-components'
import {Form} from './Form'
import {RecordFields} from './RecordFields'
import {SaveBar} from './SaveBar'

const meta: Meta<typeof RecordFields> = {
  title: '03 Molecules/RecordFields',
  component: RecordFields,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

interface Task {
  id: string
  title: string
  status: string | null
  priority: string | null
  due: string | null
  owner: {id: string; label: string} | null
  tags: string[]
  effort: number | null
  notes: string
}

type TaskValues = Omit<Task, 'id'>

const people = [
  {id: 'ana', label: 'Ana Lopez'},
  {id: 'ben', label: 'Ben Okafor'},
]

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    editable: true,
    options: [
      {value: 'todo', label: 'To do'},
      {value: 'doing', label: 'In progress', tone: 'info'},
      {value: 'done', label: 'Done', tone: 'success'},
    ],
  },
  {
    id: 'priority',
    label: 'Priority',
    type: 'select',
    editable: true,
    options: [
      {value: 'high', label: 'High', tone: 'destructive'},
      {value: 'normal', label: 'Normal'},
      {value: 'low', label: 'Low'},
    ],
  },
  {id: 'due', label: 'Due', type: 'date', editable: true},
  {id: 'owner', label: 'Owner', type: 'person', editable: true, options: people},
  {
    id: 'tags',
    label: 'Tags',
    type: 'multiSelect',
    editable: true,
    options: [
      {value: 'hardware', label: 'Hardware'},
      {value: 'vendor', label: 'Vendor'},
    ],
  },
  {id: 'effort', label: 'Effort', type: 'duration', editable: true},
  {id: 'notes', label: 'Notes', type: 'text', editable: true},
])

const task: Task = {
  id: 'A-17',
  title: 'Replace the toner of printer 3',
  status: 'doing',
  priority: 'high',
  due: '2026-12-02',
  owner: people[1],
  tags: ['hardware'],
  effort: 45,
  notes: 'The vendor delivers on Tuesday.',
}

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))
const server = async (): Promise<FormSaveResult> => {
  await wait(500)
  return {ok: true}
}

function TaskForm({save, children, width = 'w-[720px]'}: {save: RecordSave<TaskValues, TaskValues>; children: ReactNode; width?: string}) {
  const form = useRecordForm<Task, TaskValues>({fields, record: task, save})
  return (
    <div className={`${width} rounded-lg border border-border bg-card`}>
      <Form form={form} className="flex flex-col gap-6 p-6">
        {children}
        {form.saveMode === 'explicit' && <SaveBar position="static" />}
      </Form>
    </div>
  )
}

const perField: RecordSave<TaskValues, TaskValues> = {mode: 'field', saveField: server}
const explicit: RecordSave<TaskValues, TaskValues> = {mode: 'explicit', submit: server}

/** A section's fields in two columns; the notes span the row. */
export const StackedInColumns: Story = {
  render: () => (
    <TaskForm save={explicit}>
      <RecordFields columns={2} fields={['title', 'status', 'priority', 'due', 'owner', {field: 'notes', span: 'full'}]} />
    </TaskForm>
  ),
}

/** A property column: label beside value, quiet while the record saves per field. */
export const PropertyColumn: Story = {
  render: () => (
    <TaskForm save={perField} width="w-[360px]">
      <RecordFields layout="inline" fields={['status', 'priority', {field: 'due', actions: ['now', 'clear']}, 'owner', 'tags', 'effort']} />
    </TaskForm>
  ),
}

/** The property row of a dialog: each field as a chip that opens its picker. */
export const PropertyRow: Story = {
  render: () => (
    <TaskForm save={explicit}>
      <RecordFields fields={['title']} />
      <RecordFields layout="chips" fields={['status', 'priority', 'due', 'owner', 'tags', 'effort']} />
    </TaskForm>
  ),
}
