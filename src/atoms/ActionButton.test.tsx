import {describe, expect, it, vi} from 'vitest'
import {act, render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {ActionInputHostContext} from '../hooks/action-input-context'
import {UiI18nProvider} from '../i18n/context'
import type {Action} from '../lib/actions'
import {actionInput} from '../lib/form'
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
    expect(button).toHaveClass('size-7.5')
    expect(button).not.toHaveTextContent('Edit')
  })

  it('shows the label when `iconOnly` is set but the action has no icon', () => {
    render(<ActionButton action={{id: 'edit', label: 'Edit'}} iconOnly />)
    expect(screen.getByRole('button', {name: 'Edit'})).toHaveTextContent('Edit')
  })

  it('maps the tone and size', () => {
    render(<ActionButton action={{id: 'del', label: 'Delete', tone: 'destructive'}} variant="solid" size="md" />)
    const button = screen.getByRole('button', {name: 'Delete'})
    expect(button.className).toContain('tint-destructive')
    expect(button.className).toContain('h-7.5')
  })

  it('keeps the ai tone of an action on a ghost button and an icon button', () => {
    const {rerender} = render(<ActionButton action={{id: 'draft', label: 'Draft', tone: 'ai'}} variant="ghost" />)
    expect(screen.getByRole('button', {name: 'Draft'}).className).toContain('text-ai-text')
    rerender(<ActionButton action={{id: 'draft', label: 'Draft', tone: 'ai', icon: EditIcon}} iconOnly />)
    expect(screen.getByRole('button', {name: 'Draft'}).className).toContain('tint-ai')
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

  describe('with input', () => {
    const withInput: Action = {
      id: 'transition',
      label: 'Change status',
      href: '/never',
      run: vi.fn(),
      input: actionInput({fields: [{id: 'comment', label: 'Comment', type: 'text'}], submit: () => ({ok: true})}),
    }

    it('hands the action to the host instead of running or navigating', async () => {
      const user = userEvent.setup()
      const open = vi.fn()
      const onDone = vi.fn()
      render(
        <ActionInputHostContext.Provider value={{open}}>
          <ActionButton action={withInput} onDone={onDone} />
        </ActionInputHostContext.Provider>,
      )
      const button = screen.getByRole('button', {name: 'Change status'})
      expect(button.tagName).toBe('BUTTON')
      await user.click(button)
      expect(open).toHaveBeenCalledWith(withInput, onDone)
      expect(withInput.run).not.toHaveBeenCalled()
    })

    it('calls onDone once a run settled without an error', async () => {
      const user = userEvent.setup()
      const onDone = vi.fn()
      let finish!: () => void
      const run = () => new Promise<void>(resolve => (finish = resolve))
      render(<ActionButton action={{id: 'sync', label: 'Sync', run}} onDone={onDone} />)
      await user.click(screen.getByRole('button', {name: 'Sync'}))
      expect(onDone).not.toHaveBeenCalled()
      await act(async () => finish())
      expect(onDone).toHaveBeenCalledTimes(1)
    })
  })

  it('names the shortcut of the action in aria-keyshortcuts, for buttons, icon buttons and links', () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel')
    render(
      <>
        <ActionButton action={{id: 'save', label: 'Save', shortcut: 'mod+s', run: () => {}}} />
        <ActionButton action={{id: 'edit', label: 'Edit', icon: EditIcon, shortcut: 'e', run: () => {}}} iconOnly />
        <ActionButton action={{id: 'open', label: 'Open', shortcut: 'shift+enter', href: '/orders/1'}} />
        <ActionButton action={{id: 'plain', label: 'Plain', run: () => {}}} />
      </>,
    )
    expect(screen.getByRole('button', {name: 'Save'})).toHaveAttribute('aria-keyshortcuts', 'Meta+S')
    expect(screen.getByRole('button', {name: 'Edit'})).toHaveAttribute('aria-keyshortcuts', 'E')
    expect(screen.getByRole('link', {name: 'Open'})).toHaveAttribute('aria-keyshortcuts', 'Shift+Enter')
    expect(screen.getByRole('button', {name: 'Plain'})).not.toHaveAttribute('aria-keyshortcuts')
    vi.restoreAllMocks()
  })

  describe('toggle with count (gap 74)', () => {
    it('renders a pressed action as a toggle button with aria-pressed', async () => {
      const user = userEvent.setup()
      const run = vi.fn()
      const {rerender} = render(<ActionButton action={{id: 'overdue', label: 'Overdue', pressed: false, run}} />)
      const button = screen.getByRole('button', {name: 'Overdue'})
      expect(button).toHaveAttribute('aria-pressed', 'false')
      await user.click(button)
      expect(run).toHaveBeenCalledTimes(1)
      rerender(<ActionButton action={{id: 'overdue', label: 'Overdue', pressed: true, run}} />)
      expect(screen.getByRole('button', {name: 'Overdue'})).toHaveAttribute('aria-pressed', 'true')
    })

    it('leaves aria-pressed off an action without the state', () => {
      render(<ActionButton action={{id: 'save', label: 'Save'}} />)
      expect(screen.getByRole('button', {name: 'Save'})).not.toHaveAttribute('aria-pressed')
    })

    it('shows the count after the label, formatted in the locale and part of the name', () => {
      render(
        <UiI18nProvider locale="de">
          <ActionButton action={{id: 'all', label: 'Open', pressed: true, count: 1240}} />
        </UiI18nProvider>,
      )
      const button = screen.getByRole('button', {name: 'Open 1.240'})
      expect(button).toHaveAttribute('aria-pressed', 'true')
      expect(button.querySelector('[data-slot="count"]')).toHaveTextContent('1.240')
    })

    it('puts the count in a bordered button as a flush compartment, and free in a button without a border', () => {
      const {rerender} = render(<ActionButton action={{id: 'all', label: 'Open', pressed: true, count: 12}} />)
      expect(screen.getByRole('button', {name: 'Open 12'}).querySelector('[data-slot="count"]')).toHaveAttribute('data-form', 'flush')
      rerender(<ActionButton action={{id: 'all', label: 'Open', pressed: true, count: 12}} variant="ghost" />)
      expect(screen.getByRole('button', {name: 'Open 12'}).querySelector('[data-slot="count"]')).toHaveAttribute('data-form', 'free')
    })

    it('keeps the count beside the icon of an icon-only toggle and reads the label', () => {
      render(<ActionButton action={{id: 'comments', label: 'Comments', icon: EditIcon, pressed: false, count: 3}} iconOnly />)
      const button = screen.getByRole('button', {name: 'Comments 3'})
      expect(button).toHaveAttribute('aria-pressed', 'false')
      expect(button.querySelector('.sr-only')).toHaveTextContent('Comments')
    })

    it('renders an icon-only toggle without count as a pressed icon button', () => {
      render(<ActionButton action={{id: 'pin', label: 'Pin', icon: EditIcon, pressed: true}} iconOnly />)
      const button = screen.getByRole('button', {name: 'Pin'})
      expect(button).toHaveAttribute('aria-pressed', 'true')
      expect(button).toHaveAttribute('data-state', 'on')
    })

    it('is no toggle when it navigates', () => {
      render(<ActionButton action={{id: 'go', label: 'Go', href: '/there', pressed: true}} />)
      expect(screen.getByRole('link', {name: 'Go'})).not.toHaveAttribute('aria-pressed')
    })
  })

  describe('as data in a header (gaps 57 and 65)', () => {
    it('takes `iconOnly` from the action, the prop winning', () => {
      render(
        <>
          <ActionButton action={{id: 'add', label: 'Add', icon: EditIcon, iconOnly: true}} />
          <ActionButton action={{id: 'edit', label: 'Edit', icon: EditIcon, iconOnly: true}} iconOnly={false} />
        </>,
      )
      expect(screen.getByRole('button', {name: 'Add'})).not.toHaveTextContent('Add')
      expect(screen.getByRole('button', {name: 'Edit'})).toHaveTextContent('Edit')
    })

    it('shows the label of an icon button as its tooltip, with the shortcut, and the reason of a disabled one instead', () => {
      vi.spyOn(navigator, 'platform', 'get').mockReturnValue('Win32')
      render(
        <>
          <ActionButton action={{id: 'add', label: 'Add position', icon: EditIcon, shortcut: 'n'}} iconOnly />
          <ActionButton action={{id: 'open', label: 'Open', icon: EditIcon, href: '/orders/1'}} iconOnly />
          <ActionButton action={{id: 'lock', label: 'Lock', icon: EditIcon, disabled: 'Already locked'}} iconOnly />
          <ActionButton action={{id: 'save', label: 'Save'}} />
        </>,
      )
      expect(screen.getByRole('button', {name: 'Add position'})).toHaveAttribute('title', 'Add position (N)')
      expect(screen.getByRole('link', {name: 'Open'})).toHaveAttribute('title', 'Open')
      expect(screen.getByRole('button', {name: 'Lock'})).not.toHaveAttribute('title')
      expect(screen.getByRole('button', {name: 'Save'})).not.toHaveAttribute('title')
      vi.restoreAllMocks()
    })

    it('renders an action with `link` and `href` as a text link', () => {
      render(<ActionButton action={{id: 'all', label: 'Show all', href: '/tasks', link: true}} variant="outline" />)
      const link = screen.getByRole('link', {name: 'Show all'})
      expect(link).toHaveAttribute('href', '/tasks')
      expect(link.className).toContain('underline-offset-4')
      expect(link.className).not.toContain('border')
    })

    it('keeps an action with `link` but without `href` a button', () => {
      render(<ActionButton action={{id: 'sync', label: 'Sync', link: true}} />)
      expect(screen.getByRole('button', {name: 'Sync'}).className).toContain('border')
    })
  })
})
