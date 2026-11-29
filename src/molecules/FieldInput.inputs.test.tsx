import {useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {act, screen, waitFor, within} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {defineFields, type FieldDefinition, type FieldReference} from '../lib/fields'
import type {FieldInputProps} from '../lib/record-components'
import {FieldInput} from './FieldInput'
import {FormField} from './FormField'

type Row = Record<string, unknown>

type Ticket = FieldReference & {status: 'open' | 'done'}

const TICKETS: Ticket[] = [
  {id: 't-1', label: 'T-1 Printer', status: 'open'},
  {id: 't-2', label: 'T-2 Toner', status: 'done'},
]

const statusMark = (reference: FieldReference) => (
  <span>
    <span data-testid={`mark-${reference.id}`}>{(reference as Ticket).status}</span> {reference.label}
  </span>
)

const fields = defineFields<Row>([
  {id: 'progress', label: 'Progress', type: 'percent', input: 'slider', step: 5},
  {id: 'load', label: 'Load', type: 'percent', basis: 'percent', input: 'slider', min: 0, max: 200, step: 10},
  {id: 'size', label: 'Size', type: 'number', input: 'slider', min: 1, max: 13, unit: 'pt'},
  {id: 'capped', label: 'Capped', type: 'number', min: 0, max: 10},
  {id: 'weight', label: 'Weight', type: 'number', input: 'rating', max: 4},
  {id: 'notes', label: 'Notes', type: 'text', multiline: 4},
  {id: 'followUp', label: 'Follow-up of', type: 'reference', options: TICKETS, renderOption: statusMark, renderValue: reference => <span data-testid="chosen">{reference.label} · {(reference as Ticket).status}</span>},
  {id: 'searched', label: 'Searched', type: 'reference', loadOptions: async () => TICKETS, renderOption: statusMark},
])

function fieldOf(id: string): FieldDefinition<Row> {
  const field = fields.find(candidate => candidate.id === id)
  if (!field) throw new Error(id)
  return field
}

function Controlled({
  field,
  initial = null,
  onChange,
  ...props
}: Omit<FieldInputProps<Row>, 'value' | 'onChange'> & {initial?: unknown; onChange?: (value: unknown) => void}) {
  const [value, setValue] = useState<unknown>(initial)
  return (
    <>
      <FieldInput
        field={field}
        aria-label={field.label}
        {...props}
        value={value}
        onChange={next => {
          setValue(next)
          onChange?.(next)
        }}
      />
      <button type="button">Outside</button>
    </>
  )
}

async function settle() {
  await act(async () => new Promise(resolve => setTimeout(resolve, 5)))
}

describe('FieldInput with input slider', () => {
  it('shows a percent field as a slider in percent as shown with the value beside it', () => {
    renderWithUi(<Controlled field={fieldOf('progress')} initial={0.25} />)
    const slider = screen.getByRole('slider', {name: 'Progress'})
    expect(slider).toHaveAttribute('aria-valuemin', '0')
    expect(slider).toHaveAttribute('aria-valuemax', '100')
    expect(slider).toHaveAttribute('aria-valuenow', '25')
    expect(slider).toHaveAttribute('aria-valuetext', '25%')
    expect(document.querySelector('[data-slot="slider-value"]')).toHaveTextContent('25%')
  })

  it('changes a fraction step by step under the arrow keys and commits on Enter and on leaving, not per key', async () => {
    const onChange = vi.fn()
    const onCommit = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('progress')} initial={0.25} onChange={onChange} onCommit={onCommit} />)
    act(() => screen.getByRole('slider').focus())
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith(0.35)
    expect(onCommit).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    expect(onCommit).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', {name: 'Outside'}))
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(1)
    act(() => screen.getByRole('slider').focus())
    await user.keyboard('{ArrowLeft}')
    await user.click(screen.getByRole('button', {name: 'Outside'}))
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith(0.3)
  })

  it('keeps a percent of basis percent and its own bounds', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('load')} initial={120} onChange={onChange} />)
    const slider = screen.getByRole('slider', {name: 'Load'})
    expect(slider).toHaveAttribute('aria-valuemax', '200')
    act(() => slider.focus())
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith(130)
  })

  it('shows a number with its unit and bounds', () => {
    renderWithUi(<Controlled field={fieldOf('size')} initial={11} />)
    const slider = screen.getByRole('slider', {name: 'Size'})
    expect(slider).toHaveAttribute('aria-valuemin', '1')
    expect(slider).toHaveAttribute('aria-valuemax', '13')
    expect(slider).toHaveAttribute('aria-valuetext', '11 pt')
  })

  it('is named by the label of the surrounding FormField and takes its focus', () => {
    let element: HTMLDivElement | null = null
    renderWithUi(
      <FormField label="Done so far">
        <FieldInput
          ref={node => {
            element = node
          }}
          field={fieldOf('progress')}
          value={0.5}
          onChange={() => {}}
        />
      </FormField>,
    )
    const slider = screen.getByRole('slider', {name: 'Done so far'})
    act(() => element?.focus())
    expect(slider).toHaveFocus()
  })

  it('opens as a chip in a popover; Enter commits and closes, Escape restores', async () => {
    const onChange = vi.fn()
    const onCommit = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('progress')} appearance="chip" initial={0.5} onChange={onChange} onCommit={onCommit} />)
    await user.click(screen.getByRole('button', {name: 'Progress: 50%'}))
    const slider = within(await screen.findByRole('dialog', {name: 'Progress'})).getByRole('slider', {name: 'Progress'})
    await waitFor(() => expect(slider).toHaveFocus())
    await user.keyboard('{ArrowRight}{Enter}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', {name: 'Progress: 55%'})).toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: 'Progress: 55%'}))
    await waitFor(() => expect(screen.getByRole('slider')).toHaveFocus())
    await user.keyboard('{ArrowRight}{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(onChange).toHaveBeenLastCalledWith(0.55)
    expect(onCommit).toHaveBeenCalledTimes(1)
  })
})

