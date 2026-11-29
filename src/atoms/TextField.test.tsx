import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {composeStories} from '@storybook/react-vite'
import {axeFindings} from '../internal/axe'
import {TextField} from './TextField'
import * as stories from './TextField.stories'

const {Default, Filled, Disabled, WithLeading, WithTrailing, WithLeadingAndTrailing, Textarea, TextareaFilled, Invalid} = composeStories(stories)

describe('TextField', () => {
  it('renders as <input> by default with field-shell class', () => {
    render(<TextField placeholder="Test" />)
    const input = screen.getByPlaceholderText('Test')
    expect(input.tagName).toBe('INPUT')
    expect(input.className).toContain('field-shell')
  })

  it('renders as <textarea> when as="textarea"', () => {
    render(<TextField as="textarea" placeholder="Notes" />)
    const ta = screen.getByPlaceholderText('Notes')
    expect(ta.tagName).toBe('TEXTAREA')
    expect(ta.className).toContain('field-shell')
  })

  it('forwards onChange for input', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<TextField placeholder="x" onChange={onChange} />)
    await user.type(screen.getByPlaceholderText('x'), 'ab')
    expect(onChange).toHaveBeenCalled()
  })

  it('merges custom className with field-shell', () => {
    render(<TextField placeholder="x" className="font-mono" />)
    const el = screen.getByPlaceholderText('x')
    expect(el.className).toContain('field-shell')
    expect(el.className).toContain('font-mono')
  })

  it('renders leading and trailing slots and pads the input for them', () => {
    render(
      <TextField
        placeholder="x"
        leading={<span data-testid="lead">L</span>}
        trailing={<span data-testid="trail">T</span>}
      />,
    )
    expect(screen.getByTestId('lead')).toBeInTheDocument()
    expect(screen.getByTestId('trail')).toBeInTheDocument()
    const input = screen.getByPlaceholderText('x')
    expect(input.style.paddingLeft).toBe('36px')
    expect(input.style.paddingRight).toBe('36px')
  })

  it('renders the bare input without slots', () => {
    const {container} = render(<TextField placeholder="x" />)
    expect(container.firstElementChild?.tagName).toBe('INPUT')
  })
})

describe('TextField stories', () => {
  // The single-field stories render a field without a FormField around it, so the story names it itself.
  const single = {Default, Filled, Disabled, WithLeading, WithTrailing, WithLeadingAndTrailing, Textarea, TextareaFilled, Invalid}
  it.each(Object.entries(single))('%s renders a field with an accessible name', async (_, Story) => {
    const {container} = render(<Story />)
    expect((await axeFindings(container)).map(finding => finding.id)).toEqual([])
  })
})
