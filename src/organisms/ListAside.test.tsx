import {describe, expect, it} from 'vitest'
import {act, render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {renderZone} from '../internal/collection/test-harness'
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

  it('has the comfortable padding outside of a collection', () => {
    render(<ListAside title="By status">Breakdown</ListAside>)
    expect(screen.getByRole('complementary')).not.toHaveAttribute('data-density')
    expect(screen.getByRole('button', {name: 'Show By status'})).toHaveClass('px-3', 'py-2')
  })

  it('follows the density of the collection it stands in', () => {
    const {collection} = renderZone(<ListAside title="By status">Breakdown</ListAside>)
    expect(screen.getByRole('complementary')).toHaveAttribute('data-density', 'comfortable')
    act(() => collection().setDensity('compact'))
    expect(screen.getByRole('complementary')).toHaveAttribute('data-density', 'compact')
    expect(screen.getByRole('button', {name: 'Show By status'})).toHaveClass('px-2', 'py-1.5')
    expect(document.querySelector('[data-slot="list-aside"] [data-slot="content"]')).toHaveClass('p-2')
  })

  it('leaves its toggle to someone else from `md` on and takes no room there while closed', async () => {
    const changes: boolean[] = []
    const {rerender} = render(
      <ListAside title="By status" toggle="narrow" open={false} onOpenChange={open => changes.push(open)}>
        <p>Breakdown</p>
      </ListAside>,
    )
    const aside = screen.getByRole('complementary', {name: 'By status'})
    expect(aside).toHaveClass('md:hidden')
    const own = screen.getByRole('button', {name: 'Show By status'})
    expect(own).toHaveClass('md:hidden')
    await userEvent.setup().click(own)
    expect(changes).toEqual([true])
    rerender(
      <ListAside title="By status" toggle="narrow" open onOpenChange={open => changes.push(open)}>
        <p>Breakdown</p>
      </ListAside>,
    )
    expect(aside).not.toHaveClass('md:hidden')
    expect(screen.getByText('Breakdown')).toBeVisible()
  })
})
