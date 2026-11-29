import {fireEvent, render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {de} from '../i18n/de'
import {renderWithUi} from '../testing'
import {SliderField, type SliderFieldProps} from './SliderField'

function Controlled({initial = null, onChange, ...props}: Partial<SliderFieldProps> & {initial?: number | null}) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <SliderField
      aria-label="Progress"
      formatValue={value => `${value} %`}
      {...props}
      value={value}
      onChange={next => {
        setValue(next)
        onChange?.(next)
      }}
    />
  )
}

describe('SliderField', () => {
  it('is a slider named on its thumb, with bounds, value and the value as words', () => {
    render(<Controlled initial={40} min={10} max={90} id="progress" />)
    const slider = screen.getByRole('slider', {name: 'Progress'})
    expect(slider).toHaveAttribute('id', 'progress')
    expect(slider).toHaveAttribute('aria-valuemin', '10')
    expect(slider).toHaveAttribute('aria-valuemax', '90')
    expect(slider).toHaveAttribute('aria-valuenow', '40')
    expect(slider).toHaveAttribute('aria-valuetext', '40 %')
    expect(document.querySelector('[data-slot="slider-value"]')).toHaveTextContent('40 %')
  })

  it('moves by step on the arrow keys and to the ends on Home and End, without a commit', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const onCommit = vi.fn()
    render(<Controlled initial={40} step={5} onChange={onChange} onCommit={onCommit} />)
    screen.getByRole('slider').focus()
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith(45)
    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(onChange).toHaveBeenLastCalledWith(35)
    await user.keyboard('{End}')
    expect(onChange).toHaveBeenLastCalledWith(100)
    await user.keyboard('{Home}')
    expect(onChange).toHaveBeenLastCalledWith(0)
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', '0 %')
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('commits when the pointer lets go of the thumb after moving it', () => {
    const onCommit = vi.fn()
    render(<Controlled initial={40} onCommit={onCommit} />)
    const root = document.querySelector<HTMLElement>('[data-slot="slider-field"] > span')!
    root.getBoundingClientRect = () => ({left: 0, right: 100, width: 100, top: 0, bottom: 10, height: 10, x: 0, y: 0, toJSON: () => ({})})
    root.setPointerCapture = () => {}
    root.releasePointerCapture = () => {}
    root.hasPointerCapture = () => true
    fireEvent.pointerDown(root, {clientX: 70, pointerId: 1, button: 0})
    fireEvent.pointerUp(root, {clientX: 70, pointerId: 1})
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '70')
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('says there is no value while it holds none', () => {
    renderWithUi(<Controlled />, {messages: de.messages})
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'Kein Wert')
    expect(document.querySelector('[data-slot="slider-value"]')).toHaveTextContent('–')
  })

  it('marks the thumb invalid and disables it', () => {
    render(<Controlled initial={20} invalid disabled />)
    const slider = screen.getByRole('slider')
    expect(slider).toHaveAttribute('aria-invalid', 'true')
    expect(slider).toHaveAttribute('data-disabled')
  })
})

describe('SliderField keys beyond one step', () => {
  it('moves ten steps on Page Up, Page Down and Shift with an arrow, within the bounds', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Controlled initial={50} step={2} onChange={onChange} />)
    screen.getByRole('slider').focus()
    await user.keyboard('{PageUp}')
    expect(onChange).toHaveBeenLastCalledWith(70)
    await user.keyboard('{Shift>}{ArrowLeft}{/Shift}')
    expect(onChange).toHaveBeenLastCalledWith(50)
    await user.keyboard('{PageDown}{PageDown}{PageDown}')
    expect(onChange).toHaveBeenLastCalledWith(0)
  })

  it('moves from min with the first key while it holds no value', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Controlled min={10} step={5} onChange={onChange} />)
    screen.getByRole('slider').focus()
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith(15)
  })

  it('snaps to the steps from min without floating point noise', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Controlled initial={0.3} min={0} max={1} step={0.1} onChange={onChange} />)
    screen.getByRole('slider').focus()
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith(0.4)
  })
})
