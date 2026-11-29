import {describe, expect, it} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {RecordForm} from '../lib/record-components'
import {FormDialog} from '../organisms/FormDialog'
import {Form} from '../organisms/Form'
import {RecordFields} from '../organisms/RecordFields'
import {RecordValue} from './RecordValue'

interface Task {
  id: string
  title: string
  area: string | null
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
      {value: 'sales', label: 'Sales'},
      {value: 'team', label: 'Team'},
    ],
  },
])

const SAVE = {mode: 'explicit', submit: () => ({ok: true})} as const

function useTaskForm(record?: Task): RecordForm<Task, TaskValues> {
  return useRecordForm<Task, TaskValues>({fields, record, defaultValues: record === undefined ? {title: '', area: null} : undefined, save: SAVE})
}

describe('RecordValue', () => {
  it('reads the value of a field of the surrounding form as the field formats it', () => {
    function Harness() {
      const form = useTaskForm({id: '1', title: 'Order toner', area: 'sales'})
      return (
        <Form form={form}>
          <RecordValue name="area" />
        </Form>
      )
    }
    render(<Harness />)
    expect(document.querySelector('[data-slot="record-value"]')).toHaveTextContent('Sales')
  })

  it('follows the draft of the field, in the head of a dialog outside the form body (gap 84)', async () => {
    const user = userEvent.setup()
    function Harness() {
      const form = useTaskForm()
      return (
        <FormDialog open onOpenChange={() => {}} title="New task" form={form} submitLabel="Create" headerEnd={<RecordValue name="area" display={({value}) => <span>Area {String(value)}</span>} />}>
          <RecordFields fields={['title', 'area']} />
        </FormDialog>
      )
    }
    render(<Harness />)
    const head = () => document.querySelector<HTMLElement>('[data-slot="header-end"]')!
    expect(within(head()).queryByText(/^Area/)).toBeNull()
    await user.click(screen.getByRole('combobox', {name: 'Area'}))
    await user.click(await screen.findByRole('option', {name: 'Team'}))
    expect(head()).toHaveTextContent('Area team')
  })

  it('shows the placeholder while the field is empty and takes a form outside any Form', () => {
    function Harness() {
      const form = useTaskForm()
      return <RecordValue form={form} name="area" placeholder="No area" />
    }
    render(<Harness />)
    const value = document.querySelector('[data-slot="record-value"]')!
    expect(value).toHaveTextContent('No area')
    expect(value).toHaveAttribute('data-empty')
  })

  it('needs a form and a field of it', () => {
    expect(() => render(<RecordValue name="area" />)).toThrow('RecordValue needs a `form` prop or a surrounding <Form>.')
    function Harness() {
      const form = useTaskForm()
      return <RecordValue form={form} name="nope" />
    }
    expect(() => render(<Harness />)).toThrow('No field "nope" among the fields of the form.')
  })
})
