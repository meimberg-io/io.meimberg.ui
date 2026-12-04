import type {Meta, StoryObj} from '@storybook/react-vite'
import type {ReactNode} from 'react'
import {useRecordForm} from '../hooks/use-record-form'
import {Bookmark, FileText, Link2, Lightbulb} from '../particles/icons'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import type {RecordSave} from '../lib/record-components'
import {Button} from '../atoms/Button'
import {Form} from './Form'
import {RecordFields} from './RecordFields'
import {SaveBar} from '../molecules/SaveBar'

const meta: Meta<typeof RecordFields> = {
  title: '06 Organisms/RecordFields',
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

/**
 * The rows of a property column (`layout: 'property'`): a narrow label column, the values as text, also in a form
 * that saves explicitly. Hovering a row lights it up and shows a chevron for a choice or a pencil for anything typed;
 * a click opens the input. The tags stand as chips with a dashed chip that adds one.
 */
export const PropertyRows: Story = {
  render: () => (
    <TaskForm save={explicit} width="w-[320px]">
      <RecordFields layout="property" fields={['status', 'priority', {field: 'due', actions: ['now', 'clear']}, 'owner', 'effort', 'tags']} />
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

/** Gap 130: a heading above the fields, as `FormSection` sets it, so the fields need no section around them. */
export const WithTitle: Story = {
  name: 'With a title',
  render: () => (
    <TaskForm save={explicit}>
      <RecordFields title="Planning" description="When and by whom" columns={2} fields={['owner', 'due', 'priority', 'effort']} />
    </TaskForm>
  ),
}

/** Gap 116: read-only rows and editable inline fields stand in one line; a read-only row is a field with `readOnly`. */
export const ReadOnlyBesideEditable: Story = {
  name: 'Read-only beside editable',
  render: () => (
    <TaskForm save={perField} width="w-[420px]">
      <RecordFields layout="inline" fields={[{field: 'title', readOnly: true}, 'status', 'owner', {field: 'due', readOnly: true}]} />
    </TaskForm>
  ),
}

// --- The chip family -----------------------------------------------------------------

interface Item {
  id: string
  kind: string | null
  done: boolean
  priority: string | null
  due: string | null
  owner: {id: string; label: string} | null
  effort: number | null
  tags: string[]
  source: string
  rating: number | null
}

type ItemValues = Omit<Item, 'id'>

const itemFields = defineFields<Item>([
  {
    id: 'kind',
    label: 'Kind',
    type: 'select',
    editable: true,
    options: [
      {value: 'bookmark', label: 'Bookmark', icon: Bookmark},
      {value: 'note', label: 'Note', icon: FileText},
      {value: 'idea', label: 'Idea', icon: Lightbulb},
      {value: 'link', label: 'Link', icon: Link2},
    ],
  },
  {id: 'done', label: 'Done', type: 'boolean', editable: true},
  {
    id: 'priority',
    label: 'Priority',
    type: 'select',
    editable: true,
    options: [
      {value: 'p1', label: 'Urgent', tone: 'destructive'},
      {value: 'p2', label: 'High', tone: 'warning'},
      {value: 'p3', label: 'Normal', tone: 'info'},
      {value: 'p4', label: 'Low', tone: 'neutral'},
    ],
  },
  {id: 'due', label: 'Due', type: 'date', editable: true},
  {id: 'owner', label: 'Owner', type: 'person', editable: true, options: people},
  {id: 'effort', label: 'Effort', type: 'duration', editable: true},
  {id: 'rating', label: 'Weight', type: 'number', input: 'rating', max: 5, editable: true},
  {
    id: 'tags',
    label: 'Tags',
    type: 'multiSelect',
    editable: true,
    options: [
      {value: 'hardware', label: 'Hardware'},
      {value: 'vendor', label: 'Vendor'},
    ],
    create: label => (label.trim() === '' ? null : {value: label.trim().toLowerCase(), label: label.trim()}),
  },
  {id: 'source', label: 'Source', type: 'select', options: [{value: 'feed', label: 'Feed · checked'}]},
])

const item: Item = {
  id: 'I-4',
  kind: 'bookmark',
  done: false,
  priority: 'p2',
  due: '2026-12-02',
  owner: people[0],
  effort: 30,
  tags: ['hardware', 'vendor'],
  source: 'feed',
  rating: 3,
}

function ItemForm({save, children}: {save: RecordSave<ItemValues, ItemValues>; children: ReactNode}) {
  const form = useRecordForm<Item, ItemValues>({fields: itemFields, record: item, save})
  return (
    <div className="w-[760px] rounded-lg border border-border bg-card">
      <Form form={form} className="flex flex-col gap-6 p-6">
        {children}
      </Form>
    </div>
  )
}

/** An app's own picker for the kind: the library renders its chip, the picker fills the chip's popover. */
const kindEditor = {
  field: 'kind',
  editor: ({value, onChange, onCommit}: {value: unknown; onChange: (value: unknown) => void; onCommit: () => void}) => (
    <div className="grid grid-cols-2 gap-1">
      {['bookmark', 'note', 'idea', 'link'].map(kind => (
        <Button
          key={kind}
          variant={value === kind ? 'outline' : 'ghost'}
          size="md"
          onClick={() => {
            onChange(kind)
            onCommit()
          }}
        >
          {kind}
        </Button>
      ))}
    </div>
  ),
}

/**
 * E-08: the head row of a record takes fields and gives each the same chip: a select with icons opening a menu with
 * a check, a toggle, a priority with the dot of its tone, a date that clears from its chip, a person, a duration, a
 * rating, tags as chips beside the chip that adds them, and the source of the record as a read-only chip. One
 * height, one radius, one type.
 */
export const ChipFamily: Story = {
  name: 'Chip family',
  render: () => (
    <ItemForm save={explicit as unknown as RecordSave<ItemValues, ItemValues>}>
      <RecordFields
        layout="chips"
        fields={['kind', 'done', 'priority', {field: 'due', actions: ['clear']}, 'owner', 'effort', 'rating', {field: 'tags', placeholder: 'Add a tag'}, {field: 'source', readOnly: true}]}
      />
    </ItemForm>
  ),
}

/** An app's own input in the row: the chip stays the library's, in the form of the row; the input fills its popover. */
export const ChipWithAppEditor: Story = {
  name: 'Chip with an app editor',
  render: () => (
    <ItemForm save={explicit as unknown as RecordSave<ItemValues, ItemValues>}>
      <RecordFields layout="chips" fields={[kindEditor, 'priority', {field: 'source', readOnly: true}]} />
    </ItemForm>
  ),
}

/** Empty values and a locked chip keep the form of the family. */
export const ChipFamilyEmpty: Story = {
  name: 'Chip family, empty and locked',
  render: () => {
    function Empty() {
      const form = useRecordForm<Item, ItemValues>({
        fields: itemFields,
        record: {...item, kind: null, priority: null, due: null, owner: null, effort: null, tags: [], rating: null},
        save: explicit as unknown as RecordSave<ItemValues, ItemValues>,
      })
      return (
        <div className="w-[760px] rounded-lg border border-border bg-card">
          <Form form={form} className="flex flex-col gap-6 p-6">
            <RecordFields
              layout="chips"
              fields={['kind', 'done', 'priority', {field: 'due', placeholder: 'Due date'}, 'owner', 'effort', {field: 'tags', placeholder: 'Add a tag'}, {field: 'rating', disabled: 'Set by the plan'}]}
            />
          </Form>
        </div>
      )
    }
    return <Empty />
  },
}

/**
 * Fields side by side in a form row: the source reads in the frame of a field, as the inputs beside it stand, and the
 * owner clears inside its field.
 */
export const FormRow: Story = {
  name: 'Form row with a read-only field',
  render: () => (
    <ItemForm save={explicit as unknown as RecordSave<ItemValues, ItemValues>}>
      <RecordFields columns={3} fields={[{field: 'source', readOnly: true}, {field: 'priority', actions: ['clear']}, {field: 'owner', actions: ['clear'], optional: true}]} />
    </ItemForm>
  ),
}
