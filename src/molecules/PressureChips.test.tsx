import {useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {renderWithUi} from '../testing'
import {PressureChips, type PressureChipKey, type PressureChipsProps} from './PressureChips'

const labels = {1: 'Urgent', 2: 'High', 3: 'Normal', 4: 'Low'} as const

function Controlled(props: Partial<PressureChipsProps>) {
  const [pressed, setPressed] = useState<PressureChipKey[]>([])
  return <PressureChips label="Open tasks by priority" labels={labels} counts={{1: 2, 2: 0, 3: 5, 4: 1}} pressed={pressed} onPressedChange={setPressed} {...props} />
}

describe('PressureChips', () => {
  it('stands as a group of chips with the dot and the number, the word as accessible name and tooltip', () => {
    renderWithUi(<Controlled />)
    const group = screen.getByRole('group', {name: 'Open tasks by priority'})
    expect(group.querySelectorAll('[data-slot="pressure-chip"]')).toHaveLength(4)
    const urgent = screen.getByRole('button', {name: 'Urgent, 2 rows'})
    expect(urgent).toHaveAttribute('title', 'Urgent')
    expect(urgent.querySelector('[data-slot="pressure-dot"]')).not.toBeNull()
    expect(urgent).toHaveTextContent('2')
    expect(screen.getByRole('button', {name: 'Low, 1 row'})).toBeInTheDocument()
  })

  it('presses a chip in the tint of its level and lets it go again', async () => {
    const user = userEvent.setup()
    renderWithUi(<Controlled />)
    const urgent = screen.getByRole('button', {name: /^Urgent/})
    expect(urgent).toHaveAttribute('aria-pressed', 'false')
    await user.click(urgent)
    expect(urgent).toHaveAttribute('aria-pressed', 'true')
    expect(urgent).toHaveClass('aria-pressed:tint-pressure-1')
    await user.click(urgent)
    expect(urgent).toHaveAttribute('aria-pressed', 'false')
  })

  it('shows the counts only, without buttons, while nothing takes a press', () => {
    renderWithUi(<PressureChips label="Open tasks by priority" labels={labels} counts={{1: 2, 2: 0, 3: 5, 4: 1}} pressed={[1]} />)
    const group = screen.getByRole('group', {name: 'Open tasks by priority'})
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    const urgent = group.querySelector<HTMLElement>('[data-slot="pressure-chip"][data-value="1"]')!
    expect(urgent.tagName).toBe('SPAN')
    expect(urgent).toHaveAttribute('data-active')
    expect(urgent).toHaveClass('data-active:tint-pressure-1')
    expect(urgent).toHaveAttribute('title', 'Urgent')
    expect(group).toHaveTextContent('Urgent, 2 rows')
  })

  it('reports the set of pressed keys and keeps no state of its own', async () => {
    const user = userEvent.setup()
    const onPressedChange = vi.fn()
    renderWithUi(<PressureChips label="By priority" labels={labels} counts={{1: 1}} pressed={[3]} onPressedChange={onPressedChange} />)
    expect(screen.getByRole('button', {name: /^Normal/})).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', {name: /^Urgent/}))
    expect(onPressedChange).toHaveBeenLastCalledWith([3, 1])
    await user.click(screen.getByRole('button', {name: /^Normal/}))
    expect(onPressedChange).toHaveBeenLastCalledWith([])
    expect(screen.getByRole('button', {name: /^Urgent/})).toHaveAttribute('aria-pressed', 'false')
  })

  it('dims the mark of a level without rows and shows only the levels that have a word', () => {
    renderWithUi(<PressureChips label="By priority" labels={{1: 'Urgent', 2: 'High'}} counts={{1: 3}} onPressedChange={() => {}} />)
    expect(screen.getAllByRole('button')).toHaveLength(2)
    expect(screen.getByRole('button', {name: /^High/})).toHaveAttribute('data-empty', 'true')
    expect(screen.getByRole('button', {name: /^Urgent/})).not.toHaveAttribute('data-empty')
  })

  it('adds entries that are no level, with a dot in their tone', async () => {
    const user = userEvent.setup()
    const onPressedChange = vi.fn()
    renderWithUi(
      <PressureChips label="Tasks" labels={labels} counts={{}} extra={[{key: 'done', label: 'Done', count: 7, tone: 'success'}]} onPressedChange={onPressedChange} />,
    )
    const done = screen.getByRole('button', {name: 'Done, 7 rows'})
    await user.click(done)
    expect(onPressedChange).toHaveBeenLastCalledWith(['done'])
  })

  it('has a compact tier of the same form', () => {
    renderWithUi(<Controlled size="compact" />)
    expect(screen.getByRole('group')).toHaveAttribute('data-size', 'compact')
    expect(screen.getByRole('button', {name: /^Urgent/})).toHaveClass('h-6')
  })
})
