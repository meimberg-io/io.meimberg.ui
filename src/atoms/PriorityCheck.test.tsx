import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {de} from '../i18n/de'
import {axeFindings} from '../internal/axe'
import {renderWithUi} from '../testing'
import {PriorityCheck, type PriorityCheckState} from './PriorityCheck'

function Task({onCheckedChange}: {onCheckedChange?: (checked: boolean) => void}) {
  const [state, setState] = useState<PriorityCheckState>('open')
  return (
    <PriorityCheck
      pressure={1}
      state={state}
      label="Prepare the offer"
      onCheckedChange={checked => {
        setState(checked ? 'done' : 'open')
        onCheckedChange?.(checked)
      }}
    />
  )
}

describe('PriorityCheck', () => {
  it('is a check box named by its task and described by its priority and status', () => {
    render(<PriorityCheck pressure={2} state="open" label="Send the minutes" onCheckedChange={vi.fn()} />)
    const check = screen.getByRole('checkbox', {name: 'Send the minutes'})
    expect(check).toHaveAttribute('aria-checked', 'false')
    expect(check).toHaveAccessibleDescription('High, Open')
    expect(check).toHaveAttribute('data-pressure', '2')
  })

  it('ticks off and back with a click, Space and Enter', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()
    render(<Task onCheckedChange={onCheckedChange} />)
    const check = screen.getByRole('checkbox', {name: 'Prepare the offer'})
    await user.click(check)
    expect(onCheckedChange).toHaveBeenLastCalledWith(true)
    expect(check).toHaveAttribute('aria-checked', 'true')
    expect(check).toHaveAccessibleDescription('Urgent, Done')
    await user.keyboard(' ')
    expect(onCheckedChange).toHaveBeenLastCalledWith(false)
    expect(check).toHaveAttribute('aria-checked', 'false')
    await user.keyboard('{Enter}')
    expect(onCheckedChange).toHaveBeenLastCalledWith(true)
    expect(onCheckedChange).toHaveBeenCalledTimes(3)
  })

  it('does not hand the click to the row it stands in', async () => {
    const user = userEvent.setup()
    const onRow = vi.fn()
    render(
      <div onClick={onRow}>
        <PriorityCheck pressure={3} state="open" label="Call back" onCheckedChange={vi.fn()} />
      </div>,
    )
    await user.click(screen.getByRole('checkbox'))
    expect(onRow).not.toHaveBeenCalled()
  })

  it('draws the five levels of the pressure scale and names each by its word', () => {
    const words = ['Urgent', 'High', 'Medium', 'Normal', 'Low']
    const {container, rerender} = render(<PriorityCheck pressure={1} state="open" label="Task" />)
    for (const level of [1, 2, 3, 4, 5] as const) {
      rerender(<PriorityCheck pressure={level} state="open" label="Task" />)
      const circle = container.querySelector('[data-slot="priority-check"]')!
      expect(circle).toHaveClass(`tint-pressure-${level}`)
      expect(circle).toHaveAttribute('aria-label', `Task: ${words[level - 1]}, Open`)
    }
  })

  it('shows each status by the fill of its circle in the colour of its pressure', () => {
    const {container, rerender} = render(<PriorityCheck pressure={4} state="waiting" label="Task" />)
    const circle = () => container.firstElementChild as HTMLElement
    expect(circle().className).toContain('tint-pressure-4')
    expect(circle().className).toContain('border-dashed')
    rerender(<PriorityCheck pressure={3} state="progress" label="Task" />)
    expect(circle().className).toContain('fill-half')
    rerender(<PriorityCheck pressure={3} state="done" label="Task" />)
    expect(circle().className).toContain('bg-(--role-c)')
    expect(circle().querySelector('svg')!.getAttribute('class')).toContain('opacity-100')
    rerender(<PriorityCheck pressure={3} state="open" label="Task" />)
    expect(circle().querySelector('svg')!.getAttribute('class')).toContain('opacity-0')
  })

  it('only reads without `onCheckedChange`: an image named by task, priority and status', () => {
    render(<PriorityCheck pressure={1} state="progress" label="Prepare the offer" />)
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.getByRole('img', {name: 'Prepare the offer: Urgent, In progress'})).toBeInTheDocument()
  })

  it('cannot be ticked while disabled', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()
    render(<PriorityCheck pressure={2} state="open" label="Task" disabled onCheckedChange={onCheckedChange} />)
    await user.click(screen.getByRole('checkbox'))
    expect(onCheckedChange).not.toHaveBeenCalled()
  })

  it('names priority and status in German with the German package and has no axe findings', async () => {
    const {container} = renderWithUi(
      <p>
        <PriorityCheck pressure={1} state="open" label="Angebot vorbereiten" onCheckedChange={vi.fn()} />
        <PriorityCheck pressure={5} state="waiting" label="Fahrrad zur Inspektion" />
      </p>,
      {messages: de.messages, locale: de.locale},
    )
    expect(screen.getByRole('checkbox', {name: 'Angebot vorbereiten'})).toHaveAccessibleDescription('Dringend, Offen')
    expect(screen.getByRole('img', {name: 'Fahrrad zur Inspektion: Niedrig, Wartet'})).toBeInTheDocument()
    expect(await axeFindings(container)).toEqual([])
  })
})
