// The reason of a locked chip: a tooltip at the chip, and in a row of chips each reason once under the row.

import {describe, expect, it} from 'vitest'
import {screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {renderWithUi} from '../testing'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields, type FieldOption} from '../lib/fields'
import type {FieldEntry} from '../lib/form'
import {Form} from './Form'
import {RecordField, RecordFieldScope} from '../molecules/RecordField'
import {RecordFields} from './RecordFields'

type Values = Record<string, unknown>

const STATES: FieldOption[] = [
  {value: 'open', label: 'Open'},
  {value: 'done', label: 'Done'},
]

const fields = defineFields<Values>([
  {id: 'status', label: 'Status', type: 'select', options: STATES},
  {id: 'priority', label: 'Priority', type: 'select', options: STATES},
  {id: 'due', label: 'Due', type: 'date'},
  {id: 'owner', label: 'Owner', type: 'select', options: STATES},
])

const NOT_HERE = 'Cannot be changed at the source'

function Row({entries, single = false}: {entries: FieldEntry[]; single?: boolean}) {
  const form = useRecordForm<Values, Values>({fields, record: {status: 'open', priority: null, due: null, owner: null}, save: {mode: 'field', saveField: () => ({ok: true})}})
  return (
    <Form form={form}>
      <RecordFieldScope edits="placed">
        {single ? <RecordField name="status" appearance="chip" disabled={NOT_HERE} /> : <RecordFields layout="chips" fields={entries} />}
      </RecordFieldScope>
    </Form>
  )
}

describe('reasons of locked chips', () => {
  it('stand once under a row, however many chips they lock, and describe each of those chips', () => {
    renderWithUi(
      <Row
        entries={[
          {field: 'status', disabled: NOT_HERE},
          {field: 'priority', disabled: NOT_HERE},
          {field: 'due', disabled: 'Set by the plan'},
          'owner',
        ]}
      />,
    )
    expect(screen.getAllByText(NOT_HERE)).toHaveLength(1)
    expect(screen.getAllByText('Set by the plan')).toHaveLength(1)
    const reason = screen.getByText(NOT_HERE)
    expect(reason.closest('[data-slot="chip-reasons"]')).not.toBeNull()
    const status = screen.getByRole('button', {name: 'Status: Open'})
    expect(status).toBeDisabled()
    expect(status.getAttribute('aria-describedby')?.split(' ')).toContain(reason.id)
    expect(screen.getByRole('button', {name: 'Priority'}).getAttribute('aria-describedby')?.split(' ')).toContain(reason.id)
    expect(screen.getByRole('button', {name: 'Owner'})).not.toHaveAttribute('aria-describedby')
  })

  it('show at the chip as a tooltip, also from the keyboard', async () => {
    const user = userEvent.setup()
    renderWithUi(<Row entries={[{field: 'status', disabled: NOT_HERE}, 'owner']} />)
    await user.tab()
    expect(document.activeElement).toHaveAttribute('data-slot', 'locked-chip')
    expect(await screen.findByRole('tooltip')).toHaveTextContent(NOT_HERE)
  })

  it('stands under a chip of its own, once', async () => {
    const user = userEvent.setup()
    renderWithUi(<Row entries={[]} single />)
    const note = screen.getByText(NOT_HERE)
    expect(note).toHaveAttribute('data-slot', 'form-field-note')
    expect(screen.getByRole('button', {name: 'Status: Open'})).toHaveAttribute('aria-describedby', note.id)
    await user.hover(screen.getByRole('button', {name: 'Status: Open'}).closest('[data-slot="locked-chip"]')!)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(NOT_HERE)
  })

  it('go when the chips are no longer locked', () => {
    const {rerender} = renderWithUi(<Row entries={[{field: 'status', disabled: NOT_HERE}]} />)
    expect(screen.getByText(NOT_HERE)).toBeInTheDocument()
    rerender(<Row entries={['status']} />)
    expect(screen.queryByText(NOT_HERE)).toBeNull()
  })
})
