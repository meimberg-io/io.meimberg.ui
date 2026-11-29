import type {Meta, StoryObj} from '@storybook/react-vite'
import {useWatch} from 'react-hook-form'
import {z} from 'zod'
import {Select} from '../atoms/Select'
import {TextField} from '../atoms/TextField'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields, type FieldOption} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import {Form} from './Form'
import {FormErrorSummary} from '../molecules/FormErrorSummary'
import {FormField} from '../molecules/FormField'
import {SaveBar} from '../molecules/SaveBar'

const meta: Meta<typeof Form> = {
  title: '06 Organisms/Form',
  component: Form,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

interface Ticket {
  id: string
  title: string
  code: string
  area: string | null
  list: string | null
}

type TicketValues = Omit<Ticket, 'id'>

const areas: FieldOption[] = [
  {value: 'it', label: 'IT'},
  {value: 'facilities', label: 'Facilities'},
]

const listsByArea: Record<string, FieldOption[]> = {
  it: [
    {value: 'printers', label: 'Printers'},
    {value: 'network', label: 'Network'},
  ],
  facilities: [
    {value: 'rooms', label: 'Meeting rooms'},
    {value: 'parking', label: 'Parking'},
  ],
}

const fields = defineFields<Ticket>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'code', label: 'Code', type: 'text', editable: true},
  {id: 'area', label: 'Area', type: 'select', editable: true, options: areas},
  {
    id: 'list',
    label: 'List',
    type: 'select',
    editable: true,
    dependsOn: 'area',
    options: Object.values(listsByArea).flat(),
    optionsFor: context => listsByArea[String(context.area)] ?? [],
  },
])

const schema = z.object({
  title: z.string().min(3, 'Enter at least three characters'),
  code: z.string().regex(/^[A-Z]{2,5}$/, 'Use two to five capitals'),
  area: z.string().nullable(),
  list: z.string().nullable(),
})

const ticket: Ticket = {id: 'T-1042', title: 'Printer on floor 3 jams', code: 'PRN', area: 'it', list: 'printers'}

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

/** A server that refuses the code `TAKEN` and the title `fail`. */
async function server(values: Partial<TicketValues>): Promise<FormSaveResult> {
  await wait(600)
  if (values.code === 'TAKEN') return {ok: false, fieldErrors: {code: ['This code is taken by T-0981']}}
  if (values.title === 'fail') return {ok: false, message: 'The ticket was changed by someone else. Reload it.'}
  return {ok: true}
}

function TextInput({name, label}: {name: string; label: string}) {
  return (
    <FormField name={name} label={label}>
      {binding => (
        <TextField
          ref={binding.ref}
          value={String(binding.value ?? '')}
          onChange={event => binding.onChange(event.target.value)}
          onBlur={binding.onBlur}
          aria-invalid={binding.invalid || undefined}
          disabled={binding.disabled}
        />
      )}
    </FormField>
  )
}

function SelectInput({name, label, options}: {name: string; label: string; options: FieldOption[]}) {
  return (
    <FormField name={name} label={label}>
      {binding => (
        <Select
          value={(binding.value as string | null) ?? null}
          options={options}
          clearLabel="None"
          placeholder="Choose…"
          onChange={value => binding.onChange(value)}
          disabled={binding.disabled}
        />
      )}
    </FormField>
  )
}

function TicketFields({area}: {area: string | null}) {
  return (
    <div className="grid gap-4">
      <TextInput name="title" label="Title" />
      <TextInput name="code" label="Code" />
      <SelectInput name="area" label="Area" options={areas} />
      <SelectInput name="list" label="List" options={listsByArea[String(area)] ?? []} />
    </div>
  )
}

function ExplicitTicket() {
  const form = useRecordForm<Ticket, TicketValues>({
    fields,
    record: ticket,
    schema,
    save: {mode: 'explicit', submit: values => server(values)},
  })
  const area = useWatch({control: form.methods.control, name: 'area'})
  return (
    <div className="w-[560px] rounded-lg border border-border bg-card">
      <Form form={form} className="flex flex-col gap-4 p-6">
        <p className="body-sm text-muted-foreground">
          Saves with the bar or Cmd+S. The code <code>TAKEN</code> fails on the server, the title <code>fail</code> fails for the
          whole form.
        </p>
        <FormErrorSummary />
        <TicketFields area={area} />
      </Form>
      <SaveBar form={form} position="static" className="rounded-b-lg" />
    </div>
  )
}

function FieldWiseTicket() {
  const form = useRecordForm<Ticket, TicketValues>({
    fields,
    record: ticket,
    schema,
    save: {mode: 'field', saveField: change => server({[change.name]: change.value})},
  })
  const area = useWatch({control: form.methods.control, name: 'area'})
  return (
    <div className="w-[560px] rounded-lg border border-border bg-card p-6">
      <Form form={form} className="flex flex-col gap-4">
        <p className="body-sm text-muted-foreground">
          Each field saves when it loses the focus. The code <code>TAKEN</code> fails and stays in the field.
        </p>
        <TicketFields area={area} />
        <p className="caption text-muted-foreground" aria-live="polite">
          {fields.map(field => `${field.label}: ${form.fieldStatus(field.id)}`).join(' · ')}
        </p>
      </Form>
    </div>
  )
}

export const Explicit: Story = {
  render: () => <ExplicitTicket />,
}

export const PerField: Story = {
  render: () => <FieldWiseTicket />,
}

function DependentTicket() {
  const form = useRecordForm<Ticket, TicketValues>({
    fields,
    record: {...ticket, area: null, list: null},
    schema,
    save: {mode: 'explicit', submit: () => undefined},
  })
  const area = useWatch({control: form.methods.control, name: 'area'})
  return (
    <div className="w-[560px] rounded-lg border border-border bg-card p-6">
      <Form form={form} className="flex flex-col gap-4">
        <p className="body-sm text-muted-foreground">
          The list waits for an area. Choosing another area clears a list that does not belong to it.
        </p>
        <TicketFields area={area} />
      </Form>
    </div>
  )
}

export const DependentFields: Story = {
  render: () => <DependentTicket />,
}
