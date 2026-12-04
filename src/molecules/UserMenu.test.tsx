import {describe, expect, it, vi} from 'vitest'
import {screen, waitFor} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {LogOut, Settings} from '../particles/icons'
import {UserMenu} from './UserMenu'

describe('UserMenu', () => {
  it('names the trigger with the visible name and email, followed by the trigger label', () => {
    renderWithUi(<UserMenu name="Alex Morgan" email="alex@example.com" />)
    const trigger = screen.getByRole('button', {name: 'Alex Morgan alex@example.com User menu'})
    expect(trigger).not.toHaveAttribute('aria-label')
    expect(trigger).toHaveAttribute('data-placement', 'sidebar')
    expect(screen.getByText('alex@example.com')).toBeInTheDocument()
  })

  it('hides the avatar of the trigger from the accessible name', () => {
    renderWithUi(<UserMenu name="Alex Morgan" email="alex@example.com" />)
    const avatar = screen.getByRole('button').querySelector('[data-tone="primary"]')!
    expect(avatar.closest('[aria-hidden="true"]')).not.toBeNull()
  })

  it('falls back to the email as the name', () => {
    renderWithUi(<UserMenu name=" " email="alex@example.com" collapsed />)
    expect(screen.getByRole('button', {name: 'alex@example.com User menu'})).toBeInTheDocument()
  })

  it('shows link items with their icon when opened', async () => {
    const {user} = renderWithUi(
      <UserMenu name="Alex Morgan" email="alex@example.com" items={[{label: 'Settings', href: '/settings', icon: Settings}]} />,
    )
    await user.click(screen.getByRole('button', {name: /User menu$/}))
    const link = await screen.findByRole('link', {name: 'Settings'})
    expect(link).toHaveAttribute('href', '/settings')
    expect(link.querySelector('svg')!.getAttribute('class')).toContain('size-4')
  })

  it('closes the popover and calls onNavigate when a link item is activated', async () => {
    const onNavigate = vi.fn()
    const {user} = renderWithUi(
      <UserMenu
        name="Alex"
        email="a@example.com"
        onNavigate={onNavigate}
        items={[{label: 'Settings', href: '/settings'}]}
        linkComponent={({href, children, ...rest}) => (
          <a href={href} {...rest} onClick={e => { e.preventDefault(); rest.onClick?.() }}>{children}</a>
        )}
      />,
    )
    await user.click(screen.getByRole('button', {name: /User menu$/}))
    await user.click(await screen.findByRole('link', {name: 'Settings'}))
    expect(onNavigate).toHaveBeenCalledOnce()
    await waitFor(() => expect(screen.queryByRole('link', {name: 'Settings'})).not.toBeInTheDocument())
  })

  it('renders onSelect items as buttons, calls onSelect and closes the popover', async () => {
    const onSelect = vi.fn()
    const {user} = renderWithUi(
      <UserMenu name="Alex" email="a@example.com" items={[{label: 'Sign out', icon: LogOut, onSelect, tone: 'destructive'}]} />,
    )
    await user.click(screen.getByRole('button', {name: /User menu$/}))
    const item = await screen.findByRole('button', {name: 'Sign out'})
    expect(item.className).toContain('text-destructive-text')
    await user.click(item)
    expect(onSelect).toHaveBeenCalledOnce()
    await waitFor(() => expect(screen.queryByRole('button', {name: 'Sign out'})).not.toBeInTheDocument())
  })

  it('neutral onSelect items have no destructive styling', async () => {
    const {user} = renderWithUi(
      <UserMenu name="Alex" email="a@example.com" items={[{label: 'Switch workspace', onSelect: vi.fn()}]} />,
    )
    await user.click(screen.getByRole('button', {name: /User menu$/}))
    expect((await screen.findByRole('button', {name: 'Switch workspace'})).className).not.toContain('text-destructive-text')
  })

  it('renders the footer slot', async () => {
    const {user} = renderWithUi(<UserMenu name="Alex" email="a@example.com" footer={<span>Footer slot</span>} />)
    await user.click(screen.getByRole('button', {name: /User menu$/}))
    expect(await screen.findByText('Footer slot')).toBeInTheDocument()
  })

  it('collapsed hides name and email in the trigger and keeps the name for assistive technology', () => {
    renderWithUi(<UserMenu name="Alex Morgan" email="alex@example.com" collapsed />)
    expect(screen.queryByText('alex@example.com')).not.toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Alex Morgan User menu'})).toBeInTheDocument()
    expect(screen.getByText('Alex Morgan')).toHaveClass('sr-only')
  })

  describe('placement="header"', () => {
    it('is a compact trigger with page colours instead of the sidebar colours', () => {
      renderWithUi(<UserMenu placement="header" name="Alex Morgan" email="alex@example.com" />)
      const trigger = screen.getByRole('button', {name: 'Alex Morgan User menu'})
      expect(trigger).toHaveAttribute('data-placement', 'header')
      expect(trigger).toHaveClass('inline-flex', 'h-7.5', 'hover:bg-surface-hover')
      expect(trigger.className).not.toContain('sidebar')
      expect(trigger.className).not.toContain('w-full')
    })

    it('shows the name from md up and no email in the trigger', () => {
      renderWithUi(<UserMenu placement="header" name="Alex Morgan" email="alex@example.com" />)
      const name = screen.getByText('Alex Morgan')
      expect(name).toHaveClass('max-md:sr-only', 'text-foreground')
      expect(screen.queryByText('alex@example.com')).not.toBeInTheDocument()
    })

    it('collapsed shows the avatar only at every width', () => {
      renderWithUi(<UserMenu placement="header" collapsed name="Alex Morgan" email="alex@example.com" />)
      expect(screen.getByText('Alex Morgan')).toHaveClass('sr-only')
      expect(screen.getByRole('button', {name: 'Alex Morgan User menu'})).toBeInTheDocument()
    })

    it('opens the menu downward, aligned to the end', async () => {
      const {user} = renderWithUi(
        <UserMenu placement="header" name="Alex Morgan" email="alex@example.com" items={[{label: 'Settings', href: '/settings'}]} />,
      )
      await user.click(screen.getByRole('button', {name: /User menu$/}))
      const dialog = await screen.findByRole('dialog')
      expect(dialog).toHaveAttribute('data-side', 'bottom')
      expect(dialog).toHaveAttribute('data-align', 'end')
      expect(screen.getByText('alex@example.com')).toBeInTheDocument()
    })
  })

  it('the sidebar placement opens the menu to the side', async () => {
    const {user} = renderWithUi(<UserMenu name="Alex Morgan" email="alex@example.com" />)
    await user.click(screen.getByRole('button', {name: /User menu$/}))
    expect(await screen.findByRole('dialog')).toHaveAttribute('data-side', 'right')
  })

  it('merges className on the trigger', () => {
    renderWithUi(<UserMenu name="Alex" email="a@example.com" className="px-1" />)
    expect(screen.getByRole('button', {name: /User menu$/}).className).toContain('px-1')
  })

  it('overrides the trigger label via the labels prop', () => {
    renderWithUi(<UserMenu name="Alex" email="a@example.com" labels={{trigger: 'Account'}} />)
    expect(screen.getByRole('button', {name: 'Alex a@example.com Account'})).toBeInTheDocument()
  })
})
