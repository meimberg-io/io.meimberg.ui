import {describe, expect, it, vi} from 'vitest'
import {act, render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {EditIcon} from '../particles/icons'
import {ActionButton} from './ActionButton'

describe('ActionButton', () => {
  it('renders the label as a button and runs the action', async () => {
    const user = userEvent.setup()
    const run = vi.fn()
    render(<ActionButton action={{id: 'save', label: 'Save', run}} />)
    await user.click(screen.getByRole('button', {name: 'Save'}))
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('renders only the icon with `iconOnly`, named by the label', () => {
    render(<ActionButton action={{id: 'edit', label: 'Edit', icon: EditIcon}} iconOnly />)
    const button = screen.getByRole('button', {name: 'Edit'})
    expect(button).toHaveClass('size-8')
    expect(button).not.toHaveTextContent('Edit')
  })

  it('shows the label when `iconOnly` is set but the action has no icon', () => {
    render(<ActionButton action={{id: 'edit', label: 'Edit'}} iconOnly />)
    expect(screen.getByRole('button', {name: 'Edit'})).toHaveTextContent('Edit')
  })

  it('maps the tone and size', () => {
    render(<ActionButton action={{id: 'del', label: 'Delete', tone: 'destructive'}} variant="solid" size="sm" />)
    const button = screen.getByRole('button', {name: 'Delete'})
    expect(button.className).toContain('bg-destructive')
    expect(button.className).toContain('h-8')
  })

  it('is disabled when the action is, with or without a reason', () => {
    const {rerender} = render(<ActionButton action={{id: 'a', label: 'Run', disabled: true}} />)
    expect(screen.getByRole('button', {name: 'Run'})).toBeDisabled()
    rerender(<ActionButton action={{id: 'a', label: 'Run', disabled: 'Needs a selection'}} />)
    expect(screen.getByRole('button', {name: 'Run'})).toBeDisabled()
  })

  it('explains a disabled action in a tooltip', async () => {
    const user = userEvent.setup()
    render(<ActionButton action={{id: 'a', label: 'Run', disabled: 'Needs a selection'}} />)
    await user.hover(screen.getByRole('button', {name: 'Run'}).parentElement!)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Needs a selection')
  })

  it('does not run a disabled action', async () => {
    const user = userEvent.setup()
    const run = vi.fn()
    render(<ActionButton action={{id: 'a', label: 'Run', disabled: true, run}} />)
    await user.click(screen.getByRole('button', {name: 'Run'}))
    expect(run).not.toHaveBeenCalled()
  })

  it('is busy while the promise of `run` is pending, then settles', async () => {
    const user = userEvent.setup()
    let resolve = () => {}
    const run = vi.fn(() => new Promise<void>(done => (resolve = done)))
    render(<ActionButton action={{id: 'a', label: 'Sync', run}} />)
    await user.click(screen.getByRole('button', {name: 'Sync'}))
    expect(screen.getByRole('button', {name: 'Sync'})).toHaveAttribute('aria-busy', 'true')
    await user.click(screen.getByRole('button', {name: 'Sync'}))
    expect(run).toHaveBeenCalledTimes(1)
    await act(async () => resolve())
    expect(screen.getByRole('button', {name: 'Sync'})).not.toHaveAttribute('aria-busy')
  })

  it('renders an `href` action through the link component', () => {
    const Link = ({href, children, ...rest}: {href: string; children?: React.ReactNode}) => (
      <a data-custom="link" href={`/app${href}`} {...rest}>
        {children}
      </a>
    )
    render(<ActionButton action={{id: 'open', label: 'Open', href: '/orders/1'}} linkComponent={Link} />)
    const link = screen.getByRole('link', {name: 'Open'})
    expect(link).toHaveAttribute('href', '/app/orders/1')
    expect(link).toHaveAttribute('data-custom', 'link')
  })

  it('renders an icon-only `href` action as a named link', () => {
    render(<ActionButton action={{id: 'open', label: 'Open', icon: EditIcon, href: '/x'}} iconOnly />)
    expect(screen.getByRole('link', {name: 'Open'})).toHaveAttribute('href', '/x')
  })

  it('merges className', () => {
    render(<ActionButton action={{id: 'a', label: 'Run'}} className="ml-auto" />)
    expect(screen.getByRole('button')).toHaveClass('ml-auto')
  })

  describe('with sub-actions', () => {
    it('opens a menu of the sub-actions instead of running', async () => {
      const user = userEvent.setup()
      const run = vi.fn()
      const open = vi.fn()
      render(
        <ActionButton
          action={{id: 'status', label: 'Set status', run, children: [{id: 'open', label: 'Open', run: open}, {id: 'done', label: 'Done'}]}}
        />,
      )
      const button = screen.getByRole('button', {name: 'Set status'})
      expect(button).toHaveAttribute('aria-haspopup', 'menu')
      expect(button).toHaveAttribute('aria-expanded', 'false')
      await user.click(button)
      expect(run).not.toHaveBeenCalled()
      expect(await screen.findAllByRole('menuitem')).toHaveLength(2)
      await user.click(screen.getByRole('menuitem', {name: 'Open'}))
      expect(open).toHaveBeenCalledTimes(1)
    })

    it('opens the menu from an icon-only button with the keyboard', async () => {
      const user = userEvent.setup()
      render(<ActionButton iconOnly action={{id: 'status', label: 'Set status', icon: EditIcon, children: [{id: 'open', label: 'Open'}]}} />)
      screen.getByRole('button', {name: 'Set status'}).focus()
      await user.keyboard('{Enter}')
      expect(await screen.findByRole('menuitem', {name: 'Open'})).toBeInTheDocument()
    })

    it('stays a disabled button without a menu when the action is disabled', async () => {
      const user = userEvent.setup()
      render(<ActionButton action={{id: 'status', label: 'Set status', disabled: true, children: [{id: 'open', label: 'Open'}]}} />)
      const button = screen.getByRole('button', {name: 'Set status'})
      expect(button).toBeDisabled()
      expect(button).not.toHaveAttribute('aria-haspopup')
      await user.click(button)
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })
  })
})
