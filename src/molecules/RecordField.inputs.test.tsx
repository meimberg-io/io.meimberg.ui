import {describe, expect, it, vi} from 'vitest'
import {screen, waitFor} from '@testing-library/react'
import type {ReactNode} from 'react'
import {useRecordForm} from '../hooks/use-record-form'
import {formatPercent} from '../lib/format'
import {defineFields} from '../lib/fields'
import type {RecordSave} from '../lib/record-components'
import {renderWithUi} from '../testing'
import {Form} from './Form'
import {RecordField} from './RecordField'
import {RecordFields} from './RecordFields'

interface Task {
  id: string
  title: string
  description: string
  notes: string
  effort: number | null
  total: number
  progress: number | null
  weight: number | null
}

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'description', label: 'Description', type: 'text', multiline: true, editable: true},
  {id: 'notes', label: 'Notes', type: 'text', multiline: 2},
  {
    id: 'effort',
    label: 'Effort',
    type: 'duration',
    editable: true,
    suffix: (value, row) => (typeof value === 'number' && row !== undefined ? formatPercent(value / row.total, {locale: 'en-US'}) : null),
  },
  {id: 'total', label: 'Total', type: 'duration'},
  {id: 'progress', label: 'Progress', type: 'percent', input: 'slider', display: 'bar', editable: true},
  {id: 'weight', label: 'Weight', type: 'number', input: 'rating', editable: true},
])

const task: Task = {id: 'A-1', title: 'Plan', description: 'First line\nSecond line', notes: 'one\ntwo', effort: 60, total: 240, progress: 0.4, weight: 3}

type Values = Omit<Task, 'id'>

function Harness({save, children}: {save: RecordSave<Values, Values>; children: ReactNode}) {
  const form = useRecordForm<Task, Values>({fields, record: task, save})
  return (
    <Form form={form} aria-label="Task">
      {children}
    </Form>
  )
}

const perField = (saveField = vi.fn()): RecordSave<Values, Values> => ({mode: 'field', saveField})
const explicit = (): RecordSave<Values, Values> => ({mode: 'explicit', submit: vi.fn()})

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)

describe('RecordField suffix', () => {
  it('stands after the read value, computed from value and record, and is not focusable', () => {
    renderWithUi(
      <Harness save={perField()}>
        <RecordField name="effort" mode="read" />
      </Harness>,
    )
    expect(slot('field-suffix')).toHaveTextContent('25%')
    expect(slot('field-suffix')!.querySelector('button, a, [tabindex]')).toBeNull()
  })

  it('stands after the quiet value and after the open input, and follows the draft', async () => {
    const {user} = renderWithUi(
      <Harness save={perField()}>
        <RecordField name="effort" />
      </Harness>,
    )
    const quiet = screen.getByRole('button', {name: 'Edit Effort'})
    expect(quiet).toHaveAccessibleDescription('1:00 25%')
    await user.click(quiet)
    const input = await screen.findByRole('textbox')
    expect(slot('field-suffix')).toHaveTextContent('25%')
    await user.clear(input)
    await user.type(input, '2:00')
    await user.tab()
    await waitFor(() => expect(slot('field-suffix')).toHaveTextContent('50%'))
  })
})

describe('RecordField presentation at the placement', () => {
  it('reads one field quietly in a form whose inputs stand open, and opens it with a click', async () => {
    const {user} = renderWithUi(
      <Harness save={explicit()}>
        <RecordFields fields={['title', {field: 'description', presentation: 'quiet'}]} />
      </Harness>,
    )
    expect(screen.getByRole('textbox', {name: 'Title'})).toBeInTheDocument()
    const quiet = screen.getByRole('button', {name: 'Edit Description'})
    await user.click(quiet)
    expect(await screen.findByRole('textbox', {name: 'Description'})).toHaveValue('First line\nSecond line')
  })

  it('wins over the presentation of the fields around it', () => {
    renderWithUi(
      <Harness save={perField()}>
        <RecordFields fields={['title', {field: 'effort', presentation: 'control'}]} presentation="quiet" />
      </Harness>,
    )
    expect(screen.getByRole('button', {name: 'Edit Title'})).toBeInTheDocument()
    expect(screen.getByRole('textbox', {name: 'Effort'})).toBeInTheDocument()
  })
})

describe('RecordField of a multiline text', () => {
  it('keeps the line breaks where it reads and where it reads quietly', () => {
    renderWithUi(
      <Harness save={perField()}>
        <RecordField name="notes" />
        <RecordField name="description" />
      </Harness>,
    )
    const [read, quiet] = Array.from(document.querySelectorAll<HTMLElement>('[data-slot="record-field"]'))
    expect(read!.querySelector('[data-slot="field-value"]')).toHaveClass('whitespace-pre-line')
    expect(quiet!.querySelector('.whitespace-pre-line')).toHaveTextContent('First line Second line')
  })

  it('saves a field of several lines on leaving, not on Enter', async () => {
    const saveField = vi.fn()
    const {user} = renderWithUi(
      <Harness save={perField(saveField)}>
        <RecordField name="description" presentation="control" />
        <button type="button">Outside</button>
      </Harness>,
    )
    await user.type(screen.getByRole('textbox', {name: 'Description'}), '{Enter}Third')
    expect(saveField).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', {name: 'Outside'}))
    await waitFor(() => expect(saveField).toHaveBeenCalledTimes(1))
    expect(saveField.mock.calls[0]![0]).toMatchObject({name: 'description', value: 'First line\nSecond line\nThird'})
  })
})

describe('RecordField of a slider and a rating', () => {
  it('reads a slider quietly as its bar and opens the slider; Enter saves and returns to the text', async () => {
    const saveField = vi.fn()
    const {user} = renderWithUi(
      <Harness save={perField(saveField)}>
        <RecordField name="progress" />
      </Harness>,
    )
    expect(slot('percent-bar')).toHaveTextContent('40%')
    await user.click(screen.getByRole('button', {name: 'Edit Progress'}))
    const slider = await screen.findByRole('slider', {name: 'Progress'})
    await waitFor(() => expect(slider).toHaveFocus())
    await user.keyboard('{ArrowRight}{Enter}')
    await waitFor(() => expect(saveField).toHaveBeenCalledTimes(1))
    expect(saveField.mock.calls[0]![0]).toMatchObject({name: 'progress', value: 0.41})
    await waitFor(() => expect(screen.getByRole('button', {name: 'Edit Progress'})).toHaveFocus())
  })

  it('lets a rating stand open even in a quiet presentation and saves a click', async () => {
    const saveField = vi.fn()
    const {user} = renderWithUi(
      <Harness save={perField(saveField)}>
        <RecordField name="weight" />
      </Harness>,
    )
    expect(screen.queryByRole('button', {name: 'Edit Weight'})).not.toBeInTheDocument()
    await user.click(screen.getByRole('radio', {name: '5 of 5'}))
    await waitFor(() => expect(saveField).toHaveBeenCalledTimes(1))
    expect(saveField.mock.calls[0]![0]).toMatchObject({name: 'weight', value: 5})
  })

  it('reads a rating as an image named by its value', () => {
    renderWithUi(
      <Harness save={perField()}>
        <RecordField name="weight" mode="read" />
      </Harness>,
    )
    expect(screen.getByRole('img', {name: '3 of 5'})).toBeInTheDocument()
  })
})
