import {useRef} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useActionShortcuts, useShortcuts} from '../hooks/use-shortcuts'
import {de} from '../i18n/de'
import {UiI18nProvider} from '../i18n/context'
import {ShortcutOverview} from './ShortcutOverview'

function Page() {
  const ref = useRef<HTMLDivElement>(null)
  useShortcuts(
    [
      {id: 'next', shortcut: 'j', label: 'Next entry', run: vi.fn()},
      {id: 'open', shortcut: 'enter', label: 'Open the entry'},
    ],
    {ref},
  )
  useActionShortcuts([{id: 'assign', label: 'Assign to me', shortcut: 'a', run: vi.fn()}, {id: 'plain', label: 'No key'}], {ref, label: 'Page'})
  return (
    <div ref={ref}>
      <input aria-label="Search" />
    </div>
  )
}

const overview = () => screen.getByRole('dialog', {name: 'Keyboard shortcuts'})

describe('ShortcutOverview', () => {
  it('opens on ? and lists the keys of the page, its actions and the general keys in groups', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Page />
        <ShortcutOverview />
      </>,
    )
    await user.keyboard('?')
    const dialog = overview()
    const page = within(dialog).getByRole('region', {name: 'This page'})
    expect(within(page).getAllByRole('term').map(term => term.textContent)).toEqual(['Next entry', 'Open the entry'])
    const actions = within(dialog).getByRole('region', {name: 'Actions'})
    expect(within(actions).getByText('Assign to me')).toBeInTheDocument()
    expect(within(actions).queryByText('No key')).toBeNull()
    expect(within(within(dialog).getByRole('region', {name: 'General'})).getByText('Show keyboard shortcuts')).toBeInTheDocument()
    expect(within(page).getAllByRole('definition')[0]).toHaveTextContent('J')
  })

  it('does not open on ? typed into a text field', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Page />
        <ShortcutOverview />
      </>,
    )
    await user.click(screen.getByRole('textbox', {name: 'Search'}))
    await user.keyboard('?')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('textbox', {name: 'Search'})).toHaveValue('?')
  })

  it('closes on Escape and hands the focus back', async () => {
    const user = userEvent.setup()
    render(
      <>
        <button type="button">Before</button>
        <ShortcutOverview />
      </>,
    )
    await user.click(screen.getByRole('button', {name: 'Before'}))
    await user.keyboard('?')
    expect(overview()).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByRole('button', {name: 'Before'})).toHaveFocus()
  })

  it('can be controlled and leaves the key out with shortcut={false}', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const view = render(<ShortcutOverview open={false} onOpenChange={onOpenChange} shortcut={false} />)
    await user.keyboard('?')
    expect(onOpenChange).not.toHaveBeenCalled()
    view.rerender(<ShortcutOverview open onOpenChange={onOpenChange} shortcut={false} />)
    expect(within(overview()).getByText('No shortcuts here.')).toBeInTheDocument()
  })

  it('uses the German labels of the language pack', async () => {
    const user = userEvent.setup()
    render(
      <UiI18nProvider {...de}>
        <ShortcutOverview />
      </UiI18nProvider>,
    )
    await user.keyboard('?')
    const dialog = screen.getByRole('dialog', {name: 'Tastaturkürzel'})
    expect(within(dialog).getByRole('region', {name: 'Allgemein'})).toBeInTheDocument()
  })
})
