import type {AnchorHTMLAttributes} from 'react'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {UiLinkProvider} from '../hooks/link-context'
import {de} from '../i18n/de'
import {UiI18nProvider} from '../i18n/context'
import type {Action} from '../lib/actions'
import {AppShell} from '../templates/AppShell'
import {Page} from '../templates/Page'
import {AppSidebar, type SidebarNavGroup} from './AppSidebar'
import {CommandPalette, type CommandRecord, type CommandSearch} from './CommandPalette'

afterEach(() => vi.restoreAllMocks())

const groups: SidebarNavGroup[] = [
  {label: 'Work', items: [{label: 'Tickets', href: '/tickets'}, {label: 'Orders', href: '/orders'}]},
  {items: [{label: 'Settings', href: '/settings'}]},
]

const followed = vi.fn()

function TestLink({onClick, ...rest}: AnchorHTMLAttributes<HTMLAnchorElement> & {href: string}) {
  return (
    <a
      {...rest}
      onClick={event => {
        event.preventDefault()
        followed(rest.href)
        onClick?.(event)
      }}
    />
  )
}

function App({actions = [], search, recent}: {actions?: Action[]; search?: CommandSearch; recent?: CommandRecord[]}) {
  return (
    <UiLinkProvider linkComponent={TestLink}>
      <AppShell sidebar={<AppSidebar groups={groups} currentPath="/tickets" />} commandPalette={{search, recent, searchDelay: 0}}>
        <Page title="Tickets" actions={actions} />
      </AppShell>
    </UiLinkProvider>
  )
}

const palette = () => screen.getByRole('dialog', {name: 'Command palette'})
const option = (name: string | RegExp) => within(palette()).getByRole('option', {name})

