import {describe, expect, it} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {ListAside} from './ListAside'

describe('ListAside', () => {
  it('is closed in the resting state and shows only its toggle', () => {
    render(<ListAside title="By status">Breakdown</ListAside>)
    const aside = screen.getByRole('complementary', {name: 'By status'})
    expect(aside).toHaveAttribute('data-state', 'closed')
    expect(screen.getByRole('button', {name: 'Show By status'})).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('Breakdown')).not.toBeVisible()
  })

  it('opens and closes with its toggle', async () => {
    const user = userEvent.setup()
    render(<ListAside title="By status">Breakdown</ListAside>)
    await user.click(screen.getByRole('button', {name: 'Show By status'}))
    const toggle = screen.getByRole('button', {name: 'Hide By status'})
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(document.getElementById(toggle.getAttribute('aria-controls')!)).toContainElement(screen.getByText('Breakdown'))
    expect(screen.getByText('Breakdown')).toBeVisible()

    toggle.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByText('Breakdown')).not.toBeVisible()
  })

  it('starts open when asked to', () => {
    render(<ListAside title="By status" defaultOpen>Breakdown</ListAside>)
    expect(screen.getByRole('complementary')).toHaveAttribute('data-state', 'open')
    expect(screen.getByText('Breakdown')).toBeVisible()
  })

  it('takes the German labels from the language package', () => {
    render(
      <UiI18nProvider {...de}>
        <ListAside title="Nach Status">Auswertung</ListAside>
      </UiI18nProvider>,
    )
    expect(screen.getByRole('button', {name: 'Nach Status einblenden'})).toBeInTheDocument()
  })
})
