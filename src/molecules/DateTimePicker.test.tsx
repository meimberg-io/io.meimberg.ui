import {useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {DateTimePicker, type DateTimePickerProps} from './DateTimePicker'

function Harness({initial = null, onChange, ...rest}: Partial<DateTimePickerProps> & {initial?: string | null}) {
  const [value, setValue] = useState<string | null>(initial)
  return (
    <DateTimePicker
      aria-label="Starts"
      timeZone="Europe/Berlin"
      {...rest}
      value={value}
      onChange={next => {
        setValue(next)
        onChange?.(next)
      }}
    />
  )
}

const dayTrigger = () => screen.getByRole('button', {name: /^Starts/})
const timeInput = () => screen.getByRole('textbox', {name: 'Starts, Time'}) as HTMLInputElement

describe('DateTimePicker', () => {
  it('shows the day and the time of the instant in its zone', () => {
    render(<Harness initial="2026-05-20T22:30:00Z" />)
    expect(dayTrigger()).toHaveTextContent('May 21, 2026')
    expect(timeInput().value).toBe('00:30')
    expect(screen.getByRole('group', {name: 'Starts'})).toBeInTheDocument()
  })

  it('shows the same instant in another zone on another day', () => {
    render(<Harness initial="2026-05-20T22:30:00Z" timeZone="America/New_York" />)
    expect(dayTrigger()).toHaveTextContent('May 20, 2026')
    expect(timeInput().value).toBe('18:30')
  })

  it('reads the zone of UiI18nProvider without its own', () => {
    render(
      <UiI18nProvider timeZone="Asia/Tokyo">
        <Harness initial="2026-05-20T22:30:00Z" timeZone={undefined} />
      </UiI18nProvider>,
    )
    expect(timeInput().value).toBe('07:30')
  })

  it('keeps the time when the day changes and reports the instant once', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial="2026-05-20T14:30:00Z" onChange={onChange} />)
    await user.click(dayTrigger())
    await user.click(await screen.findByRole('button', {name: /Friday, 22 May 2026/}))
    expect(onChange).toHaveBeenCalledExactlyOnceWith('2026-05-22T14:30:00Z')
    expect(timeInput().value).toBe('16:30')
  })

  it('keeps the day when the time changes, in summer and in winter time', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const {unmount} = render(<Harness initial="2026-05-20T14:30:00Z" onChange={onChange} />)
    await user.clear(timeInput())
    await user.type(timeInput(), '9:15{Enter}')
    expect(onChange).toHaveBeenLastCalledWith('2026-05-20T07:15:00Z')
    unmount()
    onChange.mockClear()
    render(<Harness initial="2026-01-20T14:30:00Z" onChange={onChange} />)
    await user.clear(timeInput())
    await user.type(timeInput(), '9:15{Enter}')
    expect(onChange).toHaveBeenLastCalledWith('2026-01-20T08:15:00Z')
  })

  it('gives a day without a time the default time, and a time without a day today', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const {unmount} = render(<Harness onChange={onChange} referenceDate={new Date(2026, 4, 12)} defaultTime="09:00" />)
    expect(timeInput().value).toBe('')
    await user.click(dayTrigger())
    await user.click(await screen.findByRole('button', {name: /Thursday, 14 May 2026/}))
    expect(onChange).toHaveBeenLastCalledWith('2026-05-14T07:00:00Z')
    unmount()
    onChange.mockClear()
    render(<Harness onChange={onChange} referenceDate={new Date(2026, 4, 12)} />)
    await user.type(timeInput(), '18:00')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith('2026-05-12T16:00:00Z')
  })

  it('clears the value with the day', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial="2026-05-20T14:30:00Z" allowClear onChange={onChange} />)
    await user.click(screen.getByRole('button', {name: 'Clear date'}))
    expect(onChange).toHaveBeenCalledExactlyOnceWith(null)
    expect(timeInput().value).toBe('')
  })

  it('renders a footer below the calendar that can close it', async () => {
    const user = userEvent.setup()
    render(<Harness initial="2026-05-20T14:30:00Z" footer={close => <button onClick={close}>Done</button>} />)
    await user.click(dayTrigger())
    await user.click(await screen.findByRole('button', {name: 'Done'}))
    expect(screen.queryByRole('button', {name: 'Done'})).not.toBeInTheDocument()
  })

  it('passes size, disabled and invalid to both controls', () => {
    render(<Harness initial="2026-05-20T14:30:00Z" size="md" disabled aria-invalid />)
    expect(dayTrigger()).toBeDisabled()
    expect(dayTrigger()).toHaveAttribute('aria-invalid', 'true')
    expect(timeInput()).toBeDisabled()
    expect(timeInput()).toHaveAttribute('aria-invalid', 'true')
    expect(timeInput()).toHaveClass('h-7.5')
  })

  it('names the time in German', () => {
    render(
      <UiI18nProvider locale="de-DE" messages={de.messages}>
        <DateTimePicker value="2026-05-20T14:30:00Z" timeZone="Europe/Berlin" onChange={() => {}} />
      </UiI18nProvider>,
    )
    expect(screen.getByRole('textbox', {name: 'Uhrzeit'})).toHaveValue('16:30')
    expect(screen.getByRole('button', {name: /20\. Mai 2026/})).toBeInTheDocument()
  })

  it('names the clear control of its day by its own label, German by default from the messages', async () => {
    const onChange = vi.fn()
    const {rerender} = render(<DateTimePicker value="2026-05-20T14:30:00Z" timeZone="UTC" allowClear onChange={onChange} labels={{clear: 'Clear'}} />)
    await userEvent.setup().click(screen.getByRole('button', {name: 'Clear'}))
    expect(onChange).toHaveBeenCalledWith(null)
    rerender(
      <UiI18nProvider messages={de.messages}>
        <DateTimePicker value="2026-05-20T14:30:00Z" timeZone="UTC" allowClear onChange={onChange} />
      </UiI18nProvider>,
    )
    expect(screen.getByRole('button', {name: 'Datum löschen'})).toBeInTheDocument()
  })
})
