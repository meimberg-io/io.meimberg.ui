import {useState} from 'react'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, screen, waitFor, within} from '@testing-library/react'
import {useRecordForm} from '../hooks/use-record-form'
import {renderWithUi} from '../testing'
import {defineFields} from '../lib/fields'
import type {FieldInputProps} from '../lib/record-components'
import {FieldInput} from './FieldInput'
import {Form} from '../organisms/Form'
import {FormField} from './FormField'
import {RecordField} from './RecordField'

type Row = Record<string, unknown>

const [starts, startsNy] = defineFields<Row>([
  {id: 'starts', label: 'Starts', type: 'datetime'},
  {id: 'startsNy', label: 'Starts (NY)', type: 'datetime', timeZone: 'America/New_York'},
])

function Controlled({initial = null, onChange, ...props}: Omit<FieldInputProps<Row>, 'value' | 'onChange'> & {initial?: string | null; onChange?: (value: unknown) => void}) {
  const [value, setValue] = useState<unknown>(initial)
  return (
    <FieldInput
      {...props}
      value={value}
      onChange={next => {
        setValue(next)
        onChange?.(next)
      }}
    />
  )
}

const BERLIN = {providers: {timeZone: 'Europe/Berlin'}}

afterEach(() => {
  vi.useRealTimers()
})

describe('FieldInput of a datetime field', () => {
  it('edits day and time in the user zone and commits each change', async () => {
    const onChange = vi.fn()
    const onCommit = vi.fn()
    const {user} = renderWithUi(<Controlled field={starts} aria-label="Starts" initial="2026-05-20T14:30:00Z" onChange={onChange} onCommit={onCommit} />, BERLIN)
    const time = screen.getByRole('textbox', {name: 'Starts, Time'})
    expect(time).toHaveValue('16:30')
    await user.clear(time)
    await user.type(time, '17:45{Enter}')
    expect(onChange).toHaveBeenLastCalledWith('2026-05-20T15:45:00Z')
    expect(onCommit).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', {name: 'Starts May 20, 2026'}))
    await user.click(await screen.findByRole('button', {name: /Thursday, 21 May 2026/}))
    expect(onChange).toHaveBeenLastCalledWith('2026-05-21T15:45:00Z')
    expect(onCommit).toHaveBeenCalledTimes(2)
  })

  it('shows the field in its own zone before the user zone', () => {
    renderWithUi(<Controlled field={startsNy} aria-label="Starts (NY)" initial="2026-05-20T14:30:00Z" />, BERLIN)
    expect(screen.getByRole('textbox', {name: 'Starts (NY), Time'})).toHaveValue('10:30')
  })

  it('takes its label from a FormField', () => {
    renderWithUi(
      <FormField label="Begins">
        <Controlled field={starts} initial="2026-05-20T14:30:00Z" />
      </FormField>,
      BERLIN,
    )
    expect(screen.getByRole('button', {name: 'Begins'})).toHaveTextContent('May 20, 2026')
  })

  it('stands as one chip that opens day and time, and sets now and clears from the footer of its popover', async () => {
    vi.useFakeTimers({toFake: ['Date']})
    vi.setSystemTime(new Date('2026-05-19T07:05:42Z'))
    const onChange = vi.fn()
    const onCommit = vi.fn()
    const {user} = renderWithUi(
      <Controlled field={starts} appearance="chip" initial="2026-05-20T14:30:00Z" actions={['now', 'clear']} onChange={onChange} onCommit={onCommit} />,
      BERLIN,
    )
    await user.click(screen.getByRole('button', {name: 'Starts: 05/20/2026, 04:30 PM'}))
    const popover = await screen.findByRole('dialog', {name: 'Starts'})
    expect(within(popover).getByRole('button', {name: 'Starts May 20, 2026'})).toBeInTheDocument()
    expect(within(popover).getByRole('textbox', {name: 'Starts, Time'})).toHaveValue('16:30')
    const footer = popover.querySelector('[data-slot="picker-footer"]') as HTMLElement
    await user.click(within(footer).getAllByRole('button', {name: 'Now'})[0]!)
    expect(onChange).toHaveBeenLastCalledWith('2026-05-19T07:05:00Z')
    expect(onCommit).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', {name: /^Starts: /}))
    const reopened = await screen.findByRole('dialog', {name: 'Starts'})
    await user.click(within(reopened.querySelector('[data-slot="picker-footer"]') as HTMLElement).getAllByRole('button', {name: 'Clear'})[0]!)
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(screen.getByRole('button', {name: 'Starts'})).toHaveTextContent('Starts')
  })

  it('hands the focus of its element to the day, not to the time', () => {
    let element: HTMLDivElement | null = null
    renderWithUi(
      <FieldInput
        ref={node => {
          element = node
        }}
        field={starts}
        value="2026-05-20T14:30:00Z"
        onChange={() => {}}
        aria-label="Starts"
      />,
      BERLIN,
    )
    act(() => element?.focus())
    expect(screen.getByRole('button', {name: 'Starts May 20, 2026'})).toHaveFocus()
  })

  it('starts at the day when a quiet record field opens and when the form focuses an open one', async () => {
    function Harness() {
      const form = useRecordForm<Row, {starts: string | null; ends: string | null}>({
        fields: [
          {...starts, editable: true},
          {id: 'ends', label: 'Ends', type: 'datetime', editable: true},
        ],
        record: {starts: '2026-05-20T14:30:00Z', ends: '2026-05-20T16:30:00Z'},
        save: {mode: 'field', saveField: vi.fn()},
      })
      return (
        <Form form={form} aria-label="Event">
          <RecordField name="starts" />
          <RecordField name="ends" presentation="control" />
          <button type="button" onClick={() => form.focusField('ends')}>
            Go to the end
          </button>
        </Form>
      )
    }
    const {user} = renderWithUi(<Harness />, BERLIN)
    await user.click(screen.getByRole('button', {name: /^Edit Starts/}))
    await waitFor(() => expect(screen.getByRole('button', {name: /^Starts/})).toHaveFocus())
    await user.click(screen.getByRole('button', {name: 'Go to the end'}))
    await waitFor(() => expect(screen.getByRole('button', {name: 'Ends'})).toHaveFocus())
  })
})
