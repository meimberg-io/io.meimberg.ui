// The rows of a stacked or inline layout: separators and fields shown on request that stand as one row.

import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import {SEPARATOR, type RecordSectionEntry} from '../lib/record'
import type {RecordFieldsLayout} from '../lib/record'
import {Form} from './Form'
import {RecordFields} from './RecordFields'

interface Deal {
  id: string
  title: string
  commission: number | null
  costs: number | null
  chance: number | null
  note: string
}

type Values = Omit<Deal, 'id'>

const fields = defineFields<Deal>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'commission', label: 'Commission', type: 'number', editable: true},
  {id: 'costs', label: 'External costs', type: 'number', editable: true},
  {id: 'chance', label: 'Chance', type: 'number', editable: true},
  {id: 'note', label: 'Note', type: 'text', editable: true},
])

const empty: Deal = {id: 'D-1', title: 'Relaunch', commission: null, costs: null, chance: null, note: ''}

function Harness({entries, record = empty, layout = 'inline'}: {entries: readonly RecordSectionEntry[]; record?: Deal; layout?: RecordFieldsLayout}) {
  const form = useRecordForm<Deal, Values>({fields, record, save: {mode: 'explicit', submit: vi.fn(() => ({ok: true as const}))}})
  return (
    <Form form={form} aria-label="Deal">
      <RecordFields fields={entries} layout={layout} />
    </Form>
  )
}

const groupRow = () => document.querySelector<HTMLElement>('[data-slot="record-field-group"]')

describe('RecordFields separators', () => {
  it('renders a hairline between sub-groups and drops leading, trailing and repeated ones', () => {
    render(<Harness entries={[SEPARATOR, 'title', SEPARATOR, SEPARATOR, 'note', SEPARATOR]} />)
    const grid = document.querySelector('[data-slot="record-fields"]') as HTMLElement
    const separators = grid.querySelectorAll('hr[data-slot="record-separator"]')
    expect(separators).toHaveLength(1)
    expect(separators[0]).toHaveClass('col-span-full', 'border-t')
    expect([...grid.children].map(child => child.tagName)).toEqual(['DIV', 'HR', 'DIV'])
  })

  it('splits a stacked layout as well, and a layout of chips leaves separators out', () => {
    const {unmount} = render(<Harness layout="stacked" entries={['title', SEPARATOR, 'note']} />)
    expect(document.querySelectorAll('hr')).toHaveLength(1)
    unmount()
    render(<Harness layout="chips" entries={['title', SEPARATOR, 'note']} />)
    expect(document.querySelectorAll('hr')).toHaveLength(0)
  })
})

describe('RecordFields fields shown on request', () => {
  const entries: RecordSectionEntry[] = ['title', {field: 'commission', collapsed: true}, {field: 'costs', collapsed: true}, {field: 'chance', collapsed: true}]

  it('merges adjacent empty collapsed fields into one row naming their labels with the hint "empty"', () => {
    render(<Harness entries={entries} />)
    const row = groupRow()!
    expect(row).toHaveTextContent('Commission, External costs, Chance')
    expect(row).toHaveTextContent('empty')
    expect(screen.queryByRole('textbox', {name: 'Commission'})).toBeNull()
    expect(document.querySelectorAll('[data-state="collapsed"]')).toHaveLength(0)
  })

  it('opens all of them with one click and moves the focus into the first', async () => {
    const user = userEvent.setup()
    render(<Harness entries={entries} />)
    await user.click(within(groupRow()!).getByRole('button'))
    expect(groupRow()).toBeNull()
    for (const name of ['Commission', 'External costs', 'Chance']) expect(screen.getByRole('textbox', {name})).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('textbox', {name: 'Commission'})).toHaveFocus())
  })

  it('keeps a field with a value open and merges only the empty ones around it', () => {
    render(<Harness entries={entries} record={{...empty, costs: 120}} />)
    expect(screen.getByRole('textbox', {name: 'External costs'})).toHaveValue('120')
    // The two empty fields are not adjacent any more, so each keeps its own button.
    expect(groupRow()).toBeNull()
    expect(document.querySelectorAll('[data-state="collapsed"]')).toHaveLength(2)
  })

  it('merges the empty fields next to an open one into a row when they are adjacent', () => {
    render(<Harness entries={['title', {field: 'commission', collapsed: true}, {field: 'costs', collapsed: true}, {field: 'chance', collapsed: true}, 'note']} record={{...empty, commission: 5}} />)
    expect(screen.getByRole('textbox', {name: 'Commission'})).toHaveValue('5')
    expect(groupRow()).toHaveTextContent('External costs, Chance')
  })

  it('leaves a single empty collapsed field with its own button', () => {
    render(<Harness entries={['title', {field: 'commission', collapsed: true}, 'note']} />)
    expect(groupRow()).toBeNull()
    expect(screen.getByRole('button', {name: 'Add Commission'})).toBeInTheDocument()
  })

  it('stands the row in the value column of the label column', () => {
    render(<Harness entries={entries} />)
    expect(groupRow()).toHaveClass('@min-[28rem]:col-start-2')
  })

  it('keeps a field open once it was shown, even when its value is cleared again', async () => {
    const user = userEvent.setup()
    render(<Harness entries={entries} record={{...empty, commission: 5, costs: 7}} />)
    const commission = screen.getByRole('textbox', {name: 'Commission'})
    await user.clear(commission)
    expect(screen.getByRole('textbox', {name: 'Commission'})).toBeInTheDocument()
    expect(screen.getByRole('textbox', {name: 'External costs'})).toHaveValue('7')
  })
})
