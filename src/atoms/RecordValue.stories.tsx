import type {Meta, StoryObj} from '@storybook/react-vite'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import {FormDialog} from '../organisms/FormDialog'
import {Folder} from '../particles/icons'
import {Form} from '../organisms/Form'
import {RecordFields} from '../organisms/RecordFields'
import {RecordValue} from './RecordValue'

const meta: Meta<typeof RecordValue> = {
  title: '04 Atoms/RecordValue',
  component: RecordValue,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

interface Task {
  id: string
  title: string
  area: string | null
  effort: number | null
}

type TaskValues = Omit<Task, 'id'>

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {
    id: 'area',
    label: 'Area',
    type: 'select',
    editable: true,
    options: [
      {value: 'clients', label: 'Clients'},
      {value: 'sales', label: 'Sales'},
      {value: 'team', label: 'Team'},
    ],
  },
  {id: 'effort', label: 'Effort', type: 'duration', editable: true},
])

const SAVE = {mode: 'explicit', submit: () => ({ok: true})} as const

function NewTaskDialog() {
  const form = useRecordForm<Task, TaskValues>({fields, defaultValues: {title: '', area: null, effort: null}, save: SAVE})
  return (
    <FormDialog
      open
      onOpenChange={() => {}}
      title="New task"
      form={form}
      submitLabel="Create"
      headerEnd={
        <RecordValue
          name="area"
          display={({field, value}) => (
            <>
              <span className="body-sm">{field.type === 'select' ? field.options.find(option => option.value === value)?.label : null}</span>
              <Folder aria-hidden className="size-4" />
            </>
          )}
        />
      }
    >
      <RecordFields fields={['title', 'area']} columns={2} />
    </FormDialog>
  )
}

/** The head of a dialog follows the area chosen in the form below it (gap 84); a new task shows nothing until then. */
export const InDialogHead: Story = {
  render: () => <NewTaskDialog />,
}

function Summary() {
  const form = useRecordForm<Task, TaskValues>({fields, record: {id: 'T-1', title: 'Prepare the offer', area: 'sales', effort: 90}, save: SAVE})
  return (
    <Form form={form} className="flex max-w-md flex-col gap-4">
      <p className="body-sm text-muted-foreground">
        <RecordValue name="area" /> · <RecordValue name="effort" placeholder="no estimate" />
      </p>
      <RecordFields fields={['area', 'effort']} columns={2} />
    </Form>
  )
}

/** A passive summary line above the fields; it changes with every draft. */
export const SummaryLine: Story = {
  render: () => <Summary />,
}
