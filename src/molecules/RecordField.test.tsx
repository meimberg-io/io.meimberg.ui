import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {ReactNode} from 'react'
import {useWatch} from 'react-hook-form'
import {z} from 'zod'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import type {RecordSave} from '../lib/record-components'
import {Form} from '../organisms/Form'
import {RecordField, RecordFieldScope} from './RecordField'
import {SaveBar} from './SaveBar'

interface Ticket {
  id: string
  title: string
  status: string | null
  due: string | null
  area: string | null
  list: string | null
  reference: string
}

type TicketValues = Omit<Ticket, 'id'>

const STATUS = [
  {value: 'open', label: 'Open'},
  {value: 'done', label: 'Done'},
]

const fields = defineFields<Ticket>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'status', label: 'Status', type: 'select', editable: true, options: STATUS},
  {id: 'due', label: 'Due', type: 'date', editable: true},
  {
    id: 'area',
    label: 'Area',
    type: 'select',
    editable: true,
    options: [
      {value: 'it', label: 'IT'},
      {value: 'hr', label: 'HR'},
    ],
  },
  {
    id: 'list',
    label: 'List',
    type: 'select',
    editable: true,
    dependsOn: 'area',
    options: [
      {value: 'printers', label: 'Printers'},
      {value: 'payroll', label: 'Payroll'},
    ],
    optionsFor: context =>
      context.area === 'it' ? [{value: 'printers', label: 'Printers'}] : context.area === 'hr' ? [{value: 'payroll', label: 'Payroll'}] : [],
  },
  {id: 'reference', label: 'Reference', type: 'text'},
])

const ticket: Ticket = {id: 'T-1', title: 'Printer jams', status: 'open', due: '2026-12-01', area: 'it', list: 'printers', reference: 'R-77'}

const schema = z.object({
  title: z.string().min(1, 'Enter a title'),
  status: z.string().nullable(),
  due: z.string().nullable(),
  area: z.string().nullable(),
  list: z.string().nullable(),
  reference: z.string(),
})

function Harness({save, record = ticket, children}: {save: RecordSave<TicketValues, TicketValues>; record?: Ticket; children: ReactNode}) {
  const form = useRecordForm<Ticket, TicketValues>({fields, record, schema, save})
  return (
    <Form form={form} aria-label="Ticket">
      {children}
      <output data-testid="dirty">{String(form.dirty)}</output>
      <SaveBar position="static" />
    </Form>
  )
}

const fieldStatus = () => document.querySelector('[data-slot="field-status"]')

const fieldSave = (saveField: () => FormSaveResult = vi.fn(() => ({ok: true as const}))) => ({mode: 'field' as const, saveField})

function DependentHarness({save}: {save: RecordSave<TicketValues, TicketValues>}) {
  const form = useRecordForm<Ticket, TicketValues>({fields, record: ticket, schema, save})
  const list = useWatch({control: form.methods.control, name: 'list'})
  return (
    <Form form={form} aria-label="Ticket">
      <RecordField name="area" presentation="control" />
      <RecordField name="list" presentation="control" />
      <output data-testid="list">{JSON.stringify(list)}</output>
    </Form>
  )
}

describe('RecordField with an open dependent select (R-27)', () => {
  it.each([
    ['explicitly', {mode: 'explicit', submit: () => undefined}],
    ['per field', {mode: 'field', saveField: () => ({ok: true})}],
  ] as const)('clears it to null and says why when the record saves %s', async (_, save) => {
    const user = userEvent.setup()
    render(<DependentHarness save={save as RecordSave<TicketValues, TicketValues>} />)
    expect(screen.getByRole('combobox', {name: 'List'})).toHaveTextContent('Printers')
    await user.click(screen.getByRole('combobox', {name: 'Area'}))
    await user.click(await screen.findByRole('option', {name: 'HR'}))
    expect(await screen.findByText('Cleared because Area changed')).toBeInTheDocument()
    expect(screen.getByTestId('list')).toHaveTextContent('null')
  })
})

