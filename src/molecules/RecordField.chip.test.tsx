// A field's input inside a form: the day the form counts as today, the placeholder and tones of a select, the
// actions of the chip form and the options a field created.

import {useState, type ReactNode} from 'react'
import {describe, expect, it} from 'vitest'
import {screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useWatch, type Control} from 'react-hook-form'
import {renderWithUi} from '../testing'
import {useRecordForm} from '../hooks/use-record-form'
import {de} from '../i18n/de'
import {defineFields, type FieldOption} from '../lib/fields'
import type {FieldEntry} from '../lib/form'
import {Form} from '../organisms/Form'
import {RecordField} from './RecordField'
import {RecordFields} from '../organisms/RecordFields'

interface Task {
  id: string
  status: string | null
  due: string | null
  month: string | null
  owner: {id: string; label: string} | null
  hours: number | null
  tags: string[]
}

const STATUS: FieldOption[] = [
  {value: 'open', label: 'Open', tone: 'info'},
  {value: 'done', label: 'Done', tone: 'success'},
  {value: 'later', label: 'Later'},
]

let nextTag = 0
const fields = defineFields<Task>([
  {id: 'status', label: 'Status', type: 'select', editable: true, options: STATUS},
  {id: 'due', label: 'Due', type: 'date', editable: true},
  {id: 'month', label: 'Month', type: 'month', editable: true},
  {
    id: 'owner',
    label: 'Owner',
    type: 'person',
    editable: true,
    options: [
      {id: 'u-1', label: 'Ana Lima'},
      {id: 'u-2', label: 'Ben Okafor'},
    ],
  },
  {id: 'hours', label: 'Hours', type: 'number', editable: true},
  {id: 'tags', label: 'Tags', type: 'multiSelect', editable: true, options: [], create: label => ({value: `t-${++nextTag}`, label})},
])

const task: Task = {id: 'T-1', status: 'open', due: '2026-05-12', month: null, owner: {id: 'u-1', label: 'Ana Lima'}, hours: 2, tags: []}

/** 20 May 2026, the day the form counts as today. */
const TODAY = new Date(2026, 4, 20)

function Values({control}: {control: Control}) {
  const values = useWatch({control})
  return <output data-testid="values">{JSON.stringify(values)}</output>
}

function Harness({children, record = task, today}: {children: ReactNode; record?: Task; today?: Date}) {
  const form = useRecordForm({fields, record, today, save: {mode: 'explicit', submit: () => undefined}})
  return (
    <Form form={form} aria-label="Task">
      {children}
      <Values control={form.methods.control as unknown as Control} />
    </Form>
  )
}

const values = () => JSON.parse(screen.getByTestId('values').textContent ?? '{}') as Record<string, unknown>

describe('RecordField with the form’s today', () => {
  it('sets the form’s today with `now` and in the date picker', async () => {
    const user = userEvent.setup()
    renderWithUi(
      <Harness today={TODAY}>
        <RecordField name="due" actions={['now']} />
      </Harness>,
    )
    await user.click(screen.getAllByRole('button', {name: 'Today'})[0]!)
    expect(values().due).toBe('2026-05-20')
    const trigger = screen.getByRole('button', {name: 'Due'})
    expect(trigger).toHaveTextContent('May 20, 2026')
    await user.click(trigger)
    const picker = await screen.findByRole('dialog', {name: 'Date'})
    expect(within(picker).getByRole('button', {name: /Tomorrow/})).toHaveTextContent('Thu')
  })
})

