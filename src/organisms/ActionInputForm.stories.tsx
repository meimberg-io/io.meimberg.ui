import type {Meta, StoryObj} from '@storybook/react-vite'
import {z} from 'zod'
import type {Action} from '../lib/actions'
import {defineFields} from '../lib/fields'
import {actionInput, type FormSaveResult} from '../lib/form'
import {Heading} from '../particles/Heading'
import {ActionInputForm} from './ActionInputForm'

const meta: Meta<typeof ActionInputForm> = {
  title: '06 Organisms/ActionInputForm',
  component: ActionInputForm,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

interface Booking {
  day: string | null
  hours: number | null
  note: string
}

const fields = defineFields<Booking>([
  {id: 'day', label: 'Day', type: 'date'},
  {id: 'hours', label: 'Hours', type: 'number', decimals: 1, unit: 'h'},
  {id: 'note', label: 'Note', type: 'text'},
])

const schema = z.object({
  day: z.string({message: 'Choose a day'}),
  hours: z.number({message: 'Enter the hours'}).positive('Enter the hours').max(12, 'At most twelve hours a day'),
  note: z.string(),
})

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

/** A server that refuses bookings on a closed month. */
async function bookTime(values: Booking): Promise<FormSaveResult> {
  await wait(700)
  if (values.day !== null && values.day < '2026-11-01') return {ok: false, fieldErrors: {day: ['October is closed for bookings']}}
  return {ok: true}
}

const today = () => new Date().toISOString().slice(0, 10)

const book: Action = {
  id: 'book',
  label: 'Book time',
  input: actionInput<Booking>({
    submitLabel: 'Book',
    fields,
    entries: [{field: 'day', actions: ['now']}, 'hours', {field: 'note', placeholder: 'What was done'}],
    schema,
    defaultValues: () => ({day: today()}),
    submit: bookTime,
  }),
}

/** Pinned as a section of a record page: the small form stands open and starts over after each booking. */
export const Pinned: Story = {
  render: () => (
    <section className="flex w-[560px] flex-col gap-4 rounded-lg border border-border bg-card p-6">
      <Heading level={2}>Book time</Heading>
      <ActionInputForm action={book} />
    </section>
  ),
}

/** A disabled action cannot be submitted. */
export const Disabled: Story = {
  render: () => (
    <section className="flex w-[560px] flex-col gap-4 rounded-lg border border-border bg-card p-6">
      <Heading level={2}>Book time</Heading>
      <ActionInputForm action={{...book, disabled: 'Closed tickets take no more time'}} />
    </section>
  ),
}
