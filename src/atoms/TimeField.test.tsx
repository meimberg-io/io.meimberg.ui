import {createRef, useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {TimeField} from './TimeField'

type Props = Partial<React.ComponentProps<typeof TimeField>>

function Harness({initial = null, onChange, ...rest}: Props & {initial?: string | null}) {
  const [value, setValue] = useState<string | null>(initial)
  return (
    <TimeField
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

describe('TimeField', () => {
  it('opens a keypad with a colon', () => {
    render(<Harness initial="09:30" />)
    expect(field()).toHaveAttribute('inputmode', 'text')
  })

  it('accepts a comma as separator', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await user.type(field(), '9,30')
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith('09:30')
  })

  it('shows the value as HH:mm', () => {
    render(<Harness initial="09:30" />)
    expect(field().value).toBe('09:30')
  })

  it('has the placeholder from the labels', () => {
    render(<Harness />)
    expect(field()).toHaveAttribute('placeholder', 'hh:mm')
  })

  it('shows its placeholder and a time from the start', () => {
    render(<Harness />)
    expect(field().value).toBe('')
    expect(field()).toHaveClass('placeholder:text-left')
    expect(field()).not.toHaveClass('text-right')
  })

  it.each([
    ['9', '09:00'],
    ['930', '09:30'],
    ['0930', '09:30'],
    ['9:30', '09:30'],
    ['09:30', '09:30'],
    ['9.30', '09:30'],
    ['23:59', '23:59'],
    ['0', '00:00'],
  ])('accepts "%s" as %s', async (text, expected) => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await user.type(field(), text)
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(expected)
    expect(field().value).toBe(expected)
  })

  it.each(['25:00', '24', '12:60', '2460', '9:5', 'noon'])('rejects "%s"', async text => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial="08:00" onChange={onChange} />)
    await user.clear(field())
    await user.type(field(), text)
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
    expect(field()).toHaveAttribute('aria-invalid', 'true')
    expect(field()).toHaveAttribute('data-invalid')
    expect(field().value).toBe(text)
  })

  it('commits on Enter', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await user.type(field(), '1415{Enter}')
    expect(onChange).toHaveBeenCalledExactlyOnceWith('14:15')
  })

  it('commits null for empty text', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial="08:00" onChange={onChange} />)
    await user.clear(field())
    await user.tab()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(null)
  })

  it('restores the committed value on Escape', async () => {
    const user = userEvent.setup()
    render(<Harness initial="08:00" />)
    await user.clear(field())
    await user.type(field(), '1700{Escape}')
    expect(field().value).toBe('08:00')
  })

  it('clamps to min and max', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness min="08:00" max="18:00" onChange={onChange} />)
    await user.type(field(), '20')
    await user.tab()
    expect(onChange).toHaveBeenLastCalledWith('18:00')
    await user.clear(field())
    await user.type(field(), '6')
    await user.tab()
    expect(onChange).toHaveBeenLastCalledWith('08:00')
  })

  it('steps by 15 minutes with the arrow keys by default', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial="09:00" onChange={onChange} />)
    await user.click(field())
    await user.keyboard('{ArrowUp}')
    expect(onChange).toHaveBeenLastCalledWith('09:15')
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(onChange).toHaveBeenLastCalledWith('08:45')
    expect(field().value).toBe('08:45')
  })

  it('steps by the given minutes and stays within the day', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial="23:50" step={30} onChange={onChange} />)
    await user.click(field())
    await user.keyboard('{ArrowUp}')
    expect(onChange).toHaveBeenLastCalledWith('23:59')
    await user.keyboard('{ArrowDown}')
    expect(onChange).toHaveBeenLastCalledWith('23:29')
  })

  it('follows an external value change while not focused', () => {
    const {rerender} = render(<TimeField aria-label="field" value="08:00" onChange={() => {}} />)
    rerender(<TimeField aria-label="field" value="17:45" onChange={() => {}} />)
    expect(field().value).toBe('17:45')
  })

  it('does not change a disabled or read-only field', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const {rerender} = render(<Harness initial="08:00" disabled onChange={onChange} />)
    expect(field()).toBeDisabled()
    rerender(<Harness initial="08:00" readOnly onChange={onChange} />)
    await user.click(field())
    await user.keyboard('9{ArrowUp}')
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('shows the invalid state when forced from outside', () => {
    render(<Harness initial="08:00" invalid />)
    expect(field()).toHaveAttribute('aria-invalid', 'true')
  })

  it('forwards the ref to the input', () => {
    const ref = createRef<HTMLInputElement>()
    render(<TimeField ref={ref} value="08:00" onChange={() => {}} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })
})