describe('CommandPalette', () => {
  it('opens on Cmd+K or Ctrl+K and closes on the key again or Escape', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.keyboard('{Meta>}k{/Meta}')
    expect(palette()).toBeInTheDocument()
    expect(within(palette()).getByRole('combobox')).toHaveFocus()
    await user.keyboard('{Meta>}k{/Meta}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await user.keyboard('{Control>}k{/Control}')
    expect(palette()).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('hands the focus back to where it opened', async () => {
    const user = userEvent.setup()
    render(<App actions={[{id: 'new', label: 'New ticket'}]} />)
    const button = screen.getByRole('button', {name: 'New ticket'})
    act(() => button.focus())
    await user.keyboard('{Control>}k{/Control}')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(button).toHaveFocus())
  })

  it('offers the navigation of the sidebar and goes there through the app link', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.keyboard('{Control>}k{/Control}')
    expect(within(palette()).getByRole('group', {name: 'Go to'})).toBeInTheDocument()
    await user.keyboard('ord')
    expect(option(/Orders/)).toBeInTheDocument()
    expect(within(palette()).queryByRole('option', {name: /Settings/})).toBeNull()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(followed).toHaveBeenCalledWith('/orders'))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('offers the actions of the page and runs one once it has closed', async () => {
    const user = userEvent.setup()
    const create = vi.fn()
    render(<App actions={[{id: 'new', label: 'New ticket', create: true, run: create}, {id: 'export', label: 'Export', disabled: 'Nothing to export'}]} />)
    await user.keyboard('{Control>}k{/Control}')
    const page = within(palette()).getByRole('group', {name: 'Page'})
    expect(within(page).getByRole('option', {name: /New ticket/})).toBeInTheDocument()
    expect(within(page).getByRole('option', {name: /Export/})).toHaveAttribute('aria-disabled', 'true')
    await user.click(option(/New ticket/))
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('ranks by what an entry is called, not by its internal value', async () => {
    const user = userEvent.setup()
    render(<App actions={[{id: 'sync-export', label: 'Export', run: () => {}}, {id: 'status', label: 'Set status', run: () => {}}]} />)
    await user.keyboard('{Control>}k{/Control}')
    await user.keyboard('set')
    await waitFor(() => expect(option(/Set status/)).toHaveAttribute('aria-selected', 'true'))
    expect(within(palette()).queryByRole('option', {name: /Export/})).not.toBeInTheDocument()
  })

  it('opens the sub-actions of an action as a page of their own; Backspace goes back', async () => {
    const user = userEvent.setup()
    const done = vi.fn()
    render(<App actions={[{id: 'status', label: 'Set status', children: [{id: 'done', label: 'Done', run: done}, {id: 'open', label: 'Open', run: vi.fn()}]}]} />)
    await user.keyboard('{Control>}k{/Control}')
    await user.click(option(/Set status/))
    expect(within(palette()).getByRole('group', {name: 'Set status'})).toBeInTheDocument()
    // The first sub-action is selected, and the field points at it, not at the entry that opened the page.
    await waitFor(() => expect(option(/Done/)).toHaveAttribute('aria-selected', 'true'))
    expect(within(palette()).getByRole('combobox')).toHaveAttribute('aria-activedescendant', option(/Done/).id)
    await user.keyboard('{Backspace}')
    expect(within(palette()).queryByRole('group', {name: 'Set status'})).toBeNull()
    await user.click(option(/Set status/))
    await user.click(option(/Done/))
    await waitFor(() => expect(done).toHaveBeenCalledTimes(1))
  })

  it('offers the recent records while nothing is typed', async () => {
    const user = userEvent.setup()
    render(<App recent={[{id: 'T-1', label: 'Printer offline', description: 'T-1', href: '/tickets/T-1'}]} />)
    await user.keyboard('{Control>}k{/Control}')
    const recent = within(palette()).getByRole('group', {name: 'Recent'})
    await user.click(within(recent).getByRole('option', {name: /Printer offline/}))
    await waitFor(() => expect(followed).toHaveBeenCalledWith('/tickets/T-1'))
  })

  it('searches records for the typed text, aborts an older query and shows what it finds', async () => {
    const user = userEvent.setup()
    const signals: AbortSignal[] = []
    const search = vi.fn<CommandSearch>((query, {signal}) => {
      signals.push(signal)
      return Promise.resolve(query === 'pr' ? [{id: 'T-7', label: 'Printer offline', description: 'T-7', href: '/tickets/T-7'}] : [])
    })
    render(<App search={search} />)
    await user.keyboard('{Control>}k{/Control}')
    expect(search).not.toHaveBeenCalled()
    await user.keyboard('pr')
    const records = await within(palette()).findByRole('group', {name: 'Records'})
    expect(within(records).getByRole('option', {name: /Printer offline/})).toBeInTheDocument()
    expect(search).toHaveBeenLastCalledWith('pr', expect.objectContaining({signal: expect.any(AbortSignal)}))
    expect(signals[0]?.aborted).toBe(true)
  })

  it('selects the first record once the search answers, so Enter opens it', async () => {
    const user = userEvent.setup()
    const search = vi.fn<CommandSearch>(
      () => new Promise(resolve => setTimeout(() => resolve([{id: 'T-7', label: 'Printer offline', description: 'T-7', href: '/tickets/T-7'}]), 20)),
    )
    render(<App search={search} />)
    await user.keyboard('{Control>}k{/Control}')
    await user.keyboard('printer')
    const hit = await within(palette()).findByRole('option', {name: /Printer offline/})
    await waitFor(() => expect(hit).toHaveAttribute('aria-selected', 'true'))
    expect(within(palette()).getByRole('combobox')).toHaveAttribute('aria-activedescendant', hit.id)
    expect(within(palette()).queryByText('Nothing found.')).not.toBeInTheDocument()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(followed).toHaveBeenCalledWith('/tickets/T-7'))
  })

  it('runs the first record on Enter in the same frame the search answers', async () => {
    const user = userEvent.setup()
    let answer: (records: CommandRecord[]) => void = () => {}
    const search = vi.fn<CommandSearch>(() => new Promise<readonly CommandRecord[]>(resolve => (answer = resolve)))
    render(<App search={search} />)
    await user.keyboard('{Control>}k{/Control}')
    await user.keyboard('printer')
    await waitFor(() => expect(search).toHaveBeenLastCalledWith('printer', expect.anything()))
    await act(async () => answer([{id: 'T-21', label: 'Printer offline', href: '/tickets/T-21'}, {id: 'T-22', label: 'Printer jam', href: '/tickets/T-22'}]))
    expect(option(/Printer offline/)).toBeInTheDocument()
    fireEvent.keyDown(within(palette()).getByRole('combobox'), {key: 'Enter'})
    await waitFor(() => expect(followed).toHaveBeenCalledWith('/tickets/T-21'))
  })

  it('runs the first enabled sub-action on Enter right after its page opens', async () => {
    const user = userEvent.setup()
    const archive = vi.fn()
    const done = vi.fn()
    render(<App actions={[{id: 'status', label: 'Set status', children: [{id: 'archive', label: 'Archive', disabled: 'Locked', run: archive}, {id: 'done', label: 'Done', run: done}]}]} />)
    await user.keyboard('{Control>}k{/Control}')
    fireEvent.click(option(/Set status/))
    fireEvent.keyDown(within(palette()).getByRole('combobox'), {key: 'Enter'})
    await waitFor(() => expect(done).toHaveBeenCalledTimes(1))
    expect(archive).not.toHaveBeenCalled()
  })

  it('says when the search is running, finds nothing or failed, and tries again', async () => {
    const user = userEvent.setup()
    let answer: (records: CommandRecord[]) => void = () => {}
    const failing = {value: true}
    const search = vi.fn<CommandSearch>(() =>
      failing.value ? Promise.reject(new Error('offline')) : new Promise<readonly CommandRecord[]>(resolve => (answer = resolve)),
    )
    render(<App search={search} />)
    await user.keyboard('{Control>}k{/Control}')
    await user.keyboard('zz')
    expect(await within(palette()).findByRole('alert')).toHaveTextContent('The search failed.')
    failing.value = false
    await user.click(within(palette()).getByRole('button', {name: 'Try again'}))
    expect(within(palette()).getByRole('status')).toHaveTextContent('Searching…')
    act(() => answer([]))
    expect(await within(palette()).findByText('Nothing found.')).toBeInTheDocument()
  })

  it('opens the shortcut overview from its entry', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.keyboard('{Control>}k{/Control}')
    await user.click(option(/Show keyboard shortcuts/))
    expect(await screen.findByRole('dialog', {name: 'Keyboard shortcuts'})).toBeInTheDocument()
  })

  it('can be controlled and leaves the key out with shortcut={false}', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const view = render(<CommandPalette open={false} onOpenChange={onOpenChange} shortcut={false} />)
    await user.keyboard('{Control>}k{/Control}')
    expect(onOpenChange).not.toHaveBeenCalled()
    view.rerender(<CommandPalette open onOpenChange={onOpenChange} shortcut={false} />)
    expect(palette()).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('uses the German labels of the language pack', async () => {
    const user = userEvent.setup()
    render(
      <UiI18nProvider {...de}>
        <App />
      </UiI18nProvider>,
    )
    await user.keyboard('{Control>}k{/Control}')
    const dialog = screen.getByRole('dialog', {name: 'Befehlspalette'})
    expect(within(dialog).getByPlaceholderText('Befehl eingeben oder suchen…')).toBeInTheDocument()
    expect(within(dialog).getByRole('group', {name: 'Gehe zu'})).toBeInTheDocument()
  })
})
