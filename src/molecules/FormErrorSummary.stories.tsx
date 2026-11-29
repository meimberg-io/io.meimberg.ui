import type {Meta, StoryObj} from '@storybook/react-vite'
import {useEffect} from 'react'
import {TextField} from '../atoms/TextField'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {FormErrorSummaryLabels} from '../lib/record-components'
import {Form} from '../organisms/Form'
import {FormErrorSummary} from './FormErrorSummary'
import {FormField} from './FormField'

const meta: Meta<typeof FormErrorSummary> = {
  title: '05 Molecules/FormErrorSummary',
  component: FormErrorSummary,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

interface Contact {
  name: string
  email: string
  phone: string
}

const fields = defineFields<Contact>([
  {id: 'name', label: 'Name', type: 'text', editable: true},
  {id: 'email', label: 'Email', type: 'text', editable: true},
  {id: 'phone', label: 'Phone', type: 'text', editable: true},
])

/** A form whose save the server refused, so the overview shows what it answered. */
function Refused({formMessage, fieldErrors, labels}: {formMessage?: string; fieldErrors: Record<string, string[]>; labels?: Partial<FormErrorSummaryLabels>}) {
  const form = useRecordForm<Contact, Contact>({
    fields,
    record: {name: 'Ada Lovelace', email: 'ada@example', phone: '+44 20'},
    save: {mode: 'explicit', submit: () => ({ok: false, message: formMessage, fieldErrors})},
  })
  const {submit} = form
  useEffect(() => {
    void submit()
  }, [submit])
  return (
    <div className="w-[520px]">
      <Form form={form} className="flex flex-col gap-4">
        <FormErrorSummary labels={labels} />
        {fields.map(field => (
          <FormField key={field.id} name={field.id} label={field.label}>
            {binding => (
              <TextField
                ref={binding.ref}
                value={String(binding.value)}
                onChange={event => binding.onChange(event.target.value)}
                aria-invalid={binding.invalid || undefined}
              />
            )}
          </FormField>
        ))}
      </Form>
    </div>
  )
}

export const FieldErrors: Story = {
  render: () => <Refused fieldErrors={{email: ['Enter a valid email address'], phone: ['Enter the full number']}} />,
}

export const WithFormMessage: Story = {
  render: () => (
    <Refused formMessage="The contact was changed by someone else. Reload it." fieldErrors={{email: ['Enter a valid email address']}} />
  ),
}

export const SingleError: Story = {
  render: () => <Refused fieldErrors={{email: ['Enter a valid email address']}} />,
}

export const CustomLabels: Story = {
  render: () => (
    <Refused labels={{title: '{count} problems to fix', titleOne: 'One problem to fix'}} fieldErrors={{name: ['Required'], email: ['Invalid']}} />
  ),
}
