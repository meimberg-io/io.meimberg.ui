import {describe, expect, it} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields, type FieldReference} from '../lib/fields'
import type {FieldEntry} from '../lib/form'
import {Form} from '../organisms/Form'
import {RecordFields} from '../organisms/RecordFields'

// Gap 85: the rendering of a field at its place, so the definitions stay a data module the server imports.

type Ticket = FieldReference & {status: 'open' | 'done'}

const TICKETS: Ticket[] = [
  {id: 't-1', label: 'T-1 Printer', status: 'open'},
  {id: 't-2', label: 'T-2 Toner', status: 'done'},
]

interface Work {
  id: string
  followUp: FieldReference | null
  booked: number | null
}

type WorkValues = Omit<Work, 'id'>

/** Data only: no JSX at the definitions. */
const fields = defineFields<Work>([
  {id: 'followUp', label: 'Follow-up of', type: 'reference', options: TICKETS, editable: true},
  {id: 'booked', label: 'Booked', type: 'number', editable: true, suffix: () => 'definition'},
])

const statusOf = (reference: FieldReference) => (reference as Ticket).status

const ENTRIES: FieldEntry[] = [
  {
    field: 'followUp',
    renderOption: reference => <span data-testid={`option-${reference.id}`}>{statusOf(reference)} {reference.label}</span>,
    renderValue: reference => <span data-testid="chosen">{reference.label} · {statusOf(reference)}</span>,
  },
  {field: 'booked', suffix: (value, record) => `${String(value)} of 8 h, ${(record as Work | undefined)?.id ?? 'new'}`},
]

function Harness() {
  const form = useRecordForm<Work, WorkValues>({
    fields,
    record: {id: 'W-1', followUp: TICKETS[1]!, booked: 3},
    save: {mode: 'explicit', submit: () => ({ok: true})},
  })
  return (
    <Form form={form}>
      <RecordFields fields={ENTRIES} />
    </Form>
  )
}

describe('RecordField at a placement that renders', () => {
  it('renders the chosen record and the options with the renderers of the placement', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    expect(screen.getByTestId('chosen')).toHaveTextContent('T-2 Toner · done')
    await user.click(screen.getByRole('combobox', {name: 'Follow-up of'}))
    expect(await screen.findByTestId('option-t-1')).toHaveTextContent('open T-1 Printer')
  })

  it('shows the suffix of the placement in place of the definition’s', () => {
    render(<Harness />)
    const suffix = document.querySelector('[data-slot="field-suffix"]')
    expect(suffix).toHaveTextContent('3 of 8 h, W-1')
    expect(screen.queryByText('definition')).toBeNull()
  })
})
