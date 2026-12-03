import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useRecordForm} from '../hooks/use-record-form'
import {axeFindings} from '../internal/axe'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import type {RecordSave} from '../lib/record-components'
import {Mail} from '../particles/icons'
import {RecordPage} from './RecordPage'

interface Task {
  id: string
  title: string
  note: string
  body: string
  priority: string | null
  done: boolean
  due: string | null
  area: string | null
  estimate: number | null
  tags: string[]
}

type TaskValues = Omit<Task, 'id'>

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'note', label: 'Note', type: 'text', editable: true},
  {id: 'body', label: 'Body', type: 'richText', editable: true},
  {
    id: 'priority',
    label: 'Priority',
    type: 'select',
    role: 'priority',
    editable: true,
    options: [
      {value: 'urgent', label: 'Urgent', pressure: 1},
      {value: 'normal', label: 'Normal', pressure: 3},
    ],
  },
  {id: 'done', label: 'Done', type: 'boolean', role: 'done', editable: true},
  {id: 'due', label: 'Due', type: 'date', role: 'due', editable: true},
  {id: 'area', label: 'Area', type: 'select', role: 'context', editable: true, options: [{value: 'office', label: 'Office', tint: 'teal'}]},
  {id: 'estimate', label: 'Estimate', type: 'duration', editable: true},
  {
    id: 'tags',
    label: 'Tags',
    type: 'multiSelect',
    editable: true,
    options: [
      {value: 'offer', label: 'Offer'},
      {value: 'relaunch', label: 'Relaunch'},
    ],
  },
])

const task: Task = {
  id: 'T-1',
  title: 'Prepare the offer',
  note: 'Two variants',
  body: 'Scope from the **workshop**.',
  priority: 'urgent',
  done: false,
  due: '2026-11-27',
  area: 'office',
  estimate: 90,
  tags: ['offer', 'relaunch'],
}

const TODAY = new Date('2026-11-29T12:00:00+01:00')

interface HarnessProps {
  save: RecordSave<TaskValues, TaskValues>
  withRoles?: boolean
}

function Harness({save, withRoles = true}: HarnessProps) {
  const form = useRecordForm<Task, TaskValues>({
    fields: withRoles ? fields : fields.map(field => ({...field, role: undefined}) as typeof field),
    record: task,
    recordKey: task.id,
    save,
    today: TODAY,
  })
  return (
    <RecordPage
      form={form}
      title={task.title}
      titleField="title"
      meta={[
        {kind: 'field', name: 'priority', readOnly: true},
        {kind: 'field', name: 'due', readOnly: true},
        {kind: 'field', name: 'area', readOnly: true},
        {kind: 'origin', label: 'Mail', icon: Mail, reference: 'M-12'},
      ]}
      sections={[
        {id: 'details', title: 'Details', fields: ['note', 'body']},
        {
          id: 'history',
          title: 'History',
          history: {entries: [{id: 'h1', kind: 'event', at: '2026-11-27T08:00:00+01:00', text: 'Created from a mail', icon: Mail}], timeZone: 'Europe/Berlin', now: () => TODAY},
        },
      ]}
      properties={{fields: ['priority', 'due', 'estimate', 'area', 'tags']}}
    />
  )
}

const explicit = (submit = vi.fn((): FormSaveResult => ({ok: true}))): RecordSave<TaskValues, TaskValues> => ({mode: 'explicit', submit})
const perField = (saveField = vi.fn((): FormSaveResult => ({ok: true}))): RecordSave<TaskValues, TaskValues> => ({mode: 'field', saveField})

const slot = (name: string, root: ParentNode = document) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)

