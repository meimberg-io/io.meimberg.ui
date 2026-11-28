import {createRef, useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {CurrencyField} from './CurrencyField'

type Props = Partial<React.ComponentProps<typeof CurrencyField>>

function Harness({initial = null, onChange, currency = 'EUR', ...rest}: Props & {initial?: number | null}) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <CurrencyField
      aria-label="field"
      currency={currency}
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

describe('CurrencyField', () => {
  it('shows the plain number with the symbol as an adornment', () => {
    render(<Harness initial={1234.5} currency="EUR" />)
    expect(field().value).toBe('1,234.50')
    expect(screen.getByText('€')).toBeInTheDocument()
  })

  it('formats in de-DE', () => {
    render(<Harness initial={1234.5} currency="EUR" />, {wrapper: germanProvider})
    expect(field().value).toBe('1.234,50')
  })

  it('parses and rounds to the default two decimals', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness currency="USD" onChange={onChange} />)
    await user.type(field(), '12.345')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(12.35)
    expect(field().value).toBe('12.35')
    expect(screen.getByText('$')).toBeInTheDocument()
  })

  it('honours decimals', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness currency="JPY" decimals={0} onChange={onChange} />)
    await user.type(field(), '1234.6')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(1235)
  })

  it('parses de-DE text', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness currency="EUR" onChange={onChange} />, {wrapper: germanProvider})
    await user.type(field(), '1.234,5')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(1234.5)
    expect(field().value).toBe('1.234,50')
  })

  it('commits null for empty text', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={3} currency="EUR" onChange={onChange} />)
    await user.clear(field())
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(null)
  })

  it('marks unparsable text invalid without onChange', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={3} currency="EUR" onChange={onChange} />)
    await user.clear(field())
    await user.type(field(), '12x')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
    expect(field()).toHaveAttribute('aria-invalid', 'true')
    expect(field().value).toBe('12x')
  })

  it('restores the committed value on Escape', async () => {
    const user = userEvent.setup()
    render(<Harness initial={3} currency="EUR" />)
    await user.clear(field())
    await user.type(field(), '77{Escape}')
    expect(field().value).toBe('3.00')
  })

  it('clamps to min and max', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness currency="EUR" min={0} max={100} onChange={onChange} />)
    await user.type(field(), '250')
    await user.tab()
    expect(onChange).toHaveBeenLastCalledWith(100)
  })

  it('follows an external value change while not focused', () => {
    const {rerender} = render(<CurrencyField aria-label="field" currency="EUR" value={1} onChange={() => {}} />)
    rerender(<CurrencyField aria-label="field" currency="EUR" value={20} onChange={() => {}} />)
    expect(field().value).toBe('20.00')
  })

  it('does not change a disabled or read-only field', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const {rerender} = render(<Harness initial={5} currency="EUR" disabled onChange={onChange} />)
    expect(field()).toBeDisabled()
    rerender(<Harness initial={5} currency="EUR" readOnly onChange={onChange} />)
    await user.click(field())
    await user.keyboard('9')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('forwards the ref to the input', () => {
    const ref = createRef<HTMLInputElement>()
    render(<CurrencyField ref={ref} currency="EUR" value={1} onChange={() => {}} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })
})
