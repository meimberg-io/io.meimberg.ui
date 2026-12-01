// A field that says what it means (`role`) reads the same in a cell, a value, a property and a chip: a priority as a
// dot and its label in the colour of its pressure, a due date as `DueLabel`, a context as its tile and its label. A
// field without a role keeps its look.

import {render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {describe, expect, expectTypeOf, it, vi} from 'vitest'
import {FieldValue} from '../atoms/FieldValue'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields, fieldRoleOf, type FieldDefinition, type FieldOption, type FieldReference} from '../lib/fields'
import {FieldValueChips} from '../molecules/FieldInput'
import {DataTable} from '../organisms/DataTable'
import {Form} from '../organisms/Form'
import {RecordFields} from '../organisms/RecordFields'
import {renderWithUi} from '../testing'
import {axeFindings} from './axe'

vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => false}))

interface Task {
  id: string
  title: string
  priority: string | null
  due: string | null
  context: string | null
  area: FieldReference | null
  done: boolean
  status: string | null
}

const PRIORITIES: FieldOption[] = [
  {value: 'urgent', label: 'Urgent', pressure: 1},
  {value: 'high', label: 'High', pressure: 2},
  {value: 'normal', label: 'Normal', pressure: 3},
  {value: 'low', label: 'Low', pressure: 4},
]
const CONTEXTS: FieldOption[] = [
  {value: 'ag', label: 'Agentur', tint: 'teal', initials: 'AG'},
  {value: 'kn', label: 'Kunde Nord', tint: 'green'},
  {value: 'lg', label: 'Mit Logo', tint: 'sky', imageUrl: '/logo.png'},
  {value: 'none', label: 'Ohne Farbe'},
]
const STATUSES: FieldOption[] = [{value: 'open', label: 'Open', tone: 'info', pressure: 1}]

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text', primary: true},
  {id: 'priority', label: 'Priority', type: 'select', role: 'priority', options: PRIORITIES, editable: true},
  {id: 'due', label: 'Due', type: 'date', role: 'due', editable: true},
  {id: 'context', label: 'Context', type: 'select', role: 'context', options: CONTEXTS, editable: true},
  {id: 'area', label: 'Area', type: 'reference', role: 'context'},
  {id: 'done', label: 'Done', type: 'boolean', role: 'done'},
  {id: 'status', label: 'Status', type: 'select', options: STATUSES},
])

const of = (id: string) => fields.find(entry => entry.id === id)!

const task: Task = {
  id: 't-1',
  title: 'Prepare the offer',
  priority: 'urgent',
  due: '2026-05-18',
  context: 'ag',
  area: {id: 'a-1', label: 'Beratung', tint: 'indigo'},
  done: true,
  status: 'open',
}

// Wednesday, 20 May 2026; the runtime's clock is set to it where a component reads today itself.
const TODAY = new Date(2026, 4, 20, 9)

const value = (field: FieldDefinition<Task>, shown: unknown) => {
  const view = render(<FieldValue field={field} value={shown} />)
  return view.container.querySelector<HTMLElement>('[data-slot="field-value"]')!
}

