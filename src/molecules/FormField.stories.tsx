import type {Meta, StoryObj} from '@storybook/react-vite'
import {z} from 'zod'
import {FormField} from './FormField'
import {Form} from '../organisms/Form'
import {TextField} from '../atoms/TextField'
import {Button} from '../atoms/Button'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'

const meta: Meta<typeof FormField> = {
  title: '05 Molecules/FormField',
  component: FormField,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof FormField>

export const Default: Story = {
  args: {
    label: 'Name',
    children: <TextField placeholder="Jane Doe" />,
  },
}

export const Required: Story = {
  args: {
    label: 'Title',
    required: true,
    children: <TextField placeholder="Required" />,
  },
}

export const WithHint: Story = {
  args: {
    label: 'Short label',
    hint: '(optional)',
    children: <TextField placeholder="ABC" />,
  },
}

export const WithDescription: Story = {
  args: {
    label: 'API token',
    description: 'Stored encrypted; cannot be read again after saving.',
    children: <TextField type="password" />,
  },
}

export const WithError: Story = {
  args: {
    label: 'Email',
    error: 'Please enter a valid email address.',
    children: <TextField defaultValue="not-valid" />,
  },
}

export const Combined: Story = {
  args: {
    label: 'List name',
    required: true,
    hint: 'max. 40 characters',
    description: 'Shown as the list title.',
    error: 'A list with this name already exists.',
    children: <TextField defaultValue="Backlog" />,
  },
}

/** A single raw element without `id` receives the field id via `cloneElement`. */
export const RawTextarea: Story = {
  args: {
    label: 'Notes',
    children: <textarea className="field-shell focus-ring h-24 py-2" placeholder="Plain <textarea>" />,
  },
}

interface Profile {
  name: string
  email: string
}

const profileFields = defineFields<Profile>([
  {id: 'name', label: 'Name', type: 'text', editable: true},
  {id: 'email', label: 'Email', type: 'text', editable: true},
])

const profileSchema = z.object({
  name: z.string().min(2, 'Enter at least two characters'),
  email: z.string().email('Enter a valid email address'),
})

function BoundProfile() {
  const form = useRecordForm<Profile, Profile>({
    fields: profileFields,
    record: {name: 'Ada', email: 'ada@example'},
    schema: profileSchema,
    save: {mode: 'explicit', submit: () => undefined},
  })
  return (
    <Form form={form} className="flex w-[420px] flex-col gap-4">
      {profileFields.map(field => (
        <FormField key={field.id} name={field.id} label={field.label} required>
          {binding => (
            <TextField
              ref={binding.ref}
              value={String(binding.value)}
              onChange={event => binding.onChange(event.target.value)}
              onBlur={binding.onBlur}
              aria-invalid={binding.invalid || undefined}
            />
          )}
        </FormField>
      ))}
      <Button type="submit" className="self-start">
        Check
      </Button>
    </Form>
  )
}

/** Bound by `name` inside a `Form`: the function child receives the binding, the error comes from the schema. */
export const BoundByName: Story = {
  render: () => <BoundProfile />,
}

