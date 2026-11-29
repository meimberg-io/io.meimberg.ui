import {describe, expect, it, vi} from 'vitest'
import type {ReactNode} from 'react'
import {fireEvent, render, screen, within} from '@testing-library/react'
import {deMessages} from '../../i18n/de'
import type {Action} from '../../lib/actions'
import {ActionButton} from '../../molecules/ActionButton'
import {ActionMenu} from '../../molecules/ActionMenu'
import {useActionConfirmHost, type ActionConfirmHost} from '../../hooks/action-confirm-context'
import {runAction} from '../../hooks/use-shortcuts'
import {renderWithUi} from '../../testing'
import {ActionConfirmHostProvider} from './ActionConfirmHostProvider'

const remove = (run: () => void, confirm: Action['confirm'] = true): Action => ({id: 'delete', label: 'Delete signal', tone: 'destructive', run, confirm})

describe('Action.confirm', () => {
  it('asks before a button runs the action and runs it once confirmed', async () => {
    const run = vi.fn()
    const {user} = renderWithUi(<ActionButton action={remove(run)} />)
    await user.click(screen.getByRole('button', {name: 'Delete signal'}))
    const dialog = await screen.findByRole('alertdialog', {name: 'Delete signal?'})
    expect(run).not.toHaveBeenCalled()
    const confirm = within(dialog).getByRole('button', {name: 'Delete signal'})
    expect(confirm.className).toContain('bg-destructive')
    await user.click(confirm)
    expect(run).toHaveBeenCalledOnce()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('runs nothing when the question is cancelled, and returns the focus to the button', async () => {
    const run = vi.fn()
    const {user} = renderWithUi(<ActionButton action={remove(run)} />)
    const button = screen.getByRole('button', {name: 'Delete signal'})
    await user.click(button)
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', {name: 'Cancel'}))
    expect(run).not.toHaveBeenCalled()
    expect(button).toHaveFocus()
  })

  it('asks with the title, the description and the confirming label the action names, in the language of the app', async () => {
    const run = vi.fn()
    const {user} = renderWithUi(
      <ActionButton action={remove(run, {title: 'Remove the signal for good?', description: 'Its notes go with it.', confirmLabel: 'Remove'})} />,
      {messages: deMessages},
    )
    await user.click(screen.getByRole('button', {name: 'Delete signal'}))
    const dialog = await screen.findByRole('alertdialog', {name: 'Remove the signal for good?'})
    expect(dialog).toHaveAccessibleDescription('Its notes go with it.')
    expect(within(dialog).getByRole('button', {name: 'Abbrechen'})).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', {name: 'Remove'}))
    expect(run).toHaveBeenCalledOnce()
  })

  it('asks the same way from a menu', async () => {
    const run = vi.fn()
    const {user} = renderWithUi(<ActionMenu actions={[remove(run)]} />)
    await user.click(screen.getByRole('button', {name: 'More actions'}))
    await user.click(await screen.findByRole('menuitem', {name: 'Delete signal'}))
    const dialog = await screen.findByRole('alertdialog', {name: 'Delete signal?'})
    expect(run).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', {name: 'Delete signal'}))
    expect(run).toHaveBeenCalledOnce()
  })

  it('asks the same way on a shortcut or from the command palette', async () => {
    const run = vi.fn()
    const {user} = renderWithUi(<ActionConfirmProbe action={remove(run)} />)
    await user.click(screen.getByRole('button', {name: 'Run'}))
    const dialog = await screen.findByRole('alertdialog', {name: 'Delete signal?'})
    await user.click(within(dialog).getByRole('button', {name: 'Delete signal'}))
    await vi.waitFor(() => expect(run).toHaveBeenCalledOnce())
  })

  it('runs an action without confirm at once', async () => {
    const run = vi.fn()
    const {user} = renderWithUi(<ActionButton action={{id: 'archive', label: 'Archive', run}} />)
    await user.click(screen.getByRole('button', {name: 'Archive'}))
    expect(run).toHaveBeenCalledOnce()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('runs nothing outside a host and names the mistake', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const run = vi.fn()
    render(<ActionButton action={remove(run)} />)
    fireEvent.click(screen.getByRole('button', {name: 'Delete signal'}))
    expect(run).not.toHaveBeenCalled()
    expect(error).toHaveBeenCalledWith(expect.stringContaining('"delete" asks first'))
    error.mockRestore()
  })

  it('is provided on its own by ActionConfirmHostProvider', async () => {
    const run = vi.fn()
    render(
      <ActionConfirmHostProvider>
        <ActionButton action={remove(run)} />
      </ActionConfirmHostProvider>,
    )
    fireEvent.click(screen.getByRole('button', {name: 'Delete signal'}))
    expect(await screen.findByRole('alertdialog', {name: 'Delete signal?'})).toBeInTheDocument()
  })
})

/** Runs the action as a shortcut or the palette does: without a control to click. */
function ActionConfirmProbe({action}: {action: Action}) {
  return <ConfirmHostReader>{confirmHost => <button type="button" onClick={() => runAction(action, {host: null, confirmHost})}>Run</button>}</ConfirmHostReader>
}

function ConfirmHostReader({children}: {children: (host: ActionConfirmHost | null) => ReactNode}) {
  return <>{children(useActionConfirmHost())}</>
}