describe('RecordField with a select', () => {
  it('shows a placeholder without a value, in English and German', () => {
    const empty = {...task, status: null}
    const {unmount} = renderWithUi(
      <Harness record={empty}>
        <RecordField name="status" />
      </Harness>,
    )
    expect(screen.getByRole('combobox', {name: 'Status'})).toHaveTextContent('Choose…')
    unmount()
    renderWithUi(
      <Harness record={empty}>
        <RecordField name="status" />
      </Harness>,
      {messages: de.messages},
    )
    expect(screen.getByRole('combobox', {name: 'Status'})).toHaveTextContent('Wählen…')
  })

  it('leads an option with a tone with a dot in that tone, in the field and in the chip', async () => {
    const user = userEvent.setup()
    renderWithUi(
      <Harness>
        <RecordField name="status" />
        <RecordFields fields={['status']} layout="chips" />
      </Harness>,
    )
    const field = screen.getByRole('combobox', {name: /Status/})
    const chip = screen.getByRole('button', {name: 'Status: Open'})
    expect(field.querySelector('.text-info-text.bg-current')).not.toBeNull()
    expect(chip.querySelector('.text-info-text.bg-current')).not.toBeNull()
    await user.click(field)
    const done = await screen.findByRole('option', {name: 'Done'})
    expect(done.querySelector('.text-success-text.bg-current')).not.toBeNull()
    expect(screen.getByRole('option', {name: 'Later'}).querySelector('.bg-current')).toBeNull()
    await user.keyboard('{Escape}')
    await user.click(chip)
    const menu = await screen.findByRole('menu', {name: 'Status'})
    expect(within(menu).getByRole('menuitemradio', {name: 'Done'}).querySelector('.text-success-text.bg-current')).not.toBeNull()
  })
})

describe('RecordField in the chip form with actions (R-19)', () => {
  const chips = (entries: FieldEntry[]) => (
    <Harness today={TODAY}>
      <RecordFields fields={entries} layout="chips" />
    </Harness>
  )

  it('clears a date with the picker’s own clear control', async () => {
    const user = userEvent.setup()
    renderWithUi(chips([{field: 'due', actions: ['clear']}]))
    // The control carries the label of the action, as the field's own button and a select's list do.
    expect(screen.queryByRole('button', {name: 'Clear date'})).toBeNull()
    await user.click(screen.getByRole('button', {name: 'Clear'}))
    expect(values().due).toBeNull()
  })

  it('puts the other actions in the footer of the date picker', async () => {
    const user = userEvent.setup()
    renderWithUi(chips([{field: 'due', actions: ['clear', 'now']}]))
    await user.click(screen.getByRole('button', {name: /Due/}))
    const picker = await screen.findByRole('dialog', {name: 'Date'})
    const footer = picker.querySelector('[data-slot="picker-footer"]') as HTMLElement
    await user.click(within(footer).getAllByRole('button', {name: 'Today'})[0]!)
    expect(values().due).toBe('2026-05-20')
    await waitFor(() => expect(screen.queryByRole('dialog', {name: 'Date'})).not.toBeInTheDocument())
  })

  it('clears a select from its menu and a person through its picker', async () => {
    const user = userEvent.setup()
    renderWithUi(
      chips([
        {field: 'status', actions: ['clear']},
        {field: 'owner', actions: ['clear']},
      ]),
    )
    await user.click(screen.getByRole('button', {name: 'Status: Open'}))
    await user.click(await screen.findByRole('menuitem', {name: 'Clear'}))
    expect(values().status).toBeNull()
    await user.click(screen.getByRole('button', {name: 'Clear'}))
    expect(values().owner).toBeNull()
  })

  it('puts every action of a field without a picker in the footer of its popover', async () => {
    const user = userEvent.setup()
    renderWithUi(chips([{field: 'hours', actions: ['clear']}]))
    await user.click(screen.getByRole('button', {name: 'Hours: 2'}))
    const popover = await screen.findByRole('dialog', {name: 'Hours'})
    await user.click(within(popover.querySelector('[data-slot="picker-footer"]') as HTMLElement).getAllByRole('button', {name: 'Clear'})[0]!)
    expect(values().hours).toBeNull()
  })
})

describe('RecordField with created options', () => {
  function Remounting() {
    const [round, setRound] = useState(0)
    return (
      <Harness>
        <RecordField key={round} name="tags" />
        <button type="button" onClick={() => setRound(value => value + 1)}>
          Remount
        </button>
      </Harness>
    )
  }

  it('keeps the label of a created tag when its input mounts again', async () => {
    const user = userEvent.setup()
    renderWithUi(<Remounting />)
    await user.type(screen.getByRole('combobox', {name: 'Tags'}), 'Urgent{Enter}')
    expect(await screen.findByText('Urgent')).toBeInTheDocument()
    const created = (values().tags as string[])[0]
    expect(created).toMatch(/^t-\d+$/)
    await user.click(screen.getByRole('button', {name: 'Remount'}))
    expect(screen.getByText('Urgent')).toBeInTheDocument()
    expect(screen.queryByText(created!)).not.toBeInTheDocument()
  })
})
