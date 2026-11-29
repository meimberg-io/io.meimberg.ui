import {useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {CollapsibleSection} from './CollapsibleSection'
import * as ui from '../index'

describe('CollapsibleSection', () => {
  it('is a section named by its title, whose title is a button that controls the content', () => {
    render(
      <CollapsibleSection title="Notes" description="What changed since the last release">
        <p>Bookings close on the 5th.</p>
      </CollapsibleSection>,
    )
    const section = screen.getByRole('region', {name: 'Notes'})
    const trigger = screen.getByRole('button', {name: 'Notes'})
    expect(screen.getByRole('heading', {level: 2, name: 'Notes'})).toContainElement(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(trigger).toHaveAccessibleDescription('What changed since the last release')
    const content = document.getElementById(trigger.getAttribute('aria-controls')!)!
    expect(section).toContainElement(content)
    expect(content).toHaveTextContent('Bookings close on the 5th.')
    expect(content).toBeVisible()
  })

  it('closes and opens by click, Enter and Space; closed, the content stays mounted but hidden', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(
      <CollapsibleSection title="Notes" onOpenChange={onOpenChange}>
        <input aria-label="Draft" />
      </CollapsibleSection>,
    )
    const trigger = screen.getByRole('button', {name: 'Notes'})
    await user.type(screen.getByRole('textbox', {name: 'Draft'}), 'kept')
    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(document.querySelector('[data-slot="collapsible-section"]')).toHaveAttribute('data-state', 'closed')
    trigger.focus()
    await user.keyboard('{Enter}')
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('textbox', {name: 'Draft'})).toHaveValue('kept')
    await user.keyboard(' ')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(onOpenChange).toHaveBeenCalledTimes(3)
  })

  it('starts closed with defaultOpen false and shows the description while closed', () => {
    render(
      <CollapsibleSection title="Notes" description="Three notes" defaultOpen={false}>
        <p>Hidden text</p>
      </CollapsibleSection>,
    )
    expect(screen.getByRole('button', {name: 'Notes'})).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('Three notes')).toBeVisible()
    expect(screen.getByText('Hidden text')).not.toBeVisible()
  })

  it('follows a controlled open and reports toggles without changing on its own', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const {rerender} = render(
      <CollapsibleSection title="Notes" open={false} onOpenChange={onOpenChange}>
        <p>Body</p>
      </CollapsibleSection>,
    )
    await user.click(screen.getByRole('button', {name: 'Notes'}))
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole('button', {name: 'Notes'})).toHaveAttribute('aria-expanded', 'false')
    rerender(
      <CollapsibleSection title="Notes" open onOpenChange={onOpenChange}>
        <p>Body</p>
      </CollapsibleSection>,
    )
    expect(screen.getByText('Body')).toBeVisible()
  })

  it('works as a controlled section with state of the caller', async () => {
    function Controlled() {
      const [open, setOpen] = useState(false)
      return (
        <CollapsibleSection title="Notes" open={open} onOpenChange={setOpen}>
          <p>Body</p>
        </CollapsibleSection>
      )
    }
    const user = userEvent.setup()
    render(<Controlled />)
    await user.click(screen.getByRole('button', {name: 'Notes'}))
    expect(screen.getByText('Body')).toBeVisible()
  })

  it('sets the element of the heading, shows passive meta and frames header and content in a card', () => {
    render(
      <CollapsibleSection title="Notes" headingLevel={3} framed meta={<span>3</span>} className="mt-4" data-testid="notes">
        <p>Body</p>
      </CollapsibleSection>,
    )
    expect(screen.getByRole('heading', {level: 3, name: 'Notes'})).toHaveClass('heading-3')
    const section = screen.getByTestId('notes')
    expect(section).toHaveAttribute('data-framed')
    expect(section).toHaveClass('rounded-lg', 'border', 'bg-card', 'mt-4')
    expect(section.querySelector('[data-slot="meta"]')).toHaveTextContent('3')
    expect(section.querySelector('[data-slot="collapsible-content"]')).toHaveClass('border-t')
  })

  it('is exported from the root barrel', () => {
    expect(ui.CollapsibleSection).toBe(CollapsibleSection)
  })
})
