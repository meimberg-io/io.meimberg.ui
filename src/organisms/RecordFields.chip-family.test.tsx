// The chip family of a record's head row (E-08): every kind of entry stands in one height, radius and type, an app's
// editor gets the chip of the row, a field that only reads is a read-only chip, and a field with several values
// shows them as chips beside the chip that adds more.

import type {ReactNode} from 'react'
import {describe, expect, it} from 'vitest'
import {screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useWatch, type Control} from 'react-hook-form'
import {renderWithUi} from '../testing'
import {useRecordForm} from '../hooks/use-record-form'
import {de} from '../i18n/de'
import {defineFields, type FieldOption} from '../lib/fields'
import type {FieldEntry} from '../lib/form'
import type {RecordSave} from '../lib/record-components'
import {Form} from './Form'
import {RecordFields} from './RecordFields'

type Values = Record<string, unknown>

const PRIORITIES: FieldOption[] = [
  {value: 'high', label: 'High', tone: 'warning'},
  {value: 'low', label: 'Low', tone: 'neutral'},
]
const SOURCES: FieldOption[] = [{value: 'feed', label: 'Feed import'}]
const TAGS: FieldOption[] = [
  {value: 'call', label: 'Call'},
  {value: 'mail', label: 'Mail'},
]

const fields = defineFields<Values>([
  {id: 'done', label: 'Done', type: 'boolean', editable: true},
  {id: 'priority', label: 'Priority', type: 'select', options: PRIORITIES, editable: true},
  {id: 'due', label: 'Due', type: 'date', editable: true},
  {id: 'owner', label: 'Owner', type: 'person', options: [{id: 'u-1', label: 'Ana Lima'}], editable: true},
  {id: 'effort', label: 'Effort', type: 'duration', editable: true},
  {id: 'tags', label: 'Tags', type: 'multiSelect', options: TAGS, create: label => ({value: label.toLowerCase(), label}), editable: true},
  {id: 'source', label: 'Source', type: 'select', options: SOURCES},
])

const record: Values = {done: false, priority: 'high', due: '2026-05-12', owner: {id: 'u-1', label: 'Ana Lima'}, effort: 30, tags: ['call', 'mail'], source: 'feed'}

function ValuesOf({control}: {control: Control}) {
  const values = useWatch({control})
  return <output data-testid="values">{JSON.stringify(values)}</output>
}

function Row({entries, save = {mode: 'explicit', submit: () => undefined}, children}: {entries: FieldEntry[]; save?: RecordSave<Values, Values>; children?: ReactNode}) {
  const form = useRecordForm<Values, Values>({fields, record, save})
  return (
    <Form form={form} aria-label="Task">
      <RecordFields layout="chips" fields={entries} />
      {children}
      <ValuesOf control={form.methods.control as unknown as Control} />
    </Form>
  )
}

const values = () => JSON.parse(screen.getByTestId('values').textContent ?? '{}') as Values

/** Every element in the row that is a chip: the triggers, the toggles, the value chips and the read-only chips. */
function chipsOf(row: HTMLElement): HTMLElement[] {
  return [...row.querySelectorAll<HTMLElement>('[data-slot="field-chip"], [data-slot="field-chip-value"], [data-slot="combobox-trigger"], [data-slot="date-picker-trigger"], button[aria-haspopup="dialog"]')].filter(
    element => element.dataset.slot !== 'tag-add',
  )
}