describe('RecordField saving per field', () => {
  it('names the quiet button by its edit label and then the value it shows', () => {
    render(
      <Harness save={fieldSave()}>
        <RecordField name="title" />
      </Harness>,
    )
    const quiet = screen.getByRole('button', {name: 'Edit Title Printer jams'})
    expect(quiet).toHaveTextContent('Printer jams')
    expect(quiet).not.toHaveAttribute('aria-label')
  })

  it('reads quietly as text and turns into its input on click', async () => {
    const user = userEvent.setup()
    render(
      <Harness save={fieldSave()}>
        <RecordField name="title" />
      </Harness>,
    )
    const quiet = screen.getByRole('button', {name: /^Edit Title/})
    expect(quiet).toHaveTextContent('Printer jams')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    await user.click(quiet)
    const input = screen.getByRole('textbox', {name: 'Title'})
    expect(input).toHaveValue('Printer jams')
    expect(input).toHaveFocus()
  })

  it('saves on Enter, turns back into text with the focus and shows saved', async () => {
    const user = userEvent.setup()
    const saveField = vi.fn(() => ({ok: true as const}))
    render(
      <Harness save={fieldSave(saveField)}>
        <RecordField name="title" />
      </Harness>,
    )
    await user.click(screen.getByRole('button', {name: /^Edit Title/}))
    const input = screen.getByRole('textbox', {name: 'Title'})
    await user.clear(input)
    await user.type(input, 'Printer offline{Enter}')
    await waitFor(() => expect(fieldStatus()).toHaveTextContent('Saved'))
    expect(saveField).toHaveBeenCalledTimes(1)
    expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'title', value: 'Printer offline', previous: 'Printer jams'}))
    const quiet = screen.getByRole('button', {name: /^Edit Title/})
    expect(quiet).toHaveTextContent('Printer offline')
    expect(quiet).toHaveFocus()
  })

  it('opens the input on F2 and on Enter', async () => {
    const user = userEvent.setup()
    render(
      <Harness save={fieldSave()}>
        <RecordField name="title" />
        <RecordField name="reference" mode="edit" />
      </Harness>,
    )
    screen.getByRole('button', {name: /^Edit Title/}).focus()
    await user.keyboard('{F2}')
    expect(screen.getByRole('textbox', {name: 'Title'})).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.getByRole('button', {name: /^Edit Title/})).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', {name: 'Title'})).toHaveFocus()
  })

  it('restores the value on Escape and saves nothing', async () => {
    const user = userEvent.setup()
    const saveField = vi.fn(() => ({ok: true as const}))
    render(
      <Harness save={fieldSave(saveField)}>
        <RecordField name="title" />
      </Harness>,
    )
    await user.click(screen.getByRole('button', {name: /^Edit Title/}))
    await user.type(screen.getByRole('textbox', {name: 'Title'}), ' again')
    await user.keyboard('{Escape}')
    expect(screen.getByRole('button', {name: /^Edit Title/})).toHaveTextContent('Printer jams')
    await user.tab()
    expect(saveField).not.toHaveBeenCalled()
  })

  it('saves when the focus leaves the input and reads as text again', async () => {
    const user = userEvent.setup()
    const saveField = vi.fn(() => ({ok: true as const}))
    render(
      <Harness save={fieldSave(saveField)}>
        <RecordField name="title" />
        <button type="button">Elsewhere</button>
      </Harness>,
    )
    await user.click(screen.getByRole('button', {name: /^Edit Title/}))
    await user.type(screen.getByRole('textbox', {name: 'Title'}), '!')
    await user.click(screen.getByRole('button', {name: 'Elsewhere'}))
    await waitFor(() => expect(saveField).toHaveBeenCalledTimes(1))
    expect(screen.getByRole('button', {name: /^Edit Title/})).toHaveTextContent('Printer jams!')
    expect(screen.getByRole('button', {name: 'Elsewhere'})).toHaveFocus()
  })

  it('shows the error of the save at the field and keeps the attempted value', async () => {
    const user = userEvent.setup()
    const saveField = vi.fn(() => ({ok: false as const, fieldErrors: {title: ['A ticket with this title exists']}}))
    render(
      <Harness save={fieldSave(saveField)}>
        <RecordField name="title" />
      </Harness>,
    )
    await user.click(screen.getByRole('button', {name: /^Edit Title/}))
    const input = screen.getByRole('textbox', {name: 'Title'})
    await user.clear(input)
    await user.type(input, 'Duplicate{Enter}')
    expect(await screen.findByText('A ticket with this title exists')).toBeInTheDocument()
    const quiet = screen.getByRole('button', {name: /^Edit Title/})
    expect(quiet).toHaveTextContent('Duplicate')
    expect(quiet).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByTestId('dirty')).toHaveTextContent('true')
  })

  it('checks the field against the schema before it saves', async () => {
    const user = userEvent.setup()
    const saveField = vi.fn(() => ({ok: true as const}))
    render(
      <Harness save={fieldSave(saveField)}>
        <RecordField name="title" />
      </Harness>,
    )
    await user.click(screen.getByRole('button', {name: /^Edit Title/}))
    await user.clear(screen.getByRole('textbox', {name: 'Title'}))
    await user.keyboard('{Enter}')
    expect(await screen.findByText('Enter a title')).toBeInTheDocument()
    expect(saveField).not.toHaveBeenCalled()
  })

  it('opens the list of a select at once and saves the choice', async () => {
    const user = userEvent.setup()
    const saveField = vi.fn(() => ({ok: true as const}))
    render(
      <Harness save={fieldSave(saveField)}>
        <RecordField name="status" />
      </Harness>,
    )
    await user.click(screen.getByRole('button', {name: /^Edit Status/}))
    await user.click(await screen.findByRole('option', {name: 'Done'}))
    await waitFor(() => expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'status', value: 'done'})))
    const quiet = await screen.findByRole('button', {name: /^Edit Status/})
    expect(quiet).toHaveTextContent('Done')
    await waitFor(() => expect(quiet).toHaveFocus())
  })

  it('locks a dependent field with its hint and names the field whose change cleared it', async () => {
    const user = userEvent.setup()
    const saveField = vi.fn(() => ({ok: true as const}))
    render(
      <Harness save={fieldSave(saveField)} record={{...ticket, area: null, list: null}}>
        <RecordField name="area" />
        <RecordField name="list" />
      </Harness>,
    )
    expect(screen.getByRole('button', {name: /^Edit List/})).toBeDisabled()
    expect(screen.getByText('Choose Area first')).toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: /^Edit Area/}))
    await user.click(await screen.findByRole('option', {name: 'IT'}))
    await waitFor(() => expect(screen.getByRole('button', {name: /^Edit List/})).toBeEnabled())
    await user.click(screen.getByRole('button', {name: /^Edit List/}))
    await user.click(await screen.findByRole('option', {name: 'Printers'}))
    await waitFor(() => expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'list', value: 'printers'})))
    await user.click(screen.getByRole('button', {name: /^Edit Area/}))
    await user.click(await screen.findByRole('option', {name: 'HR'}))
    expect(await screen.findByText('Cleared because Area changed')).toBeInTheDocument()
    expect(screen.getByRole('button', {name: /^Edit List/})).toHaveTextContent('–')
    await waitFor(() => expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'list', value: null})))
  })

  it('offers the actions at its edge and saves what they set', async () => {
    const user = userEvent.setup()
    const saveField = vi.fn(() => ({ok: true as const}))
    render(
      <Harness save={fieldSave(saveField)}>
        <RecordField name="due" actions={['now', 'clear']} />
      </Harness>,
    )
    expect(screen.getByRole('button', {name: 'Today'})).toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: 'Clear'}))
    await waitFor(() => expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'due', value: null})))
    expect(screen.getByRole('button', {name: 'Clear'})).toBeDisabled()
  })

  it('is the container whose width collapses its edge actions, and only with edge actions', () => {
    const {container} = render(
      <Harness save={fieldSave()}>
        <RecordField name="due" actions={['now', 'clear']} />
        <RecordField name="title" />
      </Harness>,
    )
    const [due, title] = [...container.querySelectorAll('[data-slot="record-field"]')]
    expect(due).toHaveClass('@container')
    expect(within(due as HTMLElement).getByRole('button', {name: 'Today'})).toHaveClass('@max-[16rem]:hidden')
    expect(title).not.toHaveClass('@container')
  })

  it('shows a field the definition does not mark editable as its value', () => {
    render(
      <Harness save={fieldSave()}>
        <RecordField name="reference" actions={['clear']} />
      </Harness>,
    )
    expect(screen.getByText('R-77')).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: /^Edit Reference/})).not.toBeInTheDocument()
    expect(screen.queryByRole('button', {name: 'Clear'})).not.toBeInTheDocument()
  })

  it('stands open with presentation control and saves on leaving', async () => {
    const user = userEvent.setup()
    const saveField = vi.fn(() => ({ok: true as const}))
    render(
      <Harness save={fieldSave(saveField)}>
        <RecordField name="title" presentation="control" />
      </Harness>,
    )
    const input = screen.getByRole('textbox', {name: 'Title'})
    await user.type(input, '!')
    await user.tab()
    await waitFor(() => expect(saveField).toHaveBeenCalledTimes(1))
    expect(screen.getByRole('textbox', {name: 'Title'})).toHaveValue('Printer jams!')
  })
})

