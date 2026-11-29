import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useEffect, useState, type FormEvent, type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {z} from 'zod'
import {z as z3} from 'zod/v3'
import {recordFormShared, useRecordFormSections} from '../hooks/form-context'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {FormSaveResult, StandardSchema} from '../lib/form'
import {recordSectionLayout, sectionOfField, tabOfSection, type RecordSection} from '../lib/record'
import type {FieldChange, RecordForm, RecordSave} from '../lib/record-components'
import {Form} from './Form'
import {FormErrorSummary} from '../molecules/FormErrorSummary'
import {FormField} from '../molecules/FormField'
import {SaveBar} from '../molecules/SaveBar'
import {RecordRows} from './RecordRows'

interface Ticket {
  id: string
  title: string
  code: string
  area: string | null
  list: string | null
}

interface TicketValues {
  title: string
  code: string
  area: string | null
  list: string | null
}

const fields = defineFields<Ticket>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'code', label: 'Code', type: 'text', editable: true},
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
])

const ticket: Ticket = {id: 'T-1', title: 'Printer jams', code: 'PRN', area: 'it', list: 'printers'}

const schemas: [string, StandardSchema<TicketValues, TicketValues>][] = [
  [
    'zod 4',
    z.object({
      title: z.string().min(1, 'Enter a title'),
      code: z.string().regex(/^[A-Z]+$/, 'Use capitals'),
      area: z.string().nullable(),
      list: z.string().nullable(),
    }),
  ],
  [
    'zod 3',
    z3.object({
      title: z3.string().min(1, 'Enter a title'),
      code: z3.string().regex(/^[A-Z]+$/, 'Use capitals'),
      area: z3.string().nullable(),
      list: z3.string().nullable(),
    }),
  ],
]

function TextInput({name, label}: {name: string; label: string}) {
  return (
    <FormField name={name} label={label}>
      {binding => (
        <input
          ref={binding.ref}
          value={String(binding.value ?? '')}
          onChange={event => binding.onChange(event.target.value)}
          onBlur={binding.onBlur}
          aria-invalid={binding.invalid}
          disabled={binding.disabled}
        />
      )}
    </FormField>
  )
}

