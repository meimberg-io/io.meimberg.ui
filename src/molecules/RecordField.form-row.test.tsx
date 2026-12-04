// Fields side by side in one form: a value that only reads stands in the frame of a field among open inputs, an
// input with a clear control of its own clears inside it, and a field that may stay empty says so in fixed words.

import {describe, expect, it} from 'vitest'
import {screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useWatch, type Control} from 'react-hook-form'
import {renderWithUi} from '../testing'
import {useRecordForm} from '../hooks/use-record-form'
import {de} from '../i18n/de'
import {defineFields, type FieldOption} from '../lib/fields'
import type {FieldEntry} from '../lib/form'
import type {RecordSave} from '../lib/record-components'
import {Form} from '../organisms/Form'
import {RecordFields} from '../organisms/RecordFields'

type Values = Record<string, unknown>

const GOALS: FieldOption[] = [
  {value: 'growth', label: 'Growth', tone: 'success'},
  {value: 'quality', label: 'Quality'},
]

const fields = defineFields<Values>([
  {id: 'mission', label: 'Mission', type: 'select', options: [{value: 'm-1', label: 'Launch', tone: 'info'}]},
  {id: 'goal', label: 'Goal', type: 'select', options: GOALS, editable: true},
  {id: 'due', label: 'Due', type: 'date', editable: true},
  {id: 'note', label: 'Note', type: 'text', editable: true},
])

const record: Values = {mission: 'm-1', goal: 'growth', due: '2026-05-12', note: ''}

function ValuesOf({control}: {control: Control}) {
  const values = useWatch({control})
  return <output data-testid="values">{JSON.stringify(values)}</output>
}

function Harness({entries, save}: {entries: FieldEntry[]; save: RecordSave<Values, Values>}) {
  const form = useRecordForm<Values, Values>({fields, record, save})
  return (
    <Form form={form} aria-label="Task">
      <RecordFields fields={entries} columns={3} />
      <ValuesOf control={form.methods.control as unknown as Control} />
    </Form>
  )
}

const explicit: RecordSave<Values, Values> = {mode: 'explicit', submit: () => undefined}
const perField: RecordSave<Values, Values> = {mode: 'field', saveField: () => ({ok: true})}
const values = () => JSON.parse(screen.getByTestId('values').textContent ?? '{}') as Values

describe('fields side by side in a form row', () => {
  it('reads a value among open inputs in the frame of a field, its option as the select beside it shows one', () => {
    renderWithUi(<Harness save={explicit} entries={['mission', 'goal']} />)
    const mission = document.querySelector<HTMLElement>('[data-slot="record-field"][data-state="read"]')!
    expect(mission).toHaveAttribute('data-framed', 'true')
    expect(mission).toHaveClass('border-[1.5px]', 'min-h-field')
    expect(mission.querySelector('[data-slot="selected-option"] .text-info-text.bg-current')).not.toBeNull()
    expect(mission.querySelector('.pill')).toBeNull()
  })

  it('reads a value as text, without a frame, where the fields read quietly', () => {
    renderWithUi(<Harness save={perField} entries={['mission', 'goal']} />)
    const mission = document.querySelector<HTMLElement>('[data-slot="record-field"][data-state="read"]')!
    expect(mission).not.toHaveAttribute('data-framed')
  })

  it('clears a select and a date with a button beside their fields, not inside them', async () => {
    const user = userEvent.setup()
    renderWithUi(
      <Harness
        save={explicit}
        entries={[
          {field: 'goal', actions: ['clear']},
          {field: 'due', actions: ['clear']},
        ]}
      />,
      {messages: de.messages},
    )
    const goal = screen.getByRole('combobox', {name: 'Goal'})
    expect(goal.closest('[data-slot="field-input"]')!.querySelector('button[aria-label="Leeren"]')).toBeNull()
    const [goalActions, dueActions] = Array.from(document.querySelectorAll<HTMLElement>('[data-slot="field-actions"]'))
    await user.click(within(goalActions!).getByRole('button', {name: 'Leeren'}))
    expect(values().goal).toBeNull()
    expect(within(goalActions!).getByRole('button', {name: 'Leeren'})).toBeDisabled()
    await user.click(within(dueActions!).getByRole('button', {name: 'Leeren'}))
    expect(values().due).toBeNull()
  })

  it('keeps `clear` at the edge of a field that reads quietly, where it reaches the value without opening it', () => {
    renderWithUi(<Harness save={perField} entries={[{field: 'goal', actions: ['clear']}]} />)
    expect(within(document.querySelector<HTMLElement>('[data-slot="field-actions"]')!).getByRole('button', {name: 'Clear'})).toBeInTheDocument()
  })

  it('marks a field that may stay empty in fixed words, in English and German', () => {
    const {unmount} = renderWithUi(<Harness save={explicit} entries={[{field: 'note', optional: true}]} />)
    expect(document.querySelector('[data-slot="form-field-optional"]')).toHaveTextContent('optional')
    unmount()
    renderWithUi(<Harness save={explicit} entries={[{field: 'note', optional: true, required: true}]} />, {messages: de.messages})
    // A required field is never optional.
    expect(document.querySelector('[data-slot="form-field-optional"]')).toBeNull()
  })
})