describe('FieldInput of a number with bounds', () => {
  it('keeps a typed number within min and max', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('capped')} onChange={onChange} />)
    await user.type(screen.getByRole('textbox', {name: 'Capped'}), '42')
    await user.tab()
    expect(onChange).toHaveBeenLastCalledWith(10)
  })
})

describe('FieldInput with input rating', () => {
  it('is a radio group of max dots with one tab stop', () => {
    renderWithUi(<Controlled field={fieldOf('weight')} initial={2} />)
    const group = screen.getByRole('radiogroup', {name: 'Weight'})
    const radios = within(group).getAllByRole('radio')
    expect(radios).toHaveLength(4)
    expect(radios.filter(radio => radio.tabIndex === 0)).toEqual([radios[1]])
  })

  it('commits a click at once, keys on Enter or on leaving', async () => {
    const onChange = vi.fn()
    const onCommit = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('weight')} initial={2} onChange={onChange} onCommit={onCommit} />)
    await user.click(screen.getByRole('radio', {name: '4 of 4'}))
    expect(onChange).toHaveBeenLastCalledWith(4)
    expect(onCommit).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', {name: 'Outside'}))
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(1)
    act(() => screen.getByRole('radio', {name: '4 of 4'}).focus())
    await user.keyboard('{ArrowLeft}')
    expect(onChange).toHaveBeenLastCalledWith(3)
    expect(onCommit).toHaveBeenCalledTimes(1)
    await user.keyboard('{Enter}')
    expect(onCommit).toHaveBeenCalledTimes(2)
    await user.keyboard('{Home}')
    await user.click(screen.getByRole('button', {name: 'Outside'}))
    await settle()
    expect(onChange).toHaveBeenLastCalledWith(1)
    expect(onCommit).toHaveBeenCalledTimes(3)
  })

  it('is named by the label of the surrounding FormField', () => {
    renderWithUi(
      <FormField label="Importance">
        <FieldInput field={fieldOf('weight')} value={3} onChange={() => {}} />
      </FormField>,
    )
    expect(screen.getByRole('radiogroup', {name: 'Importance'})).toBeInTheDocument()
  })

  it('chooses in the popover of a chip and closes', async () => {
    const onCommit = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('weight')} appearance="chip" initial={1} onCommit={onCommit} />)
    await user.click(screen.getByRole('button', {name: 'Weight: 1 of 4'}))
    await user.click(within(await screen.findByRole('dialog')).getByRole('radio', {name: '3 of 4'}))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', {name: 'Weight: 3 of 4'})).toBeInTheDocument()
  })
})

