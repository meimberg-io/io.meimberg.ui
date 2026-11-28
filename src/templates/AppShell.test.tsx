import {afterEach, describe, expect, it, vi} from 'vitest'
import {screen} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {appShell as appShellDe} from '../i18n/de/appShell'
import {AppShell} from './AppShell'

describe('AppShell', () => {
  it('renders slots, main content and the sidebar toggle', () => {
    renderWithUi(
      <AppShell sidebar={<aside>nav</aside>} headerStart={<span>crumbs</span>} headerEnd={<span>actions</span>}>
        <p>content</p>
      </AppShell>,
    )
    expect(screen.getByRole('button', {name: 'Toggle sidebar'})).toBeInTheDocument()
    expect(screen.getByText('crumbs')).toBeInTheDocument()
    expect(screen.getByText('actions')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('content')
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
