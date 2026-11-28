import {createRef, useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {PercentField} from './PercentField'

type Props = Partial<React.ComponentProps<typeof PercentField>>

function Harness({initial = null, onChange, ...rest}: Props & {initial?: number | null}) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <PercentField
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

describe('PercentField', () => {
  it('shows a fraction as percent with a trailing %', () => {
    render(<Harness initial={0.25} />)
    expect(field().value).toBe('25')
    expect(screen.getByText('%')).toBeInTheDocument()
  })

  it('shows the value as is with basis="percent"', () => {
    render(<Harness initial={25} basis="percent" />)
    expect(field().value).toBe('25')
  })

  it('commits a fraction on blur', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await user.type(field(), '7')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(0.07)
    expect(field().value).toBe('7')
  })

  it('commits a percent number with basis="percent"', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness basis="percent" onChange={onChange} />)
    await user.type(field(), '7')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(7)
  })

  it('honours decimals in en-US and de-DE', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const {unmount} = render(<Harness decimals={1} onChange={onChange} />)
    await user.type(field(), '12.5')
    await user.tab()
    expect(onChange).toHaveBeenLastCalledWith(0.125)
    expect(field().value).toBe('12.5')
    unmount()
    render(<Harness decimals={1} onChange={onChange} />, {wrapper: germanProvider})
    await user.type(field(), '12,5')
    await user.tab()
    expect(onChange).toHaveBeenLastCalledWith(0.125)
    expect(field().value).toBe('12,5')
  })

  it('commits null for empty text', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={0.5} onChange={onChange} />)
    await user.clear(field())
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(null)
  })

  it('marks unparsable text invalid without onChange', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={0.5} onChange={onChange} />)
    await user.clear(field())
    await user.type(field(), 'half')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
    expect(field()).toHaveAttribute('aria-invalid', 'true')
    expect(field()).toHaveAttribute('data-invalid')
  })

  it('restores the committed value on Escape', async () => {
    const user = userEvent.setup()
    render(<Harness initial={0.5} />)
    await user.clear(field())
    await user.type(field(), '12{Escape}')
    expect(field().value).toBe('50')
  })

  it('clamps to min and max in the value unit', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness min={0} max={1} onChange={onChange} />)
    await user.type(field(), '150')
    await user.tab()
    expect(onChange).toHaveBeenLastCalledWith(1)
    expect(field().value).toBe('100')
  })

  it('follows an external value change while not focused', () => {
    const {rerender} = render(<PercentField aria-label="field" value={0.1} onChange={() => {}} />)
    rerender(<PercentField aria-label="field" value={0.4} onChange={() => {}} />)
    expect(field().value).toBe('40')
  })

  it('does not change a disabled or read-only field', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const {rerender} = render(<Harness initial={0.5} disabled onChange={onChange} />)
    expect(field()).toBeDisabled()
    rerender(<Harness initial={0.5} readOnly onChange={onChange} />)
    await user.click(field())
    await user.keyboard('9')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('forwards the ref to the input', () => {
    const ref = createRef<HTMLInputElement>()
    render(<PercentField ref={ref} value={0.1} onChange={() => {}} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })
})