describe('FieldInput of a multiline text', () => {
  it('is a text area of the rows the field names', () => {
    renderWithUi(<Controlled field={fieldOf('notes')} initial="" />)
    const area = screen.getByRole('textbox', {name: 'Notes'})
    expect(area.tagName).toBe('TEXTAREA')
    expect(area).toHaveAttribute('rows', '4')
  })

  it('breaks the line on Enter and commits on Cmd+Enter, Ctrl+Enter and leaving', async () => {
    const onChange = vi.fn()
    const onCommit = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('notes')} initial="" onChange={onChange} onCommit={onCommit} />)
    await user.type(screen.getByRole('textbox', {name: 'Notes'}), 'one{Enter}two')
    expect(onChange).toHaveBeenLastCalledWith('one\ntwo')
    expect(onCommit).not.toHaveBeenCalled()
    await user.keyboard('{Meta>}{Enter}{/Meta}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(onChange).toHaveBeenLastCalledWith('one\ntwo')
    await user.keyboard('!{Control>}{Enter}{/Control}')
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(2))
    await user.keyboard('?')
    await user.click(screen.getByRole('button', {name: 'Outside'}))
    await settle()
    expect(onCommit).toHaveBeenCalledTimes(3)
    expect(onChange).toHaveBeenLastCalledWith('one\ntwo!?')
  })

  it('keeps Enter for the line in the popover of a chip and closes on Cmd+Enter', async () => {
    const onCommit = vi.fn()
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('notes')} appearance="chip" initial="" onCommit={onCommit} onChange={onChange} />)
    await user.click(screen.getByRole('button', {name: 'Notes'}))
    const area = within(await screen.findByRole('dialog')).getByRole('textbox', {name: 'Notes'})
    await user.type(area, 'a{Enter}b')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await user.keyboard('{Meta>}{Enter}{/Meta}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(onChange).toHaveBeenLastCalledWith('a\nb')
    expect(onCommit).toHaveBeenCalledTimes(1)
  })
})

describe('FieldInput of a reference with its own option and value', () => {
  it('renders each option and the chosen record with the app renderers, with the app properties', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled field={fieldOf('followUp')} initial={null} onChange={onChange} />)
    await user.click(screen.getByRole('combobox', {name: 'Follow-up of'}))
    expect(await screen.findByTestId('mark-t-1')).toHaveTextContent('open')
    expect(screen.getByTestId('mark-t-2')).toHaveTextContent('done')
    await user.click(screen.getByRole('option', {name: /T-2 Toner/}))
    expect(onChange).toHaveBeenLastCalledWith(TICKETS[1])
    expect(screen.getByTestId('chosen')).toHaveTextContent('T-2 Toner · done')
  })

  it('renders the records a search returned', async () => {
    const {user} = renderWithUi(<Controlled field={fieldOf('searched')} initial={null} />)
    await user.click(screen.getByRole('combobox', {name: 'Searched'}))
    expect(await screen.findByTestId('mark-t-2')).toHaveTextContent('done')
  })

  it('renders the chosen record in the chip form too', () => {
    renderWithUi(<Controlled field={fieldOf('followUp')} appearance="chip" initial={TICKETS[0]} />)
    expect(screen.getByTestId('chosen')).toHaveTextContent('T-1 Printer · open')
  })
})