function SelectInput({name, label, options}: {name: string; label: string; options: {value: string; label: string}[]}) {
  return (
    <FormField name={name} label={label}>
      {binding => (
        <select
          ref={binding.ref}
          value={String(binding.value ?? '')}
          onChange={event => binding.onChange(event.target.value === '' ? null : event.target.value)}
          onBlur={binding.onBlur}
          disabled={binding.disabled}
        >
          <option value="">None</option>
          {options.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </FormField>
  )
}

interface TicketFormProps {
  save: RecordSave<TicketValues, TicketValues>
  schema?: StandardSchema<TicketValues, TicketValues>
  record?: Ticket
  extra?: (form: RecordForm<Ticket, TicketValues>) => ReactNode
}

function TicketForm({save, schema, record = ticket, extra}: TicketFormProps) {
  const form = useRecordForm<Ticket, TicketValues>({fields, record, schema, save})
  return (
    <Form form={form} aria-label="Ticket">
      <FormErrorSummary />
      <TextInput name="title" label="Title" />
      <TextInput name="code" label="Code" />
      <SelectInput
        name="area"
        label="Area"
        options={[
          {value: 'it', label: 'IT'},
          {value: 'hr', label: 'HR'},
        ]}
      />
      <SelectInput
        name="list"
        label="List"
        options={[
          {value: 'printers', label: 'Printers'},
          {value: 'payroll', label: 'Payroll'},
        ]}
      />
      <output data-testid="status">{form.fieldStatus('title')}</output>
      <output data-testid="dirty">{String(form.dirty)}</output>
      {extra?.(form)}
      <SaveBar />
    </Form>
  )
}

describe.each(schemas)('Form with %s', (_version, schema) => {
  describe('saving per field', () => {
    it('saves a changed field when the user leaves it and reads saved', async () => {
      const user = userEvent.setup()
      const saveField = vi.fn(() => ({ok: true as const}))
      render(<TicketForm schema={schema} save={{mode: 'field', saveField}} />)
      const title = screen.getByLabelText('Title')
      await user.clear(title)
      await user.type(title, 'Printer offline')
      expect(saveField).not.toHaveBeenCalled()
      await user.tab()
      await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('saved'))
      expect(saveField).toHaveBeenCalledTimes(1)
      expect(saveField).toHaveBeenCalledWith({
        name: 'title',
        value: 'Printer offline',
        parsed: 'Printer offline',
        previous: 'Printer jams',
        values: {title: 'Printer offline', code: 'PRN', area: 'it', list: 'printers'},
      })
      expect(screen.getByTestId('dirty')).toHaveTextContent('false')
      expect(screen.queryByRole('region', {name: 'Unsaved changes'})).not.toBeInTheDocument()
    })

    it('does not save a field whose value did not change', async () => {
      const user = userEvent.setup()
      const saveField = vi.fn()
      render(<TicketForm schema={schema} save={{mode: 'field', saveField}} />)
      await user.click(screen.getByLabelText('Title'))
      await user.tab()
      expect(saveField).not.toHaveBeenCalled()
    })

    it('shows the error of the server at the field and keeps the attempted value', async () => {
      const user = userEvent.setup()
      const saveField = vi.fn(() => ({ok: false as const, fieldErrors: {title: ['A ticket with this title exists']}}))
      render(<TicketForm schema={schema} save={{mode: 'field', saveField}} />)
      const title = screen.getByLabelText('Title')
      await user.clear(title)
      await user.type(title, 'Duplicate')
      await user.tab()
      expect(await screen.findByText('A ticket with this title exists')).toBeInTheDocument()
      expect(title).toHaveValue('Duplicate')
      expect(title).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByTestId('status')).toHaveTextContent('error')
      expect(screen.getByTestId('dirty')).toHaveTextContent('true')
    })

    it('shows a message about the form at the field it saved', async () => {
      const user = userEvent.setup()
      const saveField = vi.fn(async () => ({ok: false as const, message: 'The ticket is locked'}))
      render(<TicketForm schema={schema} save={{mode: 'field', saveField}} />)
      await user.type(screen.getByLabelText('Title'), '!')
      await user.tab()
      expect(await screen.findByText('The ticket is locked')).toBeInTheDocument()
    })

    it('names a save that threw without a message with the fallback label', async () => {
      const user = userEvent.setup()
      const saveField = vi.fn(async () => {
        throw new Error('')
      })
      render(<TicketForm schema={schema} save={{mode: 'field', saveField}} />)
      await user.type(screen.getByLabelText('Title'), '!')
      await user.tab()
      expect(await screen.findByText('Saving failed.')).toBeInTheDocument()
      expect(screen.getByLabelText('Title')).toHaveValue('Printer jams!')
    })

    it('checks the field against the whole schema and reports only what concerns it', async () => {
      const user = userEvent.setup()
      const saveField = vi.fn(() => undefined)
      render(<TicketForm schema={schema} record={{...ticket, code: 'lower'}} save={{mode: 'field', saveField}} />)
      const title = screen.getByLabelText('Title')
      await user.clear(title)
      await user.tab()
      expect(await screen.findByText('Enter a title')).toBeInTheDocument()
      expect(screen.queryByText('Use capitals')).not.toBeInTheDocument()
      expect(saveField).not.toHaveBeenCalled()

      await user.type(title, 'Fixed')
      await user.tab()
      await waitFor(() => expect(saveField).toHaveBeenCalledTimes(1))
      expect(screen.queryByText('Enter a title')).not.toBeInTheDocument()
      expect(screen.queryByText('Use capitals')).not.toBeInTheDocument()
    })

    it('takes the values of the record the server stored', async () => {
      const user = userEvent.setup()
      const saveField = vi.fn(() => ({ok: true as const, record: {...ticket, title: 'Printer jams (2)'}}))
      render(<TicketForm schema={schema} save={{mode: 'field', saveField}} />)
      await user.type(screen.getByLabelText('Title'), ' again')
      await user.tab()
      await waitFor(() => expect(screen.getByLabelText('Title')).toHaveValue('Printer jams (2)'))
    })

    it('ignores Cmd+S', async () => {
      const user = userEvent.setup()
      const saveField = vi.fn()
      render(<TicketForm schema={schema} save={{mode: 'field', saveField}} />)
      await user.click(screen.getByLabelText('Title'))
      await user.keyboard('{Meta>}s{/Meta}')
      expect(saveField).not.toHaveBeenCalled()
    })
  })

  describe('saving explicitly', () => {
    it('shows the errors of the server at the fields and in the overview, which jumps to the field', async () => {
      const user = userEvent.setup()
      const submit = vi.fn(async () => ({
        ok: false as const,
        message: 'The ticket changed in the meantime',
        fieldErrors: {code: ['This code is taken']},
      }))
      render(<TicketForm schema={schema} save={{mode: 'explicit', submit}} />)
      await user.type(screen.getByLabelText('Title'), '!')
      const bar = screen.getByRole('region', {name: 'Unsaved changes'})
      await user.click(within(bar).getByRole('button', {name: 'Save'}))

      const summary = await screen.findByRole('alert')
      expect(within(summary).getByRole('heading')).toHaveTextContent('Check 2 entries')
      expect(within(summary).getByText('The ticket changed in the meantime')).toBeInTheDocument()
      const link = within(summary).getByRole('button', {name: 'Code: This code is taken'})
      expect(screen.getByText('This code is taken', {selector: 'p'})).toBeInTheDocument()
      expect(screen.getByLabelText('Title')).toHaveValue('Printer jams!')
      expect(within(bar).getByRole('button', {name: '2 errors'})).toBeInTheDocument()

      await user.click(link)
      await waitFor(() => expect(screen.getByLabelText('Code')).toHaveFocus())
    })

    it('submits the values the schema returned with the names that changed', async () => {
      const user = userEvent.setup()
      const submit = vi.fn(() => ({ok: true as const}))
      render(<TicketForm schema={schema} save={{mode: 'explicit', submit}} />)
      await user.type(screen.getByLabelText('Title'), '!')
      await user.click(screen.getByRole('button', {name: 'Save'}))
      await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
      expect(submit).toHaveBeenCalledWith(
        {title: 'Printer jams!', code: 'PRN', area: 'it', list: 'printers'},
        {dirtyNames: ['title'], previous: {title: 'Printer jams', code: 'PRN', area: 'it', list: 'printers'}},
      )
      await waitFor(() => expect(screen.queryByRole('region', {name: 'Unsaved changes'})).not.toBeInTheDocument())
      expect(screen.getByLabelText('Title')).toHaveValue('Printer jams!')
    })

    it('does not submit invalid values and moves the focus to the first invalid field', async () => {
      const user = userEvent.setup()
      const submit = vi.fn()
      render(<TicketForm schema={schema} save={{mode: 'explicit', submit}} />)
      await user.clear(screen.getByLabelText('Code'))
      await user.type(screen.getByLabelText('Code'), 'abc')
      await user.clear(screen.getByLabelText('Title'))
      await user.click(screen.getByRole('button', {name: 'Save'}))
      await waitFor(() => expect(screen.getByLabelText('Title')).toHaveFocus())
      expect(submit).not.toHaveBeenCalled()
      const summary = screen.getByRole('alert')
      const entries = within(summary).getAllByRole('button').map(button => button.textContent)
      expect(entries).toEqual(['Title: Enter a title', 'Code: Use capitals'])
    })

    it('checks a field again as it changes once a save was tried', async () => {
      const user = userEvent.setup()
      render(<TicketForm schema={schema} save={{mode: 'explicit', submit: vi.fn()}} />)
      await user.clear(screen.getByLabelText('Title'))
      await user.click(screen.getByRole('button', {name: 'Save'}))
      expect(await screen.findByText('Enter a title', {selector: 'p'})).toBeInTheDocument()
      await user.type(screen.getByLabelText('Title'), 'Back')
      await waitFor(() => expect(screen.queryByText('Enter a title', {selector: 'p'})).not.toBeInTheDocument())
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('discards every change and every error', async () => {
      const user = userEvent.setup()
      const submit = vi.fn(() => ({ok: false as const, fieldErrors: {title: ['Taken']}}))
      render(<TicketForm schema={schema} save={{mode: 'explicit', submit}} />)
      await user.type(screen.getByLabelText('Title'), '!')
      await user.click(screen.getByRole('button', {name: 'Save'}))
      expect(await screen.findByRole('alert')).toBeInTheDocument()
      await user.click(screen.getByRole('button', {name: 'Discard'}))
      expect(screen.getByLabelText('Title')).toHaveValue('Printer jams')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.queryByRole('region', {name: 'Unsaved changes'})).not.toBeInTheDocument()
    })

    it.each([
      ['Cmd+S', '{Meta>}s{/Meta}'],
      ['Ctrl+S', '{Control>}s{/Control}'],
    ])('saves on %s', async (_name, keys) => {
      const user = userEvent.setup()
      const submit = vi.fn(() => undefined)
      render(<TicketForm schema={schema} save={{mode: 'explicit', submit}} />)
      await user.type(screen.getByLabelText('Title'), '!')
      await user.keyboard(keys)
      await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
    })

    it('shows a save that threw as a message about the form', async () => {
      const user = userEvent.setup()
      const submit = vi.fn(async () => {
        throw new Error('Network down')
      })
      render(<TicketForm schema={schema} save={{mode: 'explicit', submit}} />)
      await user.type(screen.getByLabelText('Title'), '!')
      await user.click(screen.getByRole('button', {name: 'Save'}))
      expect(await screen.findByRole('alert')).toHaveTextContent('Network down')
    })

    it('saves on a button that declares type submit, not on one that leaves the type out', async () => {
      const user = userEvent.setup()
      const submit = vi.fn(() => undefined)
      render(
        <TicketForm
          schema={schema}
          save={{mode: 'explicit', submit}}
          extra={() => (
            <>
              <button>Open filter</button>
              <button type="submit">Submit ticket</button>
            </>
          )}
        />,
      )
      await user.type(screen.getByLabelText('Title'), '!')
      await user.click(screen.getByRole('button', {name: 'Open filter'}))
      await new Promise(resolve => setTimeout(resolve, 0))
      expect(submit).not.toHaveBeenCalled()
      await user.click(screen.getByRole('button', {name: 'Submit ticket'}))
      await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
    })

    it('does not save on the submit of a form in a portal inside it', async () => {
      const user = userEvent.setup()
      const submit = vi.fn(() => undefined)
      const onLink = vi.fn((event: FormEvent) => event.preventDefault())
      render(
        <TicketForm
          schema={schema}
          save={{mode: 'explicit', submit}}
          extra={() =>
            createPortal(
              <form onSubmit={onLink}>
                <button type="submit">Apply link</button>
              </form>,
              document.body,
            )
          }
        />,
      )
      await user.type(screen.getByLabelText('Title'), '!')
      await user.click(screen.getByRole('button', {name: 'Apply link'}))
      expect(onLink).toHaveBeenCalledTimes(1)
      await new Promise(resolve => setTimeout(resolve, 0))
      expect(submit).not.toHaveBeenCalled()
    })
  })

  describe('dependent fields', () => {
    it('clears a value that no longer holds and says why', async () => {
      const user = userEvent.setup()
      render(<TicketForm schema={schema} save={{mode: 'explicit', submit: () => undefined}} />)
      await user.selectOptions(screen.getByLabelText('Area'), 'hr')
      expect(screen.getByLabelText('List')).toHaveValue('')
      expect(screen.getByText('Cleared because Area changed')).toBeInTheDocument()
      await user.selectOptions(screen.getByLabelText('List'), 'payroll')
      expect(screen.queryByText('Cleared because Area changed')).not.toBeInTheDocument()
    })

    it('keeps a value that still holds', async () => {
      const user = userEvent.setup()
      render(<TicketForm schema={schema} record={{...ticket, area: null, list: null}} save={{mode: 'explicit', submit: () => undefined}} />)
      await user.selectOptions(screen.getByLabelText('Area'), 'it')
      await user.selectOptions(screen.getByLabelText('List'), 'printers')
      await user.selectOptions(screen.getByLabelText('Area'), 'it')
      expect(screen.getByLabelText('List')).toHaveValue('printers')
    })

    it('locks a field until the field it depends on holds a value', async () => {
      const user = userEvent.setup()
      render(<TicketForm schema={schema} record={{...ticket, area: null, list: null}} save={{mode: 'explicit', submit: () => undefined}} />)
      expect(screen.getByLabelText('List')).toBeDisabled()
      expect(screen.getByText('Choose Area first')).toBeInTheDocument()
      await user.selectOptions(screen.getByLabelText('Area'), 'it')
      expect(screen.getByLabelText('List')).toBeEnabled()
    })

    it('saves the cleared field after the field that cleared it, per field', async () => {
      const user = userEvent.setup()
      const saveField = vi.fn<(change: FieldChange<TicketValues>) => FormSaveResult>(() => ({ok: true}))
      render(<TicketForm schema={schema} save={{mode: 'field', saveField}} />)
      await user.selectOptions(screen.getByLabelText('Area'), 'hr')
      await user.tab()
      await waitFor(() => expect(saveField).toHaveBeenCalledTimes(2))
      expect(saveField.mock.calls.map(([change]) => [change.name, change.value])).toEqual([
        ['area', 'hr'],
        ['list', null],
      ])
    })
  })
})

describe('Form', () => {
  it('opens the tab that holds a field before the overview moves the focus there', async () => {
    const user = userEvent.setup()
    const sections: RecordSection[] = [
      {id: 'main', title: 'Main', fields: ['title']},
      {id: 'routing', title: 'Routing', fields: ['code', 'area', 'list']},
    ]
    const layout = recordSectionLayout(sections, 2)

    function TabbedForm() {
      const form = useRecordForm<Ticket, TicketValues>({
        fields,
        record: ticket,
        save: {mode: 'explicit', submit: () => ({ok: false, fieldErrors: {code: ['This code is taken']}})},
      })
      const [tab, setTab] = useState('main')
      const {registerReveal} = form
      useEffect(
        () =>
          registerReveal(name => {
            const section = sectionOfField(sections, name)
            const target = section === null ? null : tabOfSection(layout, section)
            if (target !== null) setTab(target)
          }),
        [registerReveal],
      )
      return (
        <Form form={form}>
          <FormErrorSummary />
          {tab === 'main' ? <TextInput name="title" label="Title" /> : <TextInput name="code" label="Code" />}
          <SaveBar />
        </Form>
      )
    }

    render(<TabbedForm />)
    await user.type(screen.getByLabelText('Title'), '!')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    await user.click(await screen.findByRole('button', {name: 'Code: This code is taken'}))
    await waitFor(() => expect(screen.getByLabelText('Code')).toHaveFocus())
  })

  it('lists the errors in the order the page shows the fields, not the order of the definitions', async () => {
    const user = userEvent.setup()
    function Reordered() {
      const form = useRecordForm<Ticket, TicketValues>({
        fields,
        record: ticket,
        save: {mode: 'explicit', submit: () => ({ok: false, fieldErrors: {title: ['Too short'], code: ['Taken']}})},
      })
      return (
        <Form form={form}>
          <FormErrorSummary />
          <TextInput name="code" label="Code" />
          <TextInput name="title" label="Title" />
          <SaveBar />
        </Form>
      )
    }
    render(<Reordered />)
    await user.type(screen.getByLabelText('Title'), '!')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    const summary = await screen.findByRole('alert')
    expect(within(summary).getAllByRole('button').map(button => button.textContent)).toEqual(['Code: Taken', 'Title: Too short'])
  })

  describe('focus after a save that failed', () => {
    function Reordered({save, schema}: {save: RecordSave<TicketValues, TicketValues>; schema?: StandardSchema<TicketValues, TicketValues>}) {
      const form = useRecordForm<Ticket, TicketValues>({fields, record: ticket, schema, save})
      return (
        <Form form={form}>
          <FormErrorSummary />
          <TextInput name="code" label="Code" />
          <TextInput name="title" label="Title" />
          <SaveBar />
        </Form>
      )
    }

    it('moves to the first field the server refused in the order the page shows them', async () => {
      const user = userEvent.setup()
      render(<Reordered save={{mode: 'explicit', submit: () => ({ok: false, fieldErrors: {title: ['Too short'], code: ['Taken']}})}} />)
      await user.type(screen.getByLabelText('Title'), '!')
      await user.click(screen.getByRole('button', {name: 'Save'}))
      await waitFor(() => expect(screen.getByLabelText('Code')).toHaveFocus())
    })

    it('moves to the first field the schema refused in the order the page shows them, also on Cmd+S', async () => {
      const user = userEvent.setup()
      const submit = vi.fn()
      render(<Reordered schema={schemas[0][1]} save={{mode: 'explicit', submit}} />)
      await user.clear(screen.getByLabelText('Title'))
      await user.clear(screen.getByLabelText('Code'))
      await user.type(screen.getByLabelText('Code'), 'abc')
      await user.click(screen.getByLabelText('Title'))
      await user.keyboard('{Meta>}s{/Meta}')
      await waitFor(() => expect(screen.getByLabelText('Code')).toHaveFocus())
      expect(submit).not.toHaveBeenCalled()
    })

    it('moves to the error overview when the server names no field', async () => {
      const user = userEvent.setup()
      render(<Reordered save={{mode: 'explicit', submit: () => ({ok: false, message: 'Changed by someone else'})}} />)
      await user.type(screen.getByLabelText('Title'), '!')
      await user.click(screen.getByRole('button', {name: 'Save'}))
      await waitFor(() => expect(screen.getByRole('alert')).toHaveFocus())
      expect(screen.getByRole('alert')).toHaveTextContent('Changed by someone else')
    })
  })

  it('places a field in a closed tab by tab, section and its place in the section', async () => {
    const user = userEvent.setup()
    const sections: RecordSection[] = [
      {id: 'routing', title: 'Routing', tab: 'Routing', fields: ['list', 'area']},
      {id: 'main', title: 'Main', tab: 'Main', fields: ['title']},
      {id: 'details', title: 'Details', tab: 'Routing', fields: ['code']},
    ]
    const layout = recordSectionLayout(sections, 2)
    function Tabbed() {
      const form = useRecordForm<Ticket, TicketValues>({
        fields,
        record: ticket,
        save: {mode: 'explicit', submit: () => ({ok: false, fieldErrors: {title: ['Too short'], code: ['Taken'], list: ['Closed list']}})},
      })
      useRecordFormSections(form, sections, layout)
      return (
        <Form form={form}>
          <FormErrorSummary />
          <TextInput name="title" label="Title" />
          <SaveBar />
        </Form>
      )
    }
    render(<Tabbed />)
    await user.type(screen.getByLabelText('Title'), '!')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    const summary = await screen.findByRole('alert')
    expect(within(summary).getAllByRole('button').map(button => button.textContent)).toEqual([
      'List: Closed list',
      'Code: Taken',
      'Title: Too short',
    ])
  })

  it('names a cell of child rows in the overview by row and column', async () => {
    const user = userEvent.setup()
    interface Position {
      description: string
      amount: number
    }
    const positionFields = defineFields<Position>([
      {id: 'description', label: 'Description', type: 'text', editable: true},
      {id: 'amount', label: 'Amount', type: 'number', editable: true},
    ])
    function Order() {
      const form = useRecordForm<Ticket, TicketValues & {positions: Position[]}>({
        fields,
        record: ticket,
        defaultValues: {...ticket, positions: [{description: 'Boxes', amount: 10}, {description: 'Chairs', amount: 20}]},
        save: {mode: 'explicit', submit: () => ({ok: false, fieldErrors: {'positions.1.amount': ['Too much']}})},
      })
      return (
        <Form form={form}>
          <FormErrorSummary />
          <TextInput name="title" label="Title" />
          <RecordRows<Position> name="positions" fields={positionFields} rowLabel={row => row.description} aria-label="Positions" />
          <SaveBar />
        </Form>
      )
    }
    render(<Order />)
    await user.type(screen.getByLabelText('Title'), '!')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    expect(await within(await screen.findByRole('alert')).findByRole('button', {name: 'Chairs · Amount: Too much'})).toBeInTheDocument()
  })

  it('stops moving the focus once a wrapper handed it on to its control', async () => {
    const user = userEvent.setup()
    function Wrapped() {
      const form = useRecordForm<Ticket, TicketValues>({
        fields,
        record: ticket,
        save: {mode: 'explicit', submit: () => ({ok: false, fieldErrors: {title: ['Too short']}})},
      })
      return (
        <Form form={form}>
          <FormErrorSummary />
          <FormField name="title" label="Title">
            {binding => (
              <div ref={binding.ref} tabIndex={-1} onFocus={event => event.currentTarget.querySelector('input')?.focus()}>
                <input aria-label="Title" value={String(binding.value)} onChange={event => binding.onChange(event.target.value)} />
              </div>
            )}
          </FormField>
          <input aria-label="Elsewhere" />
          <SaveBar />
        </Form>
      )
    }
    render(<Wrapped />)
    await user.type(screen.getByRole('textbox', {name: 'Title'}), '!')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    await user.click(await screen.findByRole('button', {name: 'Title: Too short'}))
    expect(screen.getByRole('textbox', {name: 'Title'})).toHaveFocus()
    screen.getByLabelText('Elsewhere').focus()
    await new Promise(resolve => setTimeout(resolve, 120))
    expect(screen.getByLabelText('Elsewhere')).toHaveFocus()
  })

  it('asks before a link leaves unsaved changes, and follows it once the user agrees', async () => {
    const user = userEvent.setup()
    const followed = vi.fn()
    render(
      <>
        <TicketForm save={{mode: 'explicit', submit: () => undefined}} />
        <a
          href="/tickets"
          onClick={event => {
            event.preventDefault()
            followed()
          }}
        >
          All tickets
        </a>
      </>,
    )
    await user.click(screen.getByRole('link', {name: 'All tickets'}))
    expect(followed).toHaveBeenCalledTimes(1)

    await user.type(screen.getByLabelText('Title'), '!')
    await user.click(screen.getByRole('link', {name: 'All tickets'}))
    const dialog = await screen.findByRole('alertdialog', {name: 'Discard unsaved changes?'})
    expect(followed).toHaveBeenCalledTimes(1)
    await user.click(within(dialog).getByRole('button', {name: 'Keep editing'}))
    expect(followed).toHaveBeenCalledTimes(1)
    expect(screen.getByLabelText('Title')).toHaveValue('Printer jams!')

    await user.click(screen.getByRole('link', {name: 'All tickets'}))
    await user.click(await screen.findByRole('button', {name: 'Discard and leave'}))
    await waitFor(() => expect(followed).toHaveBeenCalledTimes(2))
  })

  it('does not ask with the leave guard turned off', async () => {
    const user = userEvent.setup()
    function Unguarded() {
      const form = useRecordForm<Ticket, TicketValues>({fields, record: ticket, leaveGuard: false, save: {mode: 'explicit', submit: () => undefined}})
      return (
        <Form form={form}>
          <TextInput name="title" label="Title" />
        </Form>
      )
    }
    const followed = vi.fn()
    render(
      <>
        <Unguarded />
        <a
          href="/tickets"
          onClick={event => {
            event.preventDefault()
            followed()
          }}
        >
          All tickets
        </a>
      </>,
    )
    await user.type(screen.getByLabelText('Title'), '!')
    await user.click(screen.getByRole('link', {name: 'All tickets'}))
    expect(followed).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('names the leave question with its labels', async () => {
    const user = userEvent.setup()
    function Labelled() {
      const form = useRecordForm<Ticket, TicketValues>({fields, record: ticket, save: {mode: 'explicit', submit: () => undefined}})
      return (
        <Form form={form} labels={{leaveTitle: 'Leave the ticket?'}}>
          <TextInput name="title" label="Title" />
        </Form>
      )
    }
    render(
      <>
        <Labelled />
        <a href="/tickets" onClick={event => event.preventDefault()}>
          All tickets
        </a>
      </>,
    )
    await user.type(screen.getByLabelText('Title'), '!')
    await user.click(screen.getByRole('link', {name: 'All tickets'}))
    expect(await screen.findByRole('alertdialog', {name: 'Leave the ticket?'})).toBeInTheDocument()
  })

  it('shares its leave question for a close that is not a navigation, and only while it shows the form', async () => {
    const user = userEvent.setup()
    let shown: RecordForm<Ticket, TicketValues> | null = null
    function Shared({mounted}: {mounted: boolean}) {
      const form = useRecordForm<Ticket, TicketValues>({fields, record: ticket, save: {mode: 'explicit', submit: () => undefined}})
      useEffect(() => {
        shown = form
      })
      return mounted ? (
        <Form form={form}>
          <TextInput name="title" label="Title" />
        </Form>
      ) : null
    }
    const {rerender} = render(<Shared mounted />)
    const confirmLeave = () => recordFormShared(shown as RecordForm<Ticket, TicketValues>).confirmLeave
    await expect(confirmLeave()?.()).resolves.toBe(true)

    await user.type(screen.getByLabelText('Title'), '!')
    const answer = confirmLeave()?.()
    await user.click(await screen.findByRole('button', {name: 'Keep editing'}))
    await expect(answer).resolves.toBe(false)

    rerender(<Shared mounted={false} />)
    expect(confirmLeave()).toBeNull()
  })

  it('keeps the controlled use of FormField inside a form', () => {
    function Mixed() {
      const form = useRecordForm<Ticket, TicketValues>({fields, record: ticket, save: {mode: 'explicit', submit: () => undefined}})
      return (
        <Form form={form}>
          <FormField label="Note" error="Required">
            <input defaultValue="free" />
          </FormField>
        </Form>
      )
    }
    render(<Mixed />)
    expect(screen.getByLabelText('Note')).toHaveValue('free')
    expect(screen.getByText('Required')).toBeInTheDocument()
  })
})