describe('RecordPage in the visual language', () => {
  it('has no axe findings with the circle, the chips, the property rows and the history', async () => {
    const {container} = render(<Harness save={explicit()} />)
    expect(await axeFindings(container)).toEqual([])
  })

  describe('surfaces', () => {
    it('stands every section, the property column and the history in a card with a title of 15 px', () => {
      render(<Harness save={explicit()} />)
      for (const name of ['Details', 'Properties', 'History']) {
        const heading = screen.getByRole('heading', {level: 2, name})
        expect(heading).toHaveClass('body', 'font-semibold')
        expect(heading.closest('.surface-card')).toHaveClass('surface-card')
      }
    })
  })

  describe('formatted text in a section', () => {
    it('reads as text without frame and toolbar in a form that saves explicitly, and opens the editor on a click', async () => {
      const user = userEvent.setup()
      render(<Harness save={explicit()} />)
      const text = await screen.findByText('workshop')
      const field = text.closest<HTMLElement>('[data-slot="rich-text-field"]')!
      expect(field).toHaveAttribute('data-mode', 'read')
      expect(field).not.toHaveClass('border-[1.5px]')
      expect(screen.queryByRole('button', {name: /^Bold/})).toBeNull()
      await user.click(text)
      expect(document.querySelector('[data-slot="rich-text-field"]')).toHaveAttribute('data-mode', 'editing')
    })

    it('shows its edit button on hover and with the focus only', async () => {
      render(<Harness save={explicit()} />)
      await screen.findByText('workshop')
      const edit = document.querySelector<HTMLElement>('[data-slot="rich-text-field"] button')!
      expect(edit).toHaveClass('opacity-0', 'group-hover/rich:opacity-100', 'focus-visible:opacity-100')
    })
  })

  describe('head', () => {
    it('leads the title with the tick-off circle in the colour of the priority', () => {
      render(<Harness save={explicit()} />)
      const check = screen.getByRole('checkbox', {name: 'Prepare the offer'})
      expect(check).toHaveAttribute('aria-checked', 'false')
      expect(check.closest('[data-slot="priority-check"]') ?? check).toHaveAttribute('data-pressure', '1')
      expect(slot('title-leading')).toContainElement(check)
    })

    it('ticks the record off through its done field, which a form that saves per field saves at once', async () => {
      const user = userEvent.setup()
      const saveField = vi.fn((): FormSaveResult => ({ok: true}))
      render(<Harness save={perField(saveField)} />)
      await user.click(screen.getByRole('checkbox', {name: 'Prepare the offer'}))
      await waitFor(() => expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'done', value: true})))
      expect(screen.getByRole('checkbox', {name: 'Prepare the offer'})).toHaveAttribute('aria-checked', 'true')
    })

    it('shows no circle without a field of the priority and of the done role', () => {
      render(<Harness save={explicit()} withRoles={false} />)
      expect(screen.queryByRole('checkbox', {name: 'Prepare the offer'})).toBeNull()
      expect(slot('priority-check')).toBeNull()
    })

    it('reads priority, due date, context and origin as chips of their role in the meta row', () => {
      render(<Harness save={explicit()} />)
      const meta = slot('meta')!
      const priority = within(meta).getByText('Urgent').closest('[data-slot="field-chip-value"]')
      expect(priority).toHaveClass('bg-pressure-1-soft')
      const due = meta.querySelector('[data-slot="due-label"]')!
      expect(due).toHaveAttribute('data-status', 'late')
      expect(due.closest('[data-slot="field-chip-value"]')).toHaveClass('bg-pressure-1-soft')
      expect(meta.querySelector('[data-slot="context-tile"]')).toHaveAttribute('data-tint', 'teal')
      const origin = meta.querySelector('[data-kind="origin"]')!
      expect(origin).toHaveTextContent('Mail·M-12')
      expect(within(origin as HTMLElement).getByText('M-12')).toHaveClass('font-mono')
    })
  })

  describe('property column', () => {
    it('reads every property as text in a row that opens its input, also in a form that saves explicitly', async () => {
      const user = userEvent.setup()
      render(<Harness save={explicit()} />)
      const column = screen.getByRole('complementary', {name: 'Properties'})
      expect(slot('record-fields', column)).toHaveAttribute('data-layout', 'property')
      expect(within(column).queryByRole('textbox')).toBeNull()
      const estimate = within(column).getByRole('button', {name: 'Edit Estimate 1 hr 30 min'})
      expect(estimate).toHaveAttribute('data-slot', 'property-edit')
      await user.click(estimate)
      const input = within(column).getByRole('textbox', {name: 'Estimate'})
      expect(input).toHaveValue('1:30')
      expect(input).not.toHaveClass('text-right')
    })

    it('opens the row from its label as well', async () => {
      const user = userEvent.setup()
      render(<Harness save={explicit()} />)
      const column = screen.getByRole('complementary', {name: 'Properties'})
      await user.click(within(column).getByText('Estimate'))
      expect(within(column).getByRole('textbox', {name: 'Estimate'})).toBeInTheDocument()
    })

    it('marks a choice with a chevron and anything typed with a pencil', () => {
      render(<Harness save={explicit()} />)
      const column = screen.getByRole('complementary', {name: 'Properties'})
      const affordance = (name: RegExp) => within(column).getByRole('button', {name}).querySelector('[data-slot="property-affordance"] svg')
      expect(affordance(/^Edit Priority/)).toHaveClass('lucide-chevron-down')
      expect(affordance(/^Edit Area/)).toHaveClass('lucide-chevron-down')
      expect(affordance(/^Edit Estimate/)).toHaveClass('lucide-pencil')
      expect(affordance(/^Edit Due/)).toHaveClass('lucide-pencil')
    })

    it('reads values by their role: a priority as dot and word, a due date as its date in the colour of its pressure, a context as its tile', () => {
      render(<Harness save={explicit()} />)
      const column = screen.getByRole('complementary', {name: 'Properties'})
      expect(within(column).getByRole('button', {name: /^Edit Priority/}).querySelector('[data-slot="priority-value"]')).toHaveAttribute('data-pressure', '1')
      const due = within(column).getByRole('button', {name: /^Edit Due/}).querySelector('[data-slot="due-label"]')!
      expect(due).toHaveAttribute('data-status', 'late')
      expect(due).toHaveTextContent('Fri, Nov 27')
      expect(within(column).getByRole('button', {name: /^Edit Area/}).querySelector('[data-slot="context-tile"]')).toHaveAttribute('data-tint', 'teal')
    })

    it('stands several values as chips with a dashed chip that adds one, without a control that clears them all', () => {
      render(<Harness save={explicit()} />)
      const column = screen.getByRole('complementary', {name: 'Properties'})
      expect(within(column).getByRole('button', {name: 'Remove Offer'})).toBeInTheDocument()
      expect(within(column).getByRole('button', {name: 'Remove Relaunch'})).toBeInTheDocument()
      // Its name starts with what it shows, so speech input finds it, and goes on with the field and its values.
      const add = within(column).getByRole('button', {name: /^Add, Tags: /})
      expect(add).toHaveTextContent('Add')
      expect(add).toHaveClass('border-dashed')
      expect(within(column).queryByRole('button', {name: /clear/i})).toBeNull()
    })
  })
})