describe('the chip family of a record’s head row', () => {
  it('gives every kind of entry one height, radius and type', () => {
    renderWithUi(<Row entries={['done', 'priority', 'due', 'owner', 'effort', 'tags', {field: 'source', readOnly: true}]} />)
    const row = document.querySelector<HTMLElement>('[data-layout="chips"]')!
    const chips = chipsOf(row)
    // Toggle, select, date, person, duration and the read-only source; the tags are tags, not chips.
    expect(chips.length).toBeGreaterThanOrEqual(6)
    for (const chip of chips) {
      expect(chip).toHaveClass('h-6.5', 'rounded-control', 'caption', 'font-medium')
      expect(chip).not.toHaveClass('h-7.5')
    }
    // The place that adds a tag is the dashed chip that adds a value, at the height of the chips beside it.
    const add = within(row).getByRole('button', {name: /, Tags: /})
    expect(add).toHaveClass('h-6.5', 'border-dashed')
    // The values of a field with `input: 'tags'` are tags, the one round and smaller form.
    const tags = [...row.querySelectorAll<HTMLElement>('[data-slot="tag"]')]
    expect(tags).toHaveLength(2)
    for (const tag of tags) expect(tag).toHaveClass('h-5', 'rounded-full')
  })

  it('toggles a switch as a chip with a check while on', async () => {
    const user = userEvent.setup()
    renderWithUi(<Row entries={['done']} />)
    const toggle = screen.getByRole('button', {name: 'Done'})
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(toggle.querySelector('svg')).not.toBeNull()
    expect(values().done).toBe(true)
  })

  it('shows a field that only reads as a chip of the same form, without a chevron and not to press', () => {
    renderWithUi(<Row entries={['priority', {field: 'source', readOnly: true}]} />)
    const source = screen.getByText('Feed import').closest<HTMLElement>('[data-slot="field-chip-value"]')!
    expect(source.tagName).toBe('SPAN')
    expect(source).toHaveAttribute('title', 'Source')
    expect(source.querySelector('svg')).toBeNull()
    expect(screen.queryByRole('button', {name: /Source/})).toBeNull()
    // The editable chip beside it carries a chevron.
    expect(screen.getByRole('button', {name: 'Priority: High'}).querySelectorAll('svg')).toHaveLength(1)
  })

  it('reads a select that only reads with the dot of its tone, as the editable chip does', () => {
    renderWithUi(<Row entries={[{field: 'priority', readOnly: true}]} />)
    const chip = screen.getByText('High').closest<HTMLElement>('[data-slot="field-chip-value"]')!
    expect(chip.querySelector('.text-warning-text.bg-current')).not.toBeNull()
  })

  it('shows the values of a field with several as chips that remove them, beside the chip that adds more', async () => {
    const user = userEvent.setup()
    renderWithUi(<Row entries={['tags']} />, {messages: de.messages})
    const row = document.querySelector<HTMLElement>('[data-layout="chips"]')!
    expect(within(row).getByText('Call').closest('[data-slot="tag"]')).not.toBeNull()
    await user.click(within(row).getByRole('button', {name: 'Call entfernen'}))
    expect(values().tags).toEqual(['mail'])

    // The chip that adds opens the picker of tags in its popover; the row itself holds no input of field height.
    expect(within(row).queryByRole('textbox')).toBeNull()
    await user.click(within(row).getByRole('button', {name: 'Hinzufügen, Tags: Mail'}))
    const popover = await screen.findByRole('dialog', {name: 'Tags'})
    await user.type(within(popover).getByRole('textbox'), 'Visit{Enter}')
    // Leaving the popover keeps the choice; Escape would drop it.
    await user.click(document.body)
    await waitFor(() => expect(values().tags).toEqual(['mail', 'visit']))
    expect(within(row).getByText('Visit').closest('[data-slot="tag"]')).not.toBeNull()
  })

  it('opens a select as a single-choice menu with a check at the chosen option, also from the keyboard', async () => {
    const user = userEvent.setup()
    renderWithUi(<Row entries={['priority']} />)
    const chip = screen.getByRole('button', {name: 'Priority: High'})
    chip.focus()
    await user.keyboard('{Enter}')
    const menu = await screen.findByRole('menu', {name: 'Priority'})
    expect(within(menu).getByRole('menuitemradio', {name: 'High'})).toHaveAttribute('aria-checked', 'true')
    await user.click(within(menu).getByRole('menuitemradio', {name: 'Low'}))
    expect(values().priority).toBe('low')
  })
})
