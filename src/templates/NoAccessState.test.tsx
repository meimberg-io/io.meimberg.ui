import {describe, expect, it, vi} from 'vitest'
import {screen} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {noAccessState as noAccessStateDe} from '../i18n/de/noAccessState'
import {NoAccessState} from './NoAccessState'

describe('NoAccessState', () => {
  it('says the page is not open to the user and leads to the start', () => {
    renderWithUi(<NoAccessState />)
    expect(screen.getByRole('heading', {name: 'No access'})).toBeInTheDocument()
    expect(screen.getByRole('link', {name: 'Go to start'})).toHaveAttribute('href', '/')
    expect(document.querySelector('[data-slot="state-icon"]')).toHaveAttribute('data-tone', 'warning')
  })

  it('takes the actions of the app, the first as the solid button', async () => {
    const signOut = vi.fn()
    const {user} = renderWithUi(
      <NoAccessState standalone actions={[{id: 'other', label: 'Sign in with another account', run: signOut}, {id: 'home', label: 'Go to start', href: '/'}]} />,
    )
    const other = screen.getByRole('button', {name: 'Sign in with another account'})
    expect(other.className).toContain('tint-primary')
    await user.click(other)
    expect(signOut).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('main')).toBeInTheDocument()
  })

  it('speaks the language of the app', () => {
    renderWithUi(<NoAccessState />, {messages: {noAccessState: noAccessStateDe}})
    expect(screen.getByRole('heading', {name: 'Kein Zugriff'})).toBeInTheDocument()
  })
})
