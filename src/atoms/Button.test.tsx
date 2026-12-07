import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {describe, expect, it, vi} from 'vitest'
import {createRef} from 'react'
import {Button, buttonVariants} from './Button'
import {AddIcon} from '../particles/icons'

describe('Button', () => {
  it('renders a button with md size and solid primary by default', () => {
    render(<Button>Save</Button>)
    const button = screen.getByRole('button', {name: 'Save'})
    expect(button.className).toContain('h-7.5')
    expect(button.className).toContain('state-ink')
    expect(button.className).not.toContain('tint-primary')
  })

  it('is a plain button unless it says submit, and leaves the type to the child with asChild', () => {
    render(
      <>
        <Button>Plain</Button>
        <Button type="submit">Send</Button>
        <Button asChild>
          <a href="/x">Link</a>
        </Button>
      </>,
    )
    expect(screen.getByRole('button', {name: 'Plain'})).toHaveAttribute('type', 'button')
    expect(screen.getByRole('button', {name: 'Send'})).toHaveAttribute('type', 'submit')
    expect(screen.getByRole('link', {name: 'Link'})).not.toHaveAttribute('type')
  })

  it('maps sizes to the control scale', () => {
    const heights = [['sm', 'h-6.5'], ['md', 'h-7.5'], ['lg', 'h-10']] as const
    for (const [size, cls] of heights) {
      const {unmount} = render(<Button size={size}>Go</Button>)
      expect(screen.getByRole('button').className).toContain(cls)
      unmount()
    }
  })

  it('defaults the tone per variant (outline/ghost → neutral, solid/link → primary)', () => {
    expect(buttonVariants({variant: 'outline'})).toContain('border-input')
    expect(buttonVariants({variant: 'ghost'})).toContain('hover:bg-surface-hover')
    expect(buttonVariants({variant: 'link'})).toContain('text-primary-text')
    expect(buttonVariants({tone: 'neutral'})).toContain('tint-secondary')
  })

  it('applies tone', () => {
    render(<Button tone="destructive">Delete</Button>)
    expect(screen.getByRole('button').className).toContain('tint-destructive')
  })

  it('keeps the white of a card under an outline button, also on the page ground', () => {
    expect(buttonVariants({variant: 'outline'})).toContain('bg-card')
    expect(buttonVariants({variant: 'outline'})).not.toContain('bg-background')
  })

  it('takes the ai tone in every variant', () => {
    expect(buttonVariants({variant: 'solid', tone: 'ai'})).toContain('tint-ai border state-tinted')
    expect(buttonVariants({variant: 'solid', tone: 'ai'})).not.toContain('state-solid')
    expect(buttonVariants({variant: 'outline', tone: 'ai'})).toContain('text-ai-text')
    expect(buttonVariants({variant: 'ghost', tone: 'ai'})).toContain('text-ai-text')
    expect(buttonVariants({variant: 'link', tone: 'ai'})).toContain('text-ai-text')
  })

  it('renders the leading icon', () => {
    const {container} = render(<Button icon={AddIcon}>Add</Button>)
    expect(container.querySelector('svg')).toBeTruthy()
  })

  it('busy sets aria-busy/data-busy, shows a spinner in place of the icon and ignores clicks without disabling', async () => {
    const onClick = vi.fn()
    const {container} = render(<Button busy icon={AddIcon} onClick={onClick}>Add</Button>)
    const button = screen.getByRole('button')
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toHaveAttribute('data-busy', 'true')
    expect(button).not.toBeDisabled()
    expect(container.querySelectorAll('svg')).toHaveLength(1)
    expect(container.querySelector('svg[data-slot="spinner"]')?.getAttribute('class')).toContain('animate-spin')
    await userEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('busy submit button does not submit the form', async () => {
    const onSubmit = vi.fn((e: Event) => e.preventDefault())
    render(
      <form onSubmit={e => onSubmit(e.nativeEvent)}>
        <Button type="submit" busy>Save</Button>
      </form>,
    )
    await userEvent.click(screen.getByRole('button'))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('calls onClick when not busy', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Go</Button>)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('asChild renders the child element with button styling and the icon', () => {
    const {container} = render(
      <Button asChild icon={AddIcon}>
        <a href="/new">New</a>
      </Button>,
    )
    const link = screen.getByRole('link', {name: 'New'})
    expect(link.className).toContain('inline-flex')
    expect(link.querySelector('svg')).toBeTruthy()
    expect(container.querySelector('button')).toBeNull()
  })

  it('forwards ref as prop', () => {
    const ref = createRef<HTMLButtonElement>()
    render(<Button ref={ref}>Go</Button>)
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })

  it('passes data-* attributes through', () => {
    render(<Button data-testid="primary-action">Go</Button>)
    expect(screen.getByTestId('primary-action')).toBeInTheDocument()
  })
})
