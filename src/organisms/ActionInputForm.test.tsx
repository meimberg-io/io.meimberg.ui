import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {z} from 'zod'
import {useRecordForm} from '../hooks/use-record-form'
import type {Action} from '../lib/actions'
import {defineFields} from '../lib/fields'
import {actionInput, type FormSaveResult} from '../lib/form'
import type {RecordSave} from '../lib/record-components'
import {Form} from '../molecules/Form'
import {RecordField} from '../molecules/RecordField'
import {ActionInputForm} from './ActionInputForm'

interface Booking {
  hours: number | null
  note: string
}

const bookingFields = defineFields<Booking>([
  {id: 'hours', label: 'Hours', type: 'number'},
  {id: 'note', label: 'Note', type: 'text'},
])

const bookingSchema = z.object({
  hours: z.number({message: 'Enter the hours'}).positive('Enter the hours'),
  note: z.string(),
})

function book(submit: (values: Booking) => FormSaveResult | Promise<FormSaveResult>, extra: Partial<Action> = {}): Action {
  return {
    id: 'book',
    label: 'Book time',
    input: actionInput<Booking>({
      description: 'Hours go to the current month.',
      submitLabel: 'Book',
      fields: bookingFields,
      schema: bookingSchema,
      defaultValues: () => ({note: 'Support'}),
      submit,
    }),
    ...extra,
  }
}

const group = () => screen.getByRole('group', {name: 'Book time'})

interface Ticket {
  id: string
  title: string
}

const ticketFields = defineFields<Ticket>([{id: 'title', label: 'Title', type: 'text', editable: true}])

function RecordWithPinnedAction({save, action, onDone}: {save: RecordSave<{title: string}, {title: string}>; action: Action; onDone?: () => void}) {
  const form = useRecordForm<Ticket, {title: string}>({fields: ticketFields, record: {id: 'T-1', title: 'Printer jams'}, save})
  return (
    <Form form={form} aria-label="Ticket">
      <RecordField name="title" />
      <ActionInputForm action={action} onDone={onDone} />
    </Form>
  )
}

const recordSaves: [string, () => RecordSave<{title: string}, {title: string}>][] = [
  ['per field', () => ({mode: 'field', saveField: vi.fn(() => ({ok: true as const}))})],
  ['explicitly', () => ({mode: 'explicit', submit: vi.fn(() => ({ok: true as const}))})],
]

describe.each(recordSaves)('ActionInputForm pinned on a record that saves %s', (_mode, makeSave) => {
  it('runs with its values on its own, starts over and calls onDone', async () => {
    const user = userEvent.setup()
    const save = makeSave()
    const submit = vi.fn<(values: Booking) => FormSaveResult>(() => ({ok: true as const}))
    const onDone = vi.fn()
    render(<RecordWithPinnedAction save={save} action={book(submit)} onDone={onDone} />)
    expect(within(group()).getByText('Hours go to the current month.')).toBeInTheDocument()
    expect(within(group()).getByRole('textbox', {name: 'Note'})).toHaveValue('Support')
    await user.type(within(group()).getByRole('textbox', {name: 'Hours'}), '2')
    await user.click(within(group()).getByRole('button', {name: 'Book'}))
    await waitFor(() => expect(submit).toHaveBeenCalledWith({hours: 2, note: 'Support'}))
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1))
    expect(within(group()).getByRole('textbox', {name: 'Hours'})).toHaveValue('')
    if (save.mode === 'field') expect(save.saveField).not.toHaveBeenCalled()
    else expect(save.submit).not.toHaveBeenCalled()
  })

  it('submits on Enter in a single-line input without submitting the record', async () => {
    const user = userEvent.setup()
    const save = makeSave()
    const submit = vi.fn<(values: Booking) => FormSaveResult>(() => ({ok: true as const}))
    render(<RecordWithPinnedAction save={save} action={book(submit)} />)
    await user.type(within(group()).getByRole('textbox', {name: 'Hours'}), '1.5{Enter}')
    await waitFor(() => expect(submit).toHaveBeenCalledWith({hours: 1.5, note: 'Support'}))
    if (save.mode === 'explicit') expect(save.submit).not.toHaveBeenCalled()
  })
})

describe('ActionInputForm', () => {
  it('validates before it runs and shows the errors of the run', async () => {
    const user = userEvent.setup()
    const submit = vi.fn<(values: Booking) => FormSaveResult>(() => ({ok: false as const, fieldErrors: {hours: ['The month is closed']}}))
    render(<ActionInputForm action={book(submit)} />)
    await user.click(within(group()).getByRole('button', {name: 'Book'}))
    expect((await within(group()).findAllByText('Enter the hours')).length).toBeGreaterThan(0)
    expect(submit).not.toHaveBeenCalled()
    await user.type(within(group()).getByRole('textbox', {name: 'Hours'}), '3')
    await user.click(within(group()).getByRole('button', {name: 'Book'}))
    expect((await within(group()).findAllByText('The month is closed')).length).toBeGreaterThan(0)
    expect(within(group()).getByRole('textbox', {name: 'Hours'})).toHaveValue('3')
  })

  it('cannot run while the action is disabled', () => {
    render(<ActionInputForm action={book(() => ({ok: true}), {disabled: 'Closed tickets take no time'})} />)
    expect(within(group()).getByRole('button', {name: 'Book'})).toBeDisabled()
  })

  it('renders no form element, so it may stand inside the record form', () => {
    render(<RecordWithPinnedAction save={{mode: 'explicit', submit: () => ({ok: true})}} action={book(() => ({ok: true}))} />)
    expect(document.querySelectorAll('form')).toHaveLength(1)
  })

  it('renders nothing for an action without input', () => {
    const {container} = render(<ActionInputForm action={{id: 'plain', label: 'Plain', run: () => {}}} />)
    expect(container).toBeEmptyDOMElement()
  })
})
