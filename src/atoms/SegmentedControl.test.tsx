import {fireEvent, render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {SegmentedControl, type SegmentedControlOption, type SegmentedControlSize} from './SegmentedControl'
import {Moon, Sun} from '../particles/icons'

type V = 'a' | 'b' | 'c'
const OPTIONS: ReadonlyArray<SegmentedControlOption<V>> = [
  {value: 'a', label: 'Alpha'},
  {value: 'b', label: 'Beta'},
  {value: 'c', label: 'Gamma'},
]

function Controlled({onChange, size}: {onChange?: (v: V) => void; size?: SegmentedControlSize}) {
  const [value, setValue] = useState<V>('a')
  return (
    <SegmentedControl
      value={value}
      options={OPTIONS}
      size={size}
      aria-label="Kind"
      onChange={v => { setValue(v); onChange?.(v) }}
    />
  )
}

describe('SegmentedControl', () => {
  it('renders a labelled radiogroup with radio segments', () => {
    render(<Controlled />)
    expect(screen.getByRole('radiogroup', {name: 'Kind'})).toBeTruthy()
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(screen.getByRole('radio', {name: 'Alpha'})).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', {name: 'Beta'})).toHaveAttribute('aria-checked', 'false')
  })

  it('uses a roving tabindex on the checked segment', () => {
    render(<Controlled />)
    expect(screen.getByRole('radio', {name: 'Alpha'})).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('radio', {name: 'Beta'})).toHaveAttribute('tabindex', '-1')
  })

  it('clicking a segment calls onChange', async () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)
    await userEvent.click(screen.getByRole('radio', {name: 'Gamma'}))
    expect(onChange).toHaveBeenCalledWith('c')
    expect(screen.getByRole('radio', {name: 'Gamma'})).toHaveAttribute('aria-checked', 'true')
  })

  it('does not call onChange when clicking the checked segment', async () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)
    await userEvent.click(screen.getByRole('radio', {name: 'Alpha'}))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('arrow keys move the selection and focus, wrapping around', async () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)
    const alpha = screen.getByRole('radio', {name: 'Alpha'})
    alpha.focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith('b')
    expect(screen.getByRole('radio', {name: 'Beta'})).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(onChange).toHaveBeenLastCalledWith('c')
    await userEvent.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith('a')
    await userEvent.keyboard('{ArrowLeft}')
    expect(onChange).toHaveBeenLastCalledWith('c')
    await userEvent.keyboard('{ArrowUp}')
    expect(onChange).toHaveBeenLastCalledWith('b')
  })

  it('Home/End jump to the first/last segment', async () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)
    screen.getByRole('radio', {name: 'Alpha'}).focus()
    await userEvent.keyboard('{End}')
    expect(onChange).toHaveBeenLastCalledWith('c')
    await userEvent.keyboard('{Home}')
    expect(onChange).toHaveBeenLastCalledWith('a')
  })

  it('disabled disables every segment and ignores keys', () => {
    const onChange = vi.fn()
    render(<SegmentedControl value="a" options={OPTIONS} onChange={onChange} disabled />)
    for (const radio of screen.getAllByRole('radio')) expect(radio).toBeDisabled()
    fireEvent.keyDown(screen.getByRole('radiogroup'), {key: 'ArrowRight'})
    expect(onChange).not.toHaveBeenCalled()
  })

  it('positions the thumb via --seg-count/--seg-index', () => {
    render(<SegmentedControl value="b" options={OPTIONS} onChange={() => {}} />)
    const group = screen.getByRole('radiogroup')
    expect(group.style.getPropertyValue('--seg-count')).toBe('3')
    expect(group.style.getPropertyValue('--seg-index')).toBe('1')
    expect(group.querySelector('[data-slot="thumb"]')).toBeTruthy()
  })

  it('maps sizes lg (default) → h-10, md → h-7.5 and sm → h-6.5', () => {
    const {rerender} = render(<SegmentedControl value="a" options={OPTIONS} onChange={() => {}} />)
    expect(screen.getByRole('radiogroup').className).toContain('h-10')
    rerender(<SegmentedControl value="a" options={OPTIONS} onChange={() => {}} size="md" />)
    expect(screen.getByRole('radiogroup').className).toContain('h-7.5')
    rerender(<SegmentedControl value="a" options={OPTIONS} onChange={() => {}} size="sm" />)
    expect(screen.getByRole('radiogroup').className).toContain('h-6.5')
  })

  it('icon-only options use ariaLabel as name and title', () => {
    const {container} = render(
      <SegmentedControl
        value="light"
        options={[{value: 'light', icon: Sun, ariaLabel: 'Light'}, {value: 'dark', icon: Moon, ariaLabel: 'Dark'}]}
        onChange={() => {}}
      />,
    )
    const light = screen.getByRole('radio', {name: 'Light'})
    expect(light).toHaveAttribute('title', 'Light')
    expect(container.querySelectorAll('svg')).toHaveLength(2)
  })

  it('shows a number as a Count after the label, and reads it with what it counts', () => {
    render(
      <SegmentedControl
        size="sm"
        value="a"
        options={[
          {value: 'a', label: 'Open', count: 23, countLabel: '23 rows'},
          {value: 'b', label: 'Done', count: 4},
        ]}
        onChange={() => {}}
      />,
    )
    const open = screen.getByRole('radio', {name: 'Open, 23 rows'})
    expect(open.querySelector('[data-slot="count"]')).toHaveTextContent('23')
    expect(open.querySelector('[data-slot="count"]')).toHaveAttribute('aria-hidden', 'true')
    // Without a text for it the number is read as it stands.
    expect(screen.getByRole('radio', {name: /^Done/})).toHaveTextContent('Done4')
  })

  it('gives the 26 px group the height and the look of the views above a list', () => {
    render(<SegmentedControl size="sm" value="a" options={OPTIONS} onChange={() => {}} />)
    expect(screen.getByRole('radiogroup')).toHaveClass('h-6.5', 'bg-surface-2', 'p-0.5')
    expect(screen.getByRole('radiogroup').querySelector('[data-slot="thumb"]')).toHaveClass('bg-card')
  })

  it('merges className', () => {
    render(<SegmentedControl value="a" options={OPTIONS} onChange={() => {}} className="w-64" />)
    expect(screen.getByRole('radiogroup').className).toContain('w-64')
  })

  it('look="field" draws the track as a field: field surface, hairline, the height of a field', () => {
    render(<SegmentedControl value="a" options={OPTIONS} onChange={() => {}} look="field" aria-label="Kind" />)
    const track = screen.getByRole('radiogroup')
    expect(track).toHaveClass('h-field', 'bg-field', 'border', 'border-input', 'rounded-control')
    expect(track).not.toHaveClass('bg-surface-2', 'rounded-full')
    const thumb = track.querySelector('[data-slot="thumb"]')
    expect(thumb).toHaveClass('bg-surface-3')
    expect(thumb).not.toHaveClass('bg-card', 'ring-1')
  })

  it('leads an option with the dot of its level and fills the chosen one lightly with that colour', async () => {
    const user = userEvent.setup()
    const options: ReadonlyArray<SegmentedControlOption<V>> = [
      {value: 'a', label: '1', pressure: 1},
      {value: 'b', label: '2', pressure: 5},
    ]
    const {rerender} = render(<SegmentedControl value="a" options={options} onChange={() => {}} aria-label="Priority" />)
    expect(screen.getByRole('radio', {name: '1'}).querySelector('[data-slot="pressure-dot"]')).toHaveClass('size-[7px]', 'bg-pressure-1')
    expect(screen.getByRole('radio', {name: '1'})).toHaveClass('data-[on=true]:text-foreground')
    expect(screen.getByRole('radio', {name: '2'}).querySelector('[data-slot="pressure-dot"]')).toHaveClass('bg-pressure-5')
    expect(document.querySelector('[data-slot="thumb"]')).toHaveClass('tint-pressure-1', 'fill-chosen')
    rerender(<SegmentedControl value="b" options={options} onChange={() => {}} aria-label="Priority" />)
    expect(document.querySelector('[data-slot="thumb"]')).toHaveClass('tint-pressure-5')
    await user.tab()
    expect(screen.getByRole('radio', {name: '2'})).toHaveFocus()
  })
})
