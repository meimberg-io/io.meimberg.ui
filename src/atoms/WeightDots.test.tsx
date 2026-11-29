import {fireEvent, render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {de} from '../i18n/de'
import {renderWithUi} from '../testing'
import {WeightDots} from './WeightDots'

function Rating({initial = null, max, onChange}: {initial?: number | null; max?: number; onChange?: (value: number, via: 'pointer' | 'keyboard') => void}) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <WeightDots
      value={value}
      max={max}
      aria-label="Weight"
      onChange={(next, via) => {
        setValue(next)
        onChange?.(next, via)
      }}
    />
  )
}

describe('WeightDots as a radio group', () => {
  it('is a radio group of `max` radios named by their value, 5 by default', () => {
    render(<WeightDots value={3} onChange={vi.fn()} />)
    expect(screen.getByRole('radiogroup', {name: 'Weight'})).toBeInTheDocument()
    const radios = screen.getAllByRole('radio')
    expect(radios).toHaveLength(5)
    expect(radios[0]).toHaveAccessibleName('1 of 5')
    expect(radios[4]).toHaveAccessibleName('5 of 5')
    expect(radios[2]).toHaveAttribute('aria-checked', 'true')
    expect(radios[0]).toHaveAttribute('aria-checked', 'false')
  })

  it('has one tab stop: the chosen radio, the first while there is none', () => {
    const {rerender} = render(<WeightDots value={3} onChange={vi.fn()} />)
    expect(screen.getAllByRole('radio').map(radio => radio.tabIndex)).toEqual([-1, -1, 0, -1, -1])
    rerender(<WeightDots value={null} onChange={vi.fn()} />)
    expect(screen.getAllByRole('radio').map(radio => radio.tabIndex)).toEqual([0, -1, -1, -1, -1])
    expect(screen.getAllByRole('radio').every(radio => radio.getAttribute('aria-checked') === 'false')).toBe(true)
  })

  it('chooses on a click and tells the pointer', () => {
    const onChange = vi.fn()
    render(<Rating initial={2} onChange={onChange} />)
    fireEvent.click(screen.getByRole('radio', {name: '4 of 5'}))
    expect(onChange).toHaveBeenCalledWith(4, 'pointer')
    expect(screen.getByRole('radio', {name: '4 of 5'})).toHaveAttribute('aria-checked', 'true')
  })

  it('moves and chooses with the arrow keys, Home and End, and keeps the focus on the chosen radio', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Rating initial={2} onChange={onChange} />)
    await user.tab()
    expect(screen.getByRole('radio', {name: '2 of 5'})).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith(3, 'keyboard')
    expect(screen.getByRole('radio', {name: '3 of 5'})).toHaveFocus()
    await user.keyboard('{ArrowDown}{ArrowLeft}')
    expect(onChange).toHaveBeenLastCalledWith(1, 'keyboard')
    await user.keyboard('{ArrowLeft}')
    expect(onChange).toHaveBeenCalledTimes(3)
    await user.keyboard('{End}')
    expect(onChange).toHaveBeenLastCalledWith(5, 'keyboard')
    await user.keyboard('{ArrowUp}')
    expect(onChange).toHaveBeenCalledTimes(4)
    await user.keyboard('{Home}')
    expect(onChange).toHaveBeenLastCalledWith(1, 'keyboard')
    expect(screen.getByRole('radio', {name: '1 of 5'})).toHaveFocus()
  })

  it('leaves the group with one Tab', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Rating initial={3} />
        <button type="button">After</button>
      </>,
    )
    await user.tab()
    await user.tab()
    expect(screen.getByRole('button', {name: 'After'})).toHaveFocus()
  })

  it('renders `max` dots', () => {
    const onChange = vi.fn()
    render(<WeightDots value={2} max={10} onChange={onChange} />)
    const radios = screen.getAllByRole('radio')
    expect(radios).toHaveLength(10)
    fireEvent.click(radios[7])
    expect(onChange).toHaveBeenCalledWith(8, 'pointer')
  })

  it('stops click propagation so parent rows do not toggle', () => {
    const onParent = vi.fn()
    const onChange = vi.fn()
    render(
      <div onClick={onParent}>
        <WeightDots value={2} onChange={onChange} />
      </div>,
    )
    fireEvent.click(screen.getAllByRole('radio')[3])
    expect(onChange).toHaveBeenCalledOnce()
    expect(onParent).not.toHaveBeenCalled()
  })

  it('disables its radios and marks the group', () => {
    render(<WeightDots value={2} onChange={vi.fn()} disabled invalid />)
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getAllByRole('radio').every(radio => radio.hasAttribute('disabled'))).toBe(true)
  })

  it('takes its name from aria-labelledby instead of the default', () => {
    render(
      <>
        <span id="label">Effort</span>
        <WeightDots value={2} onChange={vi.fn()} aria-labelledby="label" />
      </>,
    )
    expect(screen.getByRole('radiogroup', {name: 'Effort'})).not.toHaveAttribute('aria-label')
  })

  it('passes arbitrary HTML attributes to the group', () => {
    render(<WeightDots value={2} onChange={vi.fn()} id="weight" aria-describedby="hint" data-testid="weight" />)
    const group = screen.getByRole('radiogroup')
    expect(group).toHaveAttribute('id', 'weight')
    expect(group).toHaveAttribute('aria-describedby', 'hint')
    expect(screen.getByTestId('weight')).toBe(group)
  })
})

describe('WeightDots reading only', () => {
  it('is one image named by its value, not a group of disabled radios', () => {
    render(<WeightDots value={3} />)
    expect(screen.queryAllByRole('radio')).toHaveLength(0)
    expect(screen.getByRole('img', {name: '3 of 5'})).toBeInTheDocument()
  })

  it('reads only with readOnly even with onChange, and fills the dots up to the value', () => {
    const onChange = vi.fn()
    const {container} = render(<WeightDots value={2} onChange={onChange} readOnly />)
    expect(screen.getByRole('img', {name: '2 of 5'})).toBeInTheDocument()
    expect(container.querySelectorAll('[data-filled]')).toHaveLength(2)
    fireEvent.click(container.querySelectorAll('span')[4])
    expect(onChange).not.toHaveBeenCalled()
  })

  it('takes an own name', () => {
    render(<WeightDots value={4} aria-label="Weight 4 of 5" />)
    expect(screen.getByRole('img', {name: 'Weight 4 of 5'})).toBeInTheDocument()
  })

  it('reads in German with the German messages', () => {
    renderWithUi(<WeightDots value={3} onChange={vi.fn()} />, {messages: de.messages})
    expect(screen.getByRole('radiogroup', {name: 'Gewicht'})).toBeInTheDocument()
    expect(screen.getByRole('radio', {name: '3 von 5'})).toBeInTheDocument()
  })

  it('overrides labels via the labels prop', () => {
    render(<WeightDots value={2} labels={{value: '{value}/{max}'}} />)
    expect(screen.getByRole('img', {name: '2/5'})).toBeInTheDocument()
  })
})