describe('RecordField saving explicitly', () => {
  const explicit = (submit: () => FormSaveResult = vi.fn(() => ({ok: true as const}))) => ({mode: 'explicit' as const, submit})

  it('stands open as its input and saves with the record', async () => {
    const user = userEvent.setup()
    const submit = vi.fn(() => ({ok: true as const}))
    render(
      <Harness save={explicit(submit)}>
        <RecordField name="title" />
      </Harness>,
    )
    const input = screen.getByRole('textbox', {name: 'Title'})
    await user.clear(input)
    await user.type(input, 'Printer offline')
    await user.tab()
    expect(fieldStatus()).toBeNull()
    expect(screen.getByTestId('dirty')).toHaveTextContent('true')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({title: 'Printer offline'}), expect.anything())
  })

  it('reads quietly with presentation quiet and keeps the change for the save', async () => {
    const user = userEvent.setup()
    render(
      <Harness save={explicit()}>
        <RecordField name="title" presentation="quiet" />
      </Harness>,
    )
    await user.click(screen.getByRole('button', {name: /^Edit Title/}))
    await user.type(screen.getByRole('textbox', {name: 'Title'}), '!{Enter}')
    expect(screen.getByRole('button', {name: /^Edit Title/})).toHaveTextContent('Printer jams!')
    expect(screen.getByTestId('dirty')).toHaveTextContent('true')
  })

  it('shows the hint of a locked field and disables its input', () => {
    render(
      <Harness save={explicit()} record={{...ticket, area: null, list: null}}>
        <RecordField name="list" />
      </Harness>,
    )
    expect(screen.getByRole('combobox', {name: 'List'})).toBeDisabled()
    expect(screen.getByText('Choose Area first')).toBeInTheDocument()
  })

  it('follows mode and readOnly over the definition', () => {
    render(
      <Harness save={explicit()}>
        <RecordField name="title" readOnly />
        <RecordField name="status" mode="read" />
        <RecordField name="reference" mode="edit" />
      </Harness>,
    )
    expect(screen.queryByRole('textbox', {name: 'Title'})).not.toBeInTheDocument()
    expect(screen.getByText('Printer jams')).toBeInTheDocument()
    expect(screen.queryByRole('combobox', {name: 'Status'})).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', {name: 'Reference'})).toHaveValue('R-77')
  })

  it('edits every field it places inside a scope that edits placed fields', () => {
    render(
      <Harness save={explicit()}>
        <RecordFieldScope edits="placed">
          <RecordField name="reference" />
        </RecordFieldScope>
      </Harness>,
    )
    expect(screen.getByRole('textbox', {name: 'Reference'})).toHaveValue('R-77')
  })

  it('shows a placement label, hint and description and the label beside the value inline', () => {
    render(
      <Harness save={explicit()}>
        <RecordField name="title" label="Subject" hint="required" description="What the ticket is about" layout="inline" />
      </Harness>,
    )
    const input = screen.getByRole('textbox', {name: /Subject/})
    expect(input).toHaveValue('Printer jams')
    expect(screen.getByText('required')).toBeInTheDocument()
    expect(screen.getByText('What the ticket is about')).toBeInTheDocument()
    expect(input.closest('[data-slot="record-field"]')?.parentElement?.className).toContain('grid-cols-[minmax(6rem,40%)_minmax(0,1fr)]')
  })

  it('renders as a chip that names itself by label and value', async () => {
    const user = userEvent.setup()
    render(
      <Harness save={explicit()}>
        <RecordField name="status" appearance="chip" />
      </Harness>,
    )
    const chip = screen.getByRole('button', {name: 'Status: Open'})
    await user.click(chip)
    await user.click(await screen.findByRole('menuitemradio', {name: 'Done'}))
    expect(await screen.findByRole('button', {name: 'Status: Done'})).toBeInTheDocument()
    expect(screen.getByTestId('dirty')).toHaveTextContent('true')
  })

  it('throws for a name the form does not know', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() =>
      render(
        <Harness save={explicit()}>
          <RecordField name="unknown" />
        </Harness>,
      ),
    ).toThrow('No field "unknown" among the fields of the form.')
    vi.restoreAllMocks()
  })
})
