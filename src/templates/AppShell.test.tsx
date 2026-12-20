import {afterEach, describe, expect, it, vi} from 'vitest'
import {fireEvent, screen, within} from '@testing-library/react'
import {Bell, Plus} from '../particles/icons'
import {renderWithUi} from '../testing'
import {appShell as appShellDe} from '../i18n/de/appShell'
import {AppSidebar} from '../organisms/AppSidebar'
import {AppShell} from './AppShell'

describe('AppShell', () => {
  it('renders slots, main content and the sidebar toggle', () => {
    renderWithUi(
      <AppShell sidebar={<aside>nav</aside>} headerStart={<span>crumbs</span>}>
        <p>content</p>
      </AppShell>,
    )
    expect(screen.getByRole('button', {name: 'Toggle sidebar'})).toBeInTheDocument()
    expect(screen.getByText('crumbs')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('content')
  })

  it('renders the end of the top bar from data: actions as icon buttons of the bar, theme switch and user menu', () => {
    renderWithUi(
      <AppShell
        sidebar={null}
        headerActions={[
          {id: 'capture', label: 'Capture', icon: Plus, run: () => {}},
          {id: 'bell', label: 'Notifications', icon: Bell, count: 3, run: () => {}},
        ]}
        themeToggle
        userMenu={{name: 'Ada Lovelace', email: 'ada@example.com'}}
      >
        content
      </AppShell>,
    )
    const end = document.querySelector<HTMLElement>('[data-slot="top-bar-end"]')!
    const capture = screen.getByRole('button', {name: 'Capture'})
    expect(end).toContainElement(capture)
    expect(capture.className).toContain('size-7.5')
    expect(capture).not.toHaveTextContent('Capture')
    expect(within(end).getByText('3')).toBeInTheDocument()
    expect(within(end).getByRole('radiogroup')).toBeInTheDocument()
    expect(within(end).getByRole('button', {name: /Ada Lovelace/})).toBeInTheDocument()
  })

  it('gives the sidebar the default width, or the wide one with sidebarWidth="wide"', () => {
    const {container, unmount} = renderWithUi(<AppShell sidebar={<aside>nav</aside>}><p>content</p></AppShell>)
    const wrapper = () => container.querySelector<HTMLElement>('.group\\/sidebar-wrapper')!
    expect(wrapper().style.getPropertyValue('--sidebar-width')).toBe('16rem')
    unmount()
    const wide = renderWithUi(<AppShell sidebarWidth="wide" sidebar={<aside>nav</aside>}><p>content</p></AppShell>)
    expect(wide.container.querySelector<HTMLElement>('.group\\/sidebar-wrapper')!.style.getPropertyValue('--sidebar-width')).toBe('20rem')
  })

  it('renders no end of the top bar without actions and exits', () => {
    renderWithUi(<AppShell sidebar={null}>content</AppShell>)
    expect(document.querySelector('[data-slot="top-bar-end"]')).toBeNull()
  })

  it('overrides the toggle label via the labels prop', () => {
    renderWithUi(
      <AppShell sidebar={null} labels={{toggleSidebar: 'Menu'}}>
        content
      </AppShell>,
    )
    expect(screen.getByRole('button', {name: 'Menu'})).toBeInTheDocument()
  })

  it('uses app-wide German messages from the render helper', () => {
    renderWithUi(<AppShell sidebar={null}>content</AppShell>, {messages: {appShell: appShellDe}})
    expect(screen.getByRole('button', {name: appShellDe.toggleSidebar})).toBeInTheDocument()
  })

  it('gives the frame the height of the viewport, so the main area has a definite height and scrolls itself', () => {
    renderWithUi(<AppShell sidebar={null}>content</AppShell>)
    const main = screen.getByRole('main')
    expect(main).toHaveClass('min-h-0', 'flex-1', 'overflow-auto')
    expect(main.parentElement).toHaveClass('min-h-0', 'flex-col')
    expect(main.parentElement!.parentElement).toHaveClass('h-svh')
    expect(main.previousElementSibling).toHaveClass('shrink-0')
  })

  describe('keyboard', () => {
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('makes the main area a tab stop while it scrolls', () => {
      vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(2000)
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(700)
      renderWithUi(<AppShell sidebar={null}>long content</AppShell>)
      expect(screen.getByRole('main')).toHaveAttribute('tabindex', '0')
    })

    it('toggles the sidebar on Cmd+B or Ctrl+B, but not while typing, where the key belongs to the field', () => {
      renderWithUi(
        <AppShell sidebar={<AppSidebar groups={[{items: [{label: 'Tickets', href: '/tickets'}]}]} currentPath="/tickets" />}>
          <input aria-label="Title" />
        </AppShell>,
      )
      const state = () => document.querySelector('[data-state="expanded"], [data-state="collapsed"]')?.getAttribute('data-state')
      const before = state()
      expect(before).toBe('expanded')
      const typing = new KeyboardEvent('keydown', {key: 'b', ctrlKey: true, bubbles: true, cancelable: true})
      screen.getByRole('textbox', {name: 'Title'}).dispatchEvent(typing)
      expect(typing.defaultPrevented).toBe(false)
      expect(state()).toBe(before)
      fireEvent.keyDown(document.body, {key: 'b', ctrlKey: true})
      expect(state()).toBe('collapsed')
    })

    it('adds no tab stop while the content fits', () => {
      renderWithUi(<AppShell sidebar={null}>content</AppShell>)
      expect(screen.getByRole('main')).not.toHaveAttribute('tabindex')
    })
  })

  it('merges className on the frame', () => {
    renderWithUi(<AppShell sidebar={null} className='bg-background'>content</AppShell>)
    expect(screen.getByRole('main').parentElement!.parentElement!.className).toContain('bg-background')
  })
})
