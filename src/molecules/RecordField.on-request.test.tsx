// Places that wait for what the app loads (`loading`) and fields shown only on request (`collapsed`).

import {useEffect, type ReactNode} from 'react'
import {describe, expect, it} from 'vitest'
import {act, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {z} from 'zod'
import {renderWithUi} from '../testing'
import {useRecordForm} from '../hooks/use-record-form'
import {recordField as recordFieldDe} from '../i18n/de/recordField'
import {defineFields} from '../lib/fields'
import type {FieldEntry} from '../lib/form'
import type {RecordForm} from '../lib/record-components'
import {Form} from '../organisms/Form'
import {RecordFieldScope} from './RecordField'
import {RecordFields} from '../organisms/RecordFields'

type Values = Record<string, unknown>

const fields = defineFields<Values>([
  {id: 'title', label: 'Title', type: 'text'},
  {id: 'content', label: 'Content', type: 'text', multiline: 3},
  {
    id: 'objective',
    label: 'Objective',
    type: 'select',
    options: [
      {value: 'o1', label: 'Fewer returns'},
      {value: 'o2', label: 'Faster dispatch'},
    ],
  },
])

interface HarnessProps {
  entries: FieldEntry[]
  layout?: 'stacked' | 'chips'
  record?: Values
  schema?: z.ZodType<Values>
  onForm?: (form: RecordForm<Values>) => void
  children?: ReactNode
}

function Harness({entries, layout, record, schema, onForm}: HarnessProps) {
  const form = useRecordForm<Values, Values>({fields, record, save: {mode: 'explicit', submit: () => ({ok: true})}, schema: schema as never})
  useEffect(() => {
    onForm?.(form as unknown as RecordForm<Values>)
  })
  return (
    <Form form={form}>
      <RecordFieldScope edits="placed">
        <RecordFields fields={entries} layout={layout} />
      </RecordFieldScope>
      <button type="button" onClick={() => void form.submit()}>
        Submit
      </button>
    </Form>
  )
}

describe('loading at a place', () => {
  it('keeps the label and stands as a busy placeholder without an input', () => {
    const {rerender} = renderWithUi(<Harness entries={[{field: 'objective', loading: true}]} />)
    expect(screen.getByText('Objective')).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-busy', 'true')
    expect(status).toHaveTextContent('Loading Objective…')
    expect(status.closest('[data-slot="record-field"]')).toHaveAttribute('data-state', 'loading')
    rerender(<Harness entries={[{field: 'objective', loading: false}]} />)
    expect(screen.getByRole('combobox', {name: 'Objective'})).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('stands as a placeholder chip in a row of chips', () => {
    renderWithUi(<Harness layout="chips" entries={[{field: 'objective', loading: true}, 'title']} />)
    const placeholder = document.querySelector('[data-state="loading"]')!
    expect(placeholder.querySelector('.h-6\\.5')).not.toBeNull()
  })

  it('announces itself in the language of the app', () => {
    renderWithUi(<Harness entries={[{field: 'objective', loading: true}]} />, {messages: {recordField: recordFieldDe}})
    expect(screen.getByRole('status')).toHaveTextContent('Objective wird geladen…')
  })
})

describe('a field shown on request', () => {
  it('stands as a button with the given text until the user asks for it, then takes the focus', async () => {
    renderWithUi(<Harness entries={['content', {field: 'title', collapsed: 'Override title'}]} />)
    expect(screen.queryByRole('textbox', {name: 'Title'})).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', {name: 'Override title'}))
    const input = await screen.findByRole('textbox', {name: 'Title'})
    await waitFor(() => expect(input).toHaveFocus())
    expect(screen.queryByRole('button', {name: 'Override title'})).not.toBeInTheDocument()
  })

  it('takes the label of the library with `true`', () => {
    const {unmount} = renderWithUi(<Harness entries={[{field: 'title', collapsed: true}]} />)
    expect(screen.getByRole('button', {name: 'Add Title'})).toBeInTheDocument()
    unmount()
    renderWithUi(<Harness entries={[{field: 'title', label: 'Titel', collapsed: true}]} />, {messages: {recordField: recordFieldDe}})
    expect(screen.getByRole('button', {name: 'Titel hinzufügen'})).toBeInTheDocument()
  })

  it('shows a field that holds a value, and keeps it shown when the value is cleared', async () => {
    renderWithUi(<Harness entries={[{field: 'title', collapsed: 'Override title'}]} record={{title: 'Valve leaks'}} />)
    const input = screen.getByRole('textbox', {name: 'Title'})
    await userEvent.clear(input)
    expect(screen.getByRole('textbox', {name: 'Title'})).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: 'Override title'})).not.toBeInTheDocument()
  })

  it('shows itself when it holds an error', async () => {
    const schema = z.object({title: z.string().min(1, 'Title is required')}).passthrough() as unknown as z.ZodType<Values>
    renderWithUi(<Harness entries={[{field: 'title', collapsed: 'Override title'}]} schema={schema} record={{title: ''}} />)
    await userEvent.click(screen.getByRole('button', {name: 'Submit'}))
    expect(await screen.findByText('Title is required')).toBeInTheDocument()
    expect(screen.getByRole('textbox', {name: 'Title'})).toBeInTheDocument()
  })

  it('shows itself when the form moves the focus to it', async () => {
    let form: RecordForm<Values> | undefined
    renderWithUi(<Harness entries={[{field: 'title', collapsed: 'Override title'}]} onForm={given => {
          form = given
        }} />)
    act(() => form!.focusField('title'))
    const input = await screen.findByRole('textbox', {name: 'Title'})
    await waitFor(() => expect(input).toHaveFocus())
  })

  it('stands as itself in a row of chips and where it only reads', () => {
    renderWithUi(<Harness layout="chips" entries={[{field: 'objective', collapsed: 'Add objective'}, {field: 'title', readOnly: true, collapsed: 'Override title'}]} record={{}} />)
    expect(screen.queryByRole('button', {name: 'Add objective'})).not.toBeInTheDocument()
    expect(screen.queryByRole('button', {name: 'Override title'})).not.toBeInTheDocument()
  })
})
