import {createRef, useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {NumberField} from './NumberField'

type Props = Partial<React.ComponentProps<typeof NumberField>>

function Harness({initial = null, onChange, ...rest}: Props & {initial?: number | null}) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <NumberField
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

describe('NumberField', () => {
  it('formats the value in the locale of the provider', () => {
    render(<Harness initial={1234.5} decimals={2} />)
    expect(field().value).toBe('1,234.50')
  })

  it('formats in de-DE', () => {
    render(<Harness initial={1234.5} decimals={2} />, {wrapper: germanProvider})
    expect(field().value).toBe('1.234,50')
  })

  it('parses en-US text on blur, reports the number and re-formats', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness decimals={2} onChange={onChange} />)
    await user.type(field(), '1,234.5')
    expect(onChange).not.toHaveBeenCalled()
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(1234.5)
    expect(field().value).toBe('1,234.50')
  })

  it('parses de-DE text', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness decimals={2} onChange={onChange} />, {wrapper: germanProvider})
    await user.type(field(), '1.234,5')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(1234.5)
    expect(field().value).toBe('1.234,50')
  })

  it('commits on Enter', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await user.type(field(), '7{Enter}')
    expect(onChange).toHaveBeenCalledExactlyOnceWith(7)
  })

  it('does not call onChange when the number did not change', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={5} onChange={onChange} />)
    await user.click(field())
    await user.tab()
    await user.click(field())
    await user.clear(field())
    await user.type(field(), '5.00')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('commits null for empty text', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={5} onChange={onChange} />)
    await user.clear(field())
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(null)
    expect(field().value).toBe('')
  })

  it('keeps unparsable text, marks the field invalid and does not call onChange', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={5} onChange={onChange} />)
    await user.clear(field())
    await user.type(field(), 'abc')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
    expect(field().value).toBe('abc')
    expect(field()).toHaveAttribute('aria-invalid', 'true')
    expect(field()).toHaveAttribute('data-invalid')
  })

  it('clears the invalid state once the text is valid again', async () => {
    const user = userEvent.setup()
    render(<Harness initial={5} />)
    await user.clear(field())
    await user.type(field(), 'abc')
    await user.tab()
    await user.clear(field())
    await user.type(field(), '8')
    await user.tab()
    expect(field()).not.toHaveAttribute('aria-invalid')
    expect(field().value).toBe('8')
  })

  it('shows the invalid state when forced from outside', () => {
    render(<Harness initial={5} invalid />)
    expect(field()).toHaveAttribute('aria-invalid', 'true')
    expect(field()).toHaveAttribute('data-invalid')
  })

  it('restores the last committed value on Escape', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={5} onChange={onChange} />)
    await user.clear(field())
    await user.type(field(), '99{Escape}')
    expect(field().value).toBe('5')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('clamps a committed value to min and max', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness min={0} max={10} onChange={onChange} />)
    await user.type(field(), '50')
    await user.tab()
    expect(onChange).toHaveBeenLastCalledWith(10)
    expect(field().value).toBe('10')
    await user.clear(field())
    await user.type(field(), '-4')
    await user.tab()
    expect(onChange).toHaveBeenLastCalledWith(0)
  })

  it('rounds a committed value to decimals', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness decimals={1} onChange={onChange} />)
    await user.type(field(), '1.26')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(1.3)
  })

  it('steps with ArrowUp and ArrowDown, default step 1', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={5} onChange={onChange} />)
    await user.click(field())
    await user.keyboard('{ArrowUp}')
    expect(onChange).toHaveBeenLastCalledWith(6)
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(onChange).toHaveBeenLastCalledWith(4)
    expect(field().value).toBe('4')
  })

  it('steps by the given step without float noise and respects the bounds', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={0.1} step={0.2} max={0.4} onChange={onChange} />)
    await user.click(field())
    await user.keyboard('{ArrowUp}')
    expect(onChange).toHaveBeenLastCalledWith(0.3)
    await user.keyboard('{ArrowUp}')
    expect(onChange).toHaveBeenLastCalledWith(0.4)
  })

  it('shows the unit as trailing text', () => {
    render(<Harness initial={3} unit="pcs" />)
    expect(screen.getByText('pcs')).toBeInTheDocument()
  })

  it('reads from the start, as every single field does, with tabular numbers', () => {
    render(<Harness initial={3} />)
    expect(field().className).not.toContain('text-right')
    expect(field().className).toContain('tabular-nums')
    expect(field()).toHaveAttribute('inputmode', 'decimal')
  })

  it('follows an external value change while not focused', () => {
    const {rerender} = render(<NumberField aria-label="field" value={1} onChange={() => {}} />)
    expect(field().value).toBe('1')
    rerender(<NumberField aria-label="field" value={2500} onChange={() => {}} />)
    expect(field().value).toBe('2,500')
  })

  it('treats NaN as no value', () => {
    render(<NumberField aria-label="field" value={Number.NaN} onChange={() => {}} />)
    expect(field().value).toBe('')
  })

  it('follows an external value change while focused and untouched, and does not commit it on blur', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const {rerender} = render(<NumberField aria-label="field" value={null} onChange={onChange} />)
    await user.click(field())
    rerender(<NumberField aria-label="field" value={2500} onChange={onChange} />)
    expect(field().value).toBe('2,500')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
    expect(field().value).toBe('2,500')
  })

  it('keeps typed text when the value changes from outside', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const {rerender} = render(<NumberField aria-label="field" value={1} onChange={onChange} />)
    await user.click(field())
    await user.keyboard('7')
    rerender(<NumberField aria-label="field" value={2} onChange={onChange} />)
    expect(field().value).toBe('17')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(17)
  })

  it('reports a number once when the parent keeps the old value (Enter, then blur)', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<NumberField aria-label="field" value={1} onChange={onChange} />)
    await user.click(field())
    await user.clear(field())
    await user.type(field(), '5{Enter}')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(5)
  })

  it('rounds negative values half away from zero', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<NumberField aria-label="field" value={null} decimals={2} onChange={onChange} />)
    await user.type(field(), '-2.345')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(-2.35)
  })

  it('marks a wrongly grouped number invalid instead of reading it', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<NumberField aria-label="field" value={null} onChange={onChange} />, {wrapper: germanProvider})
    await user.type(field(), '1.5')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
    expect(field()).toHaveAttribute('aria-invalid', 'true')
  })

  it('does not change a disabled field', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={5} disabled onChange={onChange} />)
    expect(field()).toBeDisabled()
    await user.type(field(), '9')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not change a read-only field, not even with the arrow keys', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={5} readOnly onChange={onChange} />)
    await user.click(field())
    await user.keyboard('9{ArrowUp}')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
    expect(field().value).toBe('5')
  })

  it('forwards the ref to the input', () => {
    const ref = createRef<HTMLInputElement>()
    render(<NumberField ref={ref} value={1} onChange={() => {}} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })
})
