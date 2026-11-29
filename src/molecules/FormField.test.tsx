import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {z} from 'zod'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import {Form} from '../organisms/Form'
import {FormField} from './FormField'
import {TextField} from '../atoms/TextField'
import {Input} from '../ui/input'
import {Textarea} from '../ui/textarea'

describe('FormField', () => {
  it('renders label and slot', () => {
    render(
      <FormField label="Name">
        <TextField defaultValue="hi" />
      </FormField>,
    )
    expect(screen.getByText('Name')).toBeInTheDocument()
    expect(screen.getByDisplayValue('hi')).toBeInTheDocument()
  })

  it('connects label and a DS control via context', () => {
    render(
      <FormField label="Title">
        <TextField defaultValue="x" />
      </FormField>,
    )
    expect(screen.getByLabelText('Title')).toHaveValue('x')
  })

  it('injects the field id into a raw <input> without id (cloneElement fallback)', () => {
    render(
      <FormField label="Raw input">
        <input defaultValue="raw" />
      </FormField>,
    )
    expect(screen.getByLabelText('Raw input')).toHaveValue('raw')
  })

  it('injects the field id into a raw <textarea> without id', () => {
    render(
      <FormField label="Body">
        <textarea defaultValue="prose" />
      </FormField>,
    )
    expect(screen.getByLabelText('Body')).toHaveValue('prose')
  })

  it('injects the field id into vendor ui/input and ui/textarea', () => {
    render(
      <>
        <FormField label="Vendor input">
          <Input defaultValue="a" />
        </FormField>
        <FormField label="Vendor textarea">
          <Textarea defaultValue="b" />
        </FormField>
      </>,
    )
    expect(screen.getByLabelText('Vendor input')).toHaveValue('a')
    expect(screen.getByLabelText('Vendor textarea')).toHaveValue('b')
  })

  it('focuses the control when the label is clicked', async () => {
    const user = userEvent.setup()
    render(
      <FormField label="Focus me">
        <input />
      </FormField>,
    )
    await user.click(screen.getByText('Focus me'))
    expect(screen.getByLabelText('Focus me')).toHaveFocus()
  })

  it('keeps an explicit child id and points the label at it', () => {
    render(
      <FormField label="Custom">
        <input id="my-input" />
      </FormField>,
    )
    expect(screen.getByLabelText('Custom')).toHaveAttribute('id', 'my-input')
  })

  it('uses htmlFor for nested controls', () => {
    render(
      <FormField label="Nested" htmlFor="nested-input">
        <div className="relative">
          <input id="nested-input" />
        </div>
      </FormField>,
    )
    expect(screen.getByLabelText('Nested')).toHaveAttribute('id', 'nested-input')
  })

  it('does not clone when there are several children', () => {
    render(
      <FormField label="Multi">
        <input />
        <span>suffix</span>
      </FormField>,
    )
    expect(screen.getByRole('textbox')).not.toHaveAttribute('id')
  })

  it('marks the label as required via .form-field-required without polluting the name', () => {
    const {container} = render(
      <FormField label="Title" required>
        <TextField />
      </FormField>,
    )
    expect(container.querySelector('label.form-field-required')).toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toBeInTheDocument()
  })

  it('renders hint, description and error', () => {
    render(
      <FormField label="X" hint="(optional)" description="Helps." error="Required">
        <TextField />
      </FormField>,
    )
    expect(screen.getByText('(optional)')).toBeInTheDocument()
    expect(screen.getByText('Helps.')).toBeInTheDocument()
    expect(screen.getByText('Required')).toBeInTheDocument()
  })

  it('supports decorated label content', () => {
    render(
      <FormField label={<>Title<span data-testid="req">*</span></>}>
        <input />
      </FormField>,
    )
    expect(screen.getByTestId('req')).toBeInTheDocument()
    expect(screen.getByLabelText(/Title/)).toBeInTheDocument()
  })
})

describe('FormField bound by name', () => {
  interface Person {
    name: string
  }
  const fields = defineFields<Person>([{id: 'name', label: 'Name', type: 'text', editable: true}])

  function PersonForm({mode, saveField = vi.fn()}: {mode: 'field' | 'explicit'; saveField?: () => void}) {
    const form = useRecordForm<Person, Person>({
      fields,
      record: {name: 'Ada'},
      schema: z.object({name: z.string().min(2, 'At least two letters')}),
      save: mode === 'field' ? {mode, saveField} : {mode, submit: () => undefined},
    })
    return (
      <Form form={form}>
        <FormField name="name" label="Name" hint="(required)">
          {binding => (
            <TextField
              ref={binding.ref}
              value={String(binding.value)}
              onChange={event => binding.onChange(event.target.value)}
              onBlur={binding.onBlur}
              aria-invalid={binding.invalid}
            />
          )}
        </FormField>
        <button type="submit">Submit</button>
      </Form>
    )
  }

  it('hands the binding to a library control and labels it', async () => {
    const user = userEvent.setup()
    render(<PersonForm mode="explicit" />)
    const input = screen.getByLabelText(/Name/)
    expect(input).toHaveValue('Ada')
    await user.type(input, 'x')
    expect(input).toHaveValue('Adax')
  })

  it('shows the error of the schema at the field', async () => {
    const user = userEvent.setup()
    render(<PersonForm mode="explicit" />)
    await user.clear(screen.getByLabelText(/Name/))
    await user.type(screen.getByLabelText(/Name/), 'A')
    await user.click(screen.getByRole('button', {name: 'Submit'}))
    expect(await screen.findByText('At least two letters')).toBeInTheDocument()
    expect(screen.getByLabelText(/Name/)).toHaveAttribute('aria-invalid', 'true')
  })

  it('saves per field when the input loses the focus', async () => {
    const user = userEvent.setup()
    const saveField = vi.fn()
    render(<PersonForm mode="field" saveField={saveField} />)
    await user.type(screen.getByLabelText(/Name/), 'x')
    await user.tab()
    await waitFor(() => expect(saveField).toHaveBeenCalledTimes(1))
  })

  it('wins with an error of its own over the error of the form', () => {
    function WithError() {
      const form = useRecordForm<Person, Person>({fields, record: {name: 'Ada'}, save: {mode: 'explicit', submit: () => undefined}})
      return (
        <Form form={form}>
          <FormField name="name" label="Name" error="Given by the page">
            <input />
          </FormField>
        </Form>
      )
    }
    render(<WithError />)
    expect(screen.getByText('Given by the page')).toBeInTheDocument()
  })

  it('needs a Form for a function as children', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<FormField label="Name">{() => <input />}</FormField>)).toThrow(
      'FormField with a function as children needs `name` inside a <Form>.',
    )
    vi.restoreAllMocks()
  })

  it('stays controlled with a name outside a Form', () => {
    render(
      <FormField name="name" label="Name" error="Required">
        <input defaultValue="Ada" />
      </FormField>,
    )
    expect(screen.getByLabelText('Name')).toHaveValue('Ada')
    expect(screen.getByText('Required')).toBeInTheDocument()
  })
})
