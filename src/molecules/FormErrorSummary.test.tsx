import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {z} from 'zod'
import {useRecordForm} from '../hooks/use-record-form'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {defineFields} from '../lib/fields'
import type {FormErrorSummaryLabels} from '../lib/record-components'
import {Form} from '../organisms/Form'
import {FormErrorSummary} from './FormErrorSummary'
import {FormField} from './FormField'

interface Contact {
  name: string
  email: string
}

const fields = defineFields<Contact>([
  {id: 'name', label: 'Name', type: 'text', editable: true},
  {id: 'email', label: 'Email', type: 'text', editable: true},
])

const schema = z.object({name: z.string().min(1, 'Enter a name'), email: z.string().email('Enter a valid email')})

function ContactForm({record, labels, outside = false}: {record: Contact; labels?: Partial<FormErrorSummaryLabels>; outside?: boolean}) {
  const form = useRecordForm<Contact, Contact>({fields, record, schema, save: {mode: 'explicit', submit: vi.fn()}})
  return (
    <>
      {outside && <FormErrorSummary form={form} labels={labels} />}
      <Form form={form}>
        {!outside && <FormErrorSummary labels={labels} />}
        {fields.map(field => (
          <FormField key={field.id} name={field.id} label={field.label}>
            {binding => (
              <input
                ref={binding.ref}
                value={String(binding.value)}
                onChange={event => binding.onChange(event.target.value)}
                onBlur={binding.onBlur}
              />
            )}
          </FormField>
        ))}
        <button type="submit">Submit</button>
      </Form>
    </>
  )
}

describe('FormErrorSummary', () => {
  it('renders nothing while the form holds no errors', () => {
    render(<ContactForm record={{name: 'Ada', email: 'ada@example.org'}} />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('lists every error in the order of the fields and jumps to a field', async () => {
    const user = userEvent.setup()
    render(<ContactForm record={{name: '', email: 'nope'}} />)
    await user.click(screen.getByRole('button', {name: 'Submit'}))
    const summary = await screen.findByRole('alert', {name: 'Check 2 entries'})
    const entries = within(summary).getAllByRole('button')
    expect(entries.map(entry => entry.textContent)).toEqual(['Name: Enter a name', 'Email: Enter a valid email'])
    await user.click(entries[1])
    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveFocus())
  })

  it('names a single error with its own label', async () => {
    const user = userEvent.setup()
    render(<ContactForm record={{name: '', email: 'ada@example.org'}} />)
    await user.click(screen.getByRole('button', {name: 'Submit'}))
    expect(await screen.findByRole('alert', {name: 'Check 1 entry'})).toBeInTheDocument()
  })

  it('takes labels per instance and from the app', async () => {
    const user = userEvent.setup()
    const {unmount} = render(<ContactForm record={{name: '', email: 'nope'}} labels={{title: '{count} problems'}} />)
    await user.click(screen.getByRole('button', {name: 'Submit'}))
    expect(await screen.findByRole('alert', {name: '2 problems'})).toBeInTheDocument()
    unmount()

    render(
      <UiI18nProvider messages={de.messages}>
        <ContactForm record={{name: '', email: 'nope'}} />
      </UiI18nProvider>,
    )
    await user.click(screen.getByRole('button', {name: 'Submit'}))
    expect(await screen.findByRole('alert', {name: '2 Angaben prüfen'})).toBeInTheDocument()
  })

  it('reads a form passed as a prop outside the Form', async () => {
    const user = userEvent.setup()
    render(<ContactForm outside record={{name: '', email: 'ada@example.org'}} />)
    await user.click(screen.getByRole('button', {name: 'Submit'}))
    expect(await screen.findByRole('alert', {name: 'Check 1 entry'})).toBeInTheDocument()
  })

  it('needs a form', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<FormErrorSummary />)).toThrow('FormErrorSummary needs a `form` prop or a surrounding <Form>.')
    vi.restoreAllMocks()
  })
})
