import {describe, expect, it, vi} from 'vitest'
import {screen, within} from '@testing-library/react'
import {renderToString} from 'react-dom/server'
import {renderWithUi} from '../testing'
import {Lock} from '../particles/icons'
import {SingleCardPage} from './SingleCardPage'

describe('SingleCardPage', () => {
  it('stands one card with logo, title, description, notice, content and actions', () => {
    renderWithUi(
      <SingleCardPage
        logo={{mark: <svg data-testid="mark" />, wordmark: 'Musterwerk'}}
        title="Sign in"
        description="Plant operations for Musterwerk"
        notice={{text: 'Signing in failed. Try again.'}}
        actions={[
          {id: 'mail', label: 'Sign in with mail', href: '/sign-in/mail', primary: true},
          {id: 'sso', label: 'Sign in with the company account', href: '/sign-in/sso'},
        ]}
        footnote="Musterwerk 2.4"
      >
        <p>Use the account of your plant.</p>
      </SingleCardPage>,
    )
    const page = screen.getByRole('main')
    expect(within(page).getByRole('heading', {level: 1, name: 'Sign in'})).toBeInTheDocument()
    expect(within(page).getByText('Musterwerk')).toBeInTheDocument()
    expect(within(page).getByRole('alert')).toHaveTextContent('Signing in failed. Try again.')
    expect(within(page).getByText('Use the account of your plant.')).toBeInTheDocument()
    const primary = within(page).getByRole('link', {name: 'Sign in with mail'})
    const secondary = within(page).getByRole('link', {name: 'Sign in with the company account'})
    expect(primary).toHaveAttribute('href', '/sign-in/mail')
    expect(primary.className).toContain('w-full')
    expect(primary.className).toContain('tint-primary')
    expect(secondary.className).not.toContain('tint-primary')
    expect(screen.getByText('Musterwerk 2.4')).toBeInTheDocument()
  })

  it('shows the icon of a state when there is no logo', () => {
    renderWithUi(<SingleCardPage icon={Lock} tone="warning" title="No access" />)
    expect(document.querySelector('[data-slot="state-icon"]')).toHaveAttribute('data-tone', 'warning')
  })

  it('runs an action of a client component', async () => {
    const run = vi.fn()
    const {user} = renderWithUi(<SingleCardPage title="Confirm your address" actions={[{id: 'resend', label: 'Send the mail again', run}]} />)
    await user.click(screen.getByRole('button', {name: 'Send the mail again'}))
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('renders on the server without providers', () => {
    const html = renderToString(<SingleCardPage title="Sign in" description="Plant operations" actions={[{id: 'mail', label: 'Sign in with mail', href: '/sign-in'}]} />)
    expect(html).toContain('Sign in with mail')
    expect(html).toContain('href="/sign-in"')
  })
})