describe('field roles', () => {
  it('fit only the field types that take them', () => {
    expectTypeOf<{id: 'p'; label: 'P'; type: 'select'; options: []; role: 'priority'}>().toExtend<FieldDefinition<Task>>()
    expectTypeOf<{id: 'd'; label: 'D'; type: 'datetime'; role: 'due'}>().toExtend<FieldDefinition<Task>>()
    expectTypeOf<{id: 'c'; label: 'C'; type: 'reference'; role: 'context'}>().toExtend<FieldDefinition<Task>>()
    expectTypeOf<{id: 'd'; label: 'D'; type: 'boolean'; role: 'done'}>().toExtend<FieldDefinition<Task>>()
    expectTypeOf<{id: 'p'; label: 'P'; type: 'multiSelect'; options: []; role: 'priority'}>().not.toExtend<FieldDefinition<Task>>()
    expectTypeOf<{id: 'm'; label: 'M'; type: 'month'; role: 'due'}>().not.toExtend<FieldDefinition<Task>>()
    expectTypeOf<{id: 'o'; label: 'O'; type: 'person'; role: 'context'}>().not.toExtend<FieldDefinition<Task>>()
    expectTypeOf<{id: 'p'; label: 'P'; type: 'select'; options: []; role: 'due'}>().not.toExtend<FieldDefinition<Task>>()
    expectTypeOf<{id: 'b'; label: 'B'; type: 'boolean'; role: 'priority'}>().not.toExtend<FieldDefinition<Task>>()
    // A context is never red or amber.
    expectTypeOf<{value: 'x'; label: 'X'; tint: 'red'}>().not.toExtend<FieldOption>()
  })

  it('count only on a type that takes them', () => {
    expect(fieldRoleOf(of('priority'))).toBe('priority')
    expect(fieldRoleOf(of('area'))).toBe('context')
    expect(fieldRoleOf(of('status'))).toBeUndefined()
    // A role a field of plain JavaScript names on the wrong type is ignored.
    expect(fieldRoleOf({id: 'x', label: 'X', type: 'multiSelect', options: [], role: 'priority'} as unknown as FieldDefinition<Task>)).toBeUndefined()
  })

  it('show a priority as a dot and its label in the colour of its pressure', () => {
    const slot = value(of('priority'), 'high')
    const priority = slot.querySelector<HTMLElement>('[data-slot="priority-value"]')!
    expect(priority).toHaveTextContent('High')
    expect(priority.className).toContain('text-pressure-2-text')
    expect(priority.querySelector('[data-slot="pressure-dot"]')!.className).toContain('bg-pressure-2')
    expect(slot.querySelector('[data-slot="badge"]')).toBeNull()
  })

  it('show a due date as DueLabel and no date as nothing', () => {
    vi.useFakeTimers({now: TODAY, toFake: ['Date']})
    try {
      const slot = value(of('due'), '2026-05-18')
      expect(slot.querySelector('[data-slot="due-label"]')).toHaveTextContent('2 days ago')
      const empty = render(<FieldValue field={of('due')} value={null} />).container.querySelector('[data-slot="field-value"]')!
      expect(empty).toBeEmptyDOMElement()
    } finally {
      vi.useRealTimers()
    }
  })

  it('show a context as its tile and its label, of an option and of a record', () => {
    const option = value(of('context'), 'kn').querySelector('[data-slot="context-value"]')!
    expect(option).toHaveTextContent('Kunde Nord')
    const tile = option.querySelector('[data-slot="context-tile"]')!
    expect(tile).toHaveAttribute('data-tint', 'green')
    expect(tile.className).toContain('size-4')
    expect(tile.querySelector('[data-initials]')).toHaveAttribute('data-initials', 'KN')
    const record = value(of('area'), task.area).querySelector('[data-slot="context-value"]')!
    expect(record).toHaveTextContent('Beratung')
    expect(record.querySelector('[data-slot="context-tile"]')).toHaveAttribute('data-tint', 'indigo')
  })

  it('show the logo of a context on its tile, of an option and of a record', () => {
    const option = value(of('context'), 'lg').querySelector('[data-slot="context-tile"]')!
    expect(option.querySelector('img')).toHaveAttribute('src', '/logo.png')
    const record = value(of('area'), {id: 'a-2', label: 'Werkstatt', tint: 'olive', imageUrl: '/werkstatt.png'})
    expect(record.querySelector('[data-slot="context-tile"] img')).toHaveAttribute('src', '/werkstatt.png')
  })

  it('fall back to the look without a role where the value lacks what its role needs', () => {
    expect(value(of('context'), 'none').querySelector('[data-slot="context-value"]')).toBeNull()
    expect(value(of('area'), {id: 'a-2', label: 'Plain'})).toHaveTextContent('Plain')
    const status = value(of('status'), 'open')
    expect(status.querySelector('[data-slot="priority-value"]')).toBeNull()
    expect(status).toHaveTextContent('Open')
  })

  it('keep a done field a yes/no value', () => {
    expect(value(of('done'), true).querySelector('svg')).not.toBeNull()
  })

  it('look the same in the cells of the table', async () => {
    const {container} = render(<DataTable fields={fields} rows={[task]} getRowId={row => row.id} today={TODAY} />)
    const row = container.querySelector('tbody tr')!
    expect(row.querySelector('[data-slot="priority-value"]')).toHaveTextContent('Urgent')
    expect(row.querySelector('[data-slot="due-label"]')).toHaveTextContent('2 days ago')
    expect(row.querySelectorAll('[data-slot="context-value"]')).toHaveLength(2)
    expect(await axeFindings(container)).toEqual([])
  })
})

describe('field roles in the chips of a record', () => {
  it('read as dot and word, DueLabel and tile in a read-only chip', () => {
    vi.useFakeTimers({now: TODAY, toFake: ['Date']})
    try {
      const {container} = render(
        <p>
          <FieldValueChips field={of('priority')} value="urgent" />
          <FieldValueChips field={of('due')} value="2026-05-20" />
          <FieldValueChips field={of('context')} value="ag" />
          <FieldValueChips field={of('area')} value={task.area} />
        </p>,
      )
      const chips = container.querySelectorAll<HTMLElement>('[data-slot="field-chip-value"]')
      expect(chips).toHaveLength(4)
      expect(chips[0]!.className).toContain('text-pressure-1-text')
      expect(chips[0]!.querySelector('[data-slot="pressure-dot"]')).not.toBeNull()
      expect(chips[1]!.querySelector('[data-slot="due-label"]')).toHaveTextContent('today')
      expect(chips[2]!.querySelector('[data-slot="context-tile"]')).toHaveAttribute('data-tint', 'teal')
      expect(chips[2]).toHaveTextContent('Agentur')
      expect(chips[3]!.querySelector('[data-slot="context-tile"]')).toHaveAttribute('data-tint', 'indigo')
    } finally {
      vi.useRealTimers()
    }
  })

  it('show no chip for no due date', () => {
    const {container} = render(<FieldValueChips field={of('due')} value={null} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('lead the editable chip and its menu with the mark of the role', async () => {
    const user = userEvent.setup()
    function Head() {
      const form = useRecordForm<Task, Task>({fields, record: task, save: {mode: 'explicit', submit: () => undefined}})
      return (
        <Form form={form} aria-label="Task">
          <RecordFields layout="chips" fields={['priority', 'context']} />
        </Form>
      )
    }
    renderWithUi(<Head />)
    const priority = screen.getByRole('button', {name: /Priority/})
    expect(priority.className).toContain('text-pressure-1-text')
    expect(priority.querySelector('[data-slot="pressure-dot"]')!.className).toContain('bg-pressure-1')
    const context = screen.getByRole('button', {name: /Context/})
    expect(context.querySelector('[data-slot="context-tile"]')).toHaveAttribute('data-tint', 'teal')
    await user.click(context)
    const menu = await screen.findByRole('menu')
    const item = within(menu).getByRole('menuitemradio', {name: 'Kunde Nord'})
    expect(item.querySelector('[data-slot="context-tile"]')!.className).toContain('size-5.5')
  })
})
