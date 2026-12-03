import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {FieldEntry} from '../lib/form'
import type {RecordFieldsLayout} from '../lib/record'
import type {RecordSave} from '../lib/record-components'
import {Form} from './Form'
import {RecordFields} from './RecordFields'

interface Task {
  id: string
  title: string
  status: string | null
  priority: string | null
  due: string | null
}

type TaskValues = Omit<Task, 'id'>

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    editable: true,
    options: [
      {value: 'open', label: 'Open'},
      {value: 'done', label: 'Done'},
    ],
  },
  {
    id: 'priority',
    label: 'Priority',
    type: 'select',
    editable: true,
    options: [
      {value: 'high', label: 'High'},
      {value: 'low', label: 'Low'},
    ],
  },
  {id: 'due', label: 'Due', type: 'date', editable: true},
])

const task: Task = {id: 'A-1', title: 'Order toner', status: 'open', priority: 'high', due: null}

interface HarnessProps {
  save: RecordSave<TaskValues, TaskValues>
  entries: readonly FieldEntry[]
  layout?: RecordFieldsLayout
  columns?: 1 | 2 | 3 | 4
}

function Harness({save, entries, layout, columns}: HarnessProps) {
  const form = useRecordForm<Task, TaskValues>({fields, record: task, save})
  return (
    <Form form={form} aria-label="Task">
      <RecordFields fields={entries} layout={layout} columns={columns} />
      <output data-testid="dirty">{String(form.dirty)}</output>
    </Form>
  )
}

const saves: [string, () => RecordSave<TaskValues, TaskValues>][] = [
  ['per field', () => ({mode: 'field', saveField: vi.fn(() => ({ok: true as const}))})],
  ['explicitly', () => ({mode: 'explicit', submit: vi.fn(() => ({ok: true as const}))})],
]

describe.each(saves)('RecordFields saving %s', (_mode, makeSave) => {
  it('lays out the placed fields in their order with what each placement changes', () => {
    render(<Harness save={makeSave()} entries={['status', {field: 'title', label: 'Subject'}]} />)
    const labels = [...document.querySelectorAll('label')].map(label => label.textContent)
    expect(labels).toEqual(['Status', 'Subject'])
    expect(screen.queryByText('Due')).not.toBeInTheDocument()
  })

  it('spreads the fields over grid columns and lets a field span them', () => {
    render(<Harness save={makeSave()} entries={['status', 'priority', {field: 'title', span: 'full'}]} columns={2} />)
    const grid = document.querySelector('[data-slot="record-fields"]') as HTMLElement
    expect(grid.className).toContain('md:grid-cols-2')
    const title = [...grid.children].find(child => child.textContent?.includes('Title')) as HTMLElement
    expect(title.className).toContain('col-span-full')
  })

  it('puts the label beside the value in one label column for the card in the inline layout', () => {
    render(<Harness save={makeSave()} entries={['status', 'priority']} layout="inline" />)
    const grid = document.querySelector('[data-slot="record-fields"]') as HTMLElement
    expect(grid).toHaveAttribute('data-layout', 'inline')
    // The card's grid has a label track as wide as the longest label, at most 40 %, and is the container the width is read from.
    expect(grid.className).toContain('@min-[28rem]:grid-cols-[fit-content(40%)_minmax(0,1fr)]')
    expect(grid.parentElement).toHaveClass('@container')
    expect(grid.children).toHaveLength(2)
    for (const frame of grid.children) {
      // Each field is a subgrid of it from 28rem on, with its label right-aligned; below that the label stands above.
      expect(frame).not.toHaveClass('@container')
      expect(frame.className).toContain('@min-[28rem]:grid-cols-subgrid')
      expect(frame.className).toContain('@min-[28rem]:[&>label]:justify-end')
      expect(frame.className).toContain('@min-[28rem]:[&>label]:text-right')
      expect(frame).toHaveClass('col-span-full')
    }
  })

  it('shows a property row of chips that each change their field', async () => {
    const user = userEvent.setup()
    render(<Harness save={makeSave()} entries={['status', 'priority', 'due']} layout="chips" />)
    const row = document.querySelector('[data-slot="record-fields"]') as HTMLElement
    expect(row).toHaveAttribute('data-layout', 'chips')
    expect(within(row).getByRole('button', {name: 'Status: Open'})).toBeInTheDocument()
    expect(within(row).getByRole('button', {name: 'Priority: High'})).toBeInTheDocument()
    await user.click(within(row).getByRole('button', {name: 'Priority: High'}))
    await user.click(await screen.findByRole('menuitemradio', {name: 'Low'}))
    expect(await within(row).findByRole('button', {name: 'Priority: Low'})).toBeInTheDocument()
  })

  it('throws for an entry that names no field of the form', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Harness save={makeSave()} entries={['owner']} />)).toThrow('No field "owner" among the fields of the form.')
    vi.restoreAllMocks()
  })
})

describe('RecordFields presentation', () => {
  it('reads quietly when the record saves per field and saves a chosen chip at once', async () => {
    const user = userEvent.setup()
    const saveField = vi.fn(() => ({ok: true as const}))
    render(<Harness save={{mode: 'field', saveField}} entries={['title', 'status']} />)
    expect(screen.getByRole('button', {name: /^Edit Title/})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: /^Edit Status/})).toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: /^Edit Status/}))
    await user.click(await screen.findByRole('option', {name: 'Done'}))
    await waitFor(() => expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'status', value: 'done'})))
  })

  it('stands open when the record saves explicitly', () => {
    render(<Harness save={{mode: 'explicit', submit: () => ({ok: true})}} entries={['title', 'status']} />)
    expect(screen.getByRole('textbox', {name: 'Title'})).toHaveValue('Order toner')
    expect(screen.getByRole('combobox', {name: 'Status'})).toBeInTheDocument()
  })
})
