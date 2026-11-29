import {createRef, useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {DurationField} from './DurationField'

type Props = Partial<React.ComponentProps<typeof DurationField>>

function Harness({initial = null, onChange, ...rest}: Props & {initial?: number | null}) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <DurationField
      aria-label="field"
      {...rest}
      value={value}
      onChange={next => {
        setValue(next)
        onChange?.(next)
      }}
    />
  )
}

const field = () => screen.getByLabelText('field') as HTMLInputElement
const germanProvider = ({children}: {children: React.ReactNode}) => (
  <UiI18nProvider locale="de-DE" messages={de.messages}>
    {children}
  </UiI18nProvider>
)

describe('DurationField', () => {
  it('opens a keypad with a colon', () => {
    render(<Harness initial={90} />)
    expect(field()).toHaveAttribute('inputmode', 'text')
  })

  it('treats NaN as no value', () => {
    render(<DurationField aria-label="field" value={Number.NaN} onChange={() => {}} />)
    expect(field().value).toBe('')
  })

  it('follows an external value change while focused and untouched, and does not commit it on blur', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const {rerender} = render(<DurationField aria-label="field" value={null} onChange={onChange} />)
    await user.click(field())
    rerender(<DurationField aria-label="field" value={90} onChange={onChange} />)
    expect(field().value).toBe('1:30')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('reports a duration once when the parent keeps the old value (Enter, then blur)', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DurationField aria-label="field" value={null} onChange={onChange} />)
    await user.type(field(), '1:30{Enter}')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(90)
  })

  it('marks decimal hours in the notation of the other locale invalid', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DurationField aria-label="field" value={null} onChange={onChange} />, {wrapper: germanProvider})
    await user.type(field(), '1.5')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
    expect(field()).toHaveAttribute('aria-invalid', 'true')
  })

  it('shows minutes as h:mm', () => {
    render(<Harness initial={90} />)
    expect(field().value).toBe('1:30')
  })

  it('has the placeholder from the labels', () => {
    render(<Harness />)
    expect(field()).toHaveAttribute('placeholder', 'h:mm')
  })

  it('tells an empty field from zero: the placeholder h:mm muted, the value 0:00, both from the start', () => {
    const {unmount} = render(<Harness />)
    expect(field().value).toBe('')
    expect(field()).toHaveAttribute('placeholder', 'h:mm')
    expect(field()).toHaveClass('placeholder:text-left')
    expect(field()).not.toHaveClass('text-right')
    unmount()
    render(<Harness initial={0} />)
    expect(field().value).toBe('0:00')
    expect(field().value).not.toBe(field().placeholder)
  })

  it('keeps the placeholder start next to a class of the caller', () => {
    render(<Harness className="w-24" />)
    expect(field()).toHaveClass('placeholder:text-left', 'w-24')
  })

  it('has the German placeholder h:mm', () => {
    render(<Harness />, {wrapper: germanProvider})
    expect(field()).toHaveAttribute('placeholder', 'h:mm')
  })

  it.each([
    ['1:30', 90],
    ['1h 30m', 90],
    ['90m', 90],
    ['2h', 120],
    ['1.5', 90],
  ])('parses "%s" in en-US', async (text, minutes) => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await user.type(field(), text)
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(minutes)
  })

  it('parses decimal hours in de-DE', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />, {wrapper: germanProvider})
    await user.type(field(), '1,5')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(90)
    expect(field().value).toBe('1:30')
  })

  it('re-formats after blur', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.type(field(), '90m')
    await user.tab()
    expect(field().value).toBe('1:30')
  })

  it('shows decimal hours with a trailing h', () => {
    render(<Harness initial={90} display="decimal" />)
    expect(field().value).toBe('1.50')
    expect(screen.getByText('h')).toBeInTheDocument()
  })

  it('edits a duration shown with units as hours and minutes', () => {
    render(<Harness initial={90} display="units" />)
    expect(field().value).toBe('1:30')
  })

  it('shows decimal hours in de-DE notation', () => {
    render(<Harness initial={90} display="decimal" />, {wrapper: germanProvider})
    expect(field().value).toBe('1,50')
  })

  it('commits null for empty text', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={30} onChange={onChange} />)
    await user.clear(field())
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(null)
  })

  it('marks unparsable text invalid without onChange', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={30} onChange={onChange} />)
    await user.clear(field())
    await user.type(field(), '1:75')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
    expect(field()).toHaveAttribute('aria-invalid', 'true')
    expect(field().value).toBe('1:75')
  })

  it('restores the committed value on Escape', async () => {
    const user = userEvent.setup()
    render(<Harness initial={30} />)
    await user.clear(field())
    await user.type(field(), '5:00{Escape}')
    expect(field().value).toBe('0:30')
  })

  it('clamps to min and max', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness min={15} max={480} onChange={onChange} />)
    await user.type(field(), '12:00')
    await user.tab()
    expect(onChange).toHaveBeenLastCalledWith(480)
    await user.clear(field())
    await user.type(field(), '0:05')
    await user.tab()
    expect(onChange).toHaveBeenLastCalledWith(15)
  })

  it('follows an external value change while not focused', () => {
    const {rerender} = render(<DurationField aria-label="field" value={30} onChange={() => {}} />)
    rerender(<DurationField aria-label="field" value={125} onChange={() => {}} />)
    expect(field().value).toBe('2:05')
  })

  it('does not change a disabled or read-only field', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const {rerender} = render(<Harness initial={30} disabled onChange={onChange} />)
    expect(field()).toBeDisabled()
    rerender(<Harness initial={30} readOnly onChange={onChange} />)
    await user.click(field())
    await user.keyboard('9')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('forwards the ref to the input', () => {
    const ref = createRef<HTMLInputElement>()
    render(<DurationField ref={ref} value={30} onChange={() => {}} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })
})
