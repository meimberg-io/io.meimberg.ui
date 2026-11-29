import {describe, expect, it, vi} from 'vitest'
import {act, render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useLayoutEffect, useState, type AnchorHTMLAttributes, type ReactNode} from 'react'
import type {LeaveGuardHandle} from '../lib/record-components'
import {useLeaveGuard} from './use-leave-guard'

const latest: {handle: LeaveGuardHandle | null} = {handle: null}

function Guarded({when, children}: {when: boolean; children?: ReactNode}) {
  const guard = useLeaveGuard({when})
  useLayoutEffect(() => {
    latest.handle = guard
  })
  return (
    <>
      {children}
      {guard.dialog}
    </>
  )
}

function Toggle({initial = true}: {initial?: boolean}) {
  const [when, setWhen] = useState(initial)
  return (
    <Guarded when={when}>
      <button type="button" onClick={() => setWhen(current => !current)}>
        toggle
      </button>
    </Guarded>
  )
}

function unload(): boolean {
  const event = new Event('beforeunload', {cancelable: true})
  window.dispatchEvent(event)
  return event.defaultPrevented
}

function link(href: string, onFollow: () => void, props: AnchorHTMLAttributes<HTMLAnchorElement> = {}) {
  return (
    <a
      href={href}
      {...props}
      onClick={event => {
        event.preventDefault()
        onFollow()
      }}
    >
      Go
    </a>
  )
}

describe('useLeaveGuard', () => {
  it('lets the user leave at once without changes', async () => {
    render(<Guarded when={false} />)
    await expect(latest.handle!.confirm()).resolves.toBe(true)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(unload()).toBe(false)
  })

  it('asks before the page unloads while it holds changes', () => {
    render(<Guarded when />)
    expect(unload()).toBe(true)
  })

  it('asks and resolves with the answer', async () => {
    const user = userEvent.setup()
    render(<Guarded when />)
    let answer: Promise<boolean> = Promise.resolve(true)
    act(() => {
      answer = latest.handle!.confirm()
    })
    const dialog = await screen.findByRole('alertdialog', {name: 'Discard unsaved changes?'})
    expect(dialog).toHaveTextContent('The changes on this page are not saved yet and are lost when you leave.')
    await user.click(within(dialog).getByRole('button', {name: 'Keep editing'}))
    await expect(answer).resolves.toBe(false)

    act(() => {
      answer = latest.handle!.confirm()
    })
    await user.click(await screen.findByRole('button', {name: 'Discard and leave'}))
    await expect(answer).resolves.toBe(true)
  })

  it('stays quiet after the user agreed to leave until the changes are gone and come back', async () => {
    const user = userEvent.setup()
    render(<Toggle />)
    let answer: Promise<boolean> = Promise.resolve(false)
    act(() => {
      answer = latest.handle!.confirm()
    })
    await user.click(await screen.findByRole('button', {name: 'Discard and leave'}))
    await expect(answer).resolves.toBe(true)
    expect(unload()).toBe(false)

    await user.click(screen.getByRole('button', {name: 'toggle'}))
    await user.click(screen.getByRole('button', {name: 'toggle'}))
    expect(unload()).toBe(true)
  })

  it('asks before a link of the app leaves the page and follows it once the user agrees', async () => {
    const user = userEvent.setup()
    const followed = vi.fn()
    render(<Guarded when>{link('/elsewhere', followed)}</Guarded>)
    await user.click(screen.getByRole('link', {name: 'Go'}))
    expect(followed).not.toHaveBeenCalled()
    await user.click(await screen.findByRole('button', {name: 'Discard and leave'}))
    await waitFor(() => expect(followed).toHaveBeenCalledTimes(1))
  })

  it.each([
    ['another origin', 'https://example.org/page', {}],
    ['a jump within the page', '#details', {}],
    ['a new tab', '/elsewhere', {target: '_blank'}],
    ['a download', '/report.pdf', {download: ''}],
  ])('does not ask for a link to %s', async (_case, href, props) => {
    const user = userEvent.setup()
    const followed = vi.fn()
    render(<Guarded when>{link(href, followed, props)}</Guarded>)
    await user.click(screen.getByRole('link', {name: 'Go'}))
    expect(followed).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('does not ask for a click with a modifier key', async () => {
    const user = userEvent.setup()
    const followed = vi.fn()
    render(<Guarded when>{link('/elsewhere', followed)}</Guarded>)
    await user.keyboard('{Meta>}')
    await user.click(screen.getByRole('link', {name: 'Go'}))
    await user.keyboard('{/Meta}')
    expect(followed).toHaveBeenCalledTimes(1)
  })

  it('stops listening once no guard is mounted', () => {
    const {unmount} = render(<Guarded when />)
    unmount()
    expect(unload()).toBe(false)
  })
})
