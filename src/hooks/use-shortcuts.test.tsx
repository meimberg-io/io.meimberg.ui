import {useRef, type ReactNode} from 'react'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {fireEvent, render, screen} from '@testing-library/react'
import {registerNavigator, shortcutsFor} from '../internal/keyboard/registry'
import type {Action} from '../lib/actions'
import {ActionButton} from '../molecules/ActionButton'
import {useActionShortcuts, useShortcuts, type Shortcut} from './use-shortcuts'

afterEach(() => vi.restoreAllMocks())

function Region({shortcuts, children, role, label = 'region'}: {shortcuts: Shortcut[]; children?: ReactNode; role?: string; label?: string}) {
  const ref = useRef<HTMLDivElement>(null)
  useShortcuts(shortcuts, {ref})
  return (
    <div ref={ref} role={role} aria-label={label} data-state={role === 'dialog' ? 'open' : undefined}>
      {children}
    </div>
  )
}

function Global({shortcuts}: {shortcuts: Shortcut[]}) {
  useShortcuts(shortcuts)
  return null
}

const press = (target: Element | Window, key: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(target, {key, ...init})

describe('useShortcuts', () => {
  it('runs a shortcut of a scope in front and prevents the default', () => {
    const run = vi.fn()
    render(<Region shortcuts={[{id: 'next', shortcut: 'j', label: 'Next', run}]} />)
    const event = new KeyboardEvent('keydown', {key: 'j', bubbles: true, cancelable: true})
    document.body.dispatchEvent(event)
    expect(run).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)
  })

  it('leaves a key without Cmd, Ctrl or Alt to a text field, and runs one with them', () => {
    const plain = vi.fn()
    const mod = vi.fn()
    render(
      <Region
        shortcuts={[
          {id: 'plain', shortcut: 'j', label: 'Plain', run: plain},
          {id: 'save', shortcut: 'mod+s', label: 'Save', run: mod},
        ]}
      >
        <input aria-label="Text" />
      </Region>,
    )
    const input = screen.getByRole('textbox', {name: 'Text'})
    press(input, 'j')
    press(input, 's', {ctrlKey: true})
    expect(plain).not.toHaveBeenCalled()
    expect(mod).toHaveBeenCalledTimes(1)
  })

  it('leaves a key with Cmd or Ctrl to a text field when the shortcut says so', () => {
    const run = vi.fn()
    render(
      <Region shortcuts={[{id: 'sidebar', shortcut: 'mod+b', label: 'Sidebar', whileTyping: false, run}]}>
        <input aria-label="Text" />
      </Region>,
    )
    press(screen.getByRole('textbox', {name: 'Text'}), 'b', {metaKey: true})
    expect(run).not.toHaveBeenCalled()
    press(document.body, 'b', {metaKey: true})
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('leaves a key a control already handled', () => {
    const run = vi.fn()
    render(
      <Region shortcuts={[{id: 'next', shortcut: 'j', label: 'Next', run}]}>
        <button type="button" onKeyDown={event => event.preventDefault()}>
          Control
        </button>
      </Region>,
    )
    press(screen.getByRole('button', {name: 'Control'}), 'j')
    expect(run).not.toHaveBeenCalled()
  })

  it('gives the key to the innermost scope around the focus first', () => {
    const outer = vi.fn()
    const inner = vi.fn()
    render(
      <Region label="outer" shortcuts={[{id: 'a', shortcut: 'e', label: 'Outer', run: outer}]}>
        <Region label="inner" shortcuts={[{id: 'a', shortcut: 'e', label: 'Inner', run: inner}]}>
          <button type="button">Inside</button>
        </Region>
        <button type="button">Outside</button>
      </Region>,
    )
    press(screen.getByRole('button', {name: 'Inside'}), 'e')
    expect(inner).toHaveBeenCalledTimes(1)
    expect(outer).not.toHaveBeenCalled()
    press(screen.getByRole('button', {name: 'Outside'}), 'e')
    expect(outer).toHaveBeenCalledTimes(1)
  })

  it('hands the key on when a shortcut returns false, and keeps it for a disabled one', () => {
    const outer = vi.fn()
    render(
      <Region label="outer" shortcuts={[{id: 'esc', shortcut: 'escape', label: 'Outer', run: outer}]}>
        <Region label="inner" shortcuts={[{id: 'esc', shortcut: 'escape', label: 'Inner', run: () => false}, {id: 'next', shortcut: 'j', label: 'Next', disabled: true, run: vi.fn()}]}>
          <button type="button">Inside</button>
        </Region>
      </Region>,
    )
    const inside = screen.getByRole('button', {name: 'Inside'})
    press(inside, 'Escape')
    expect(outer).toHaveBeenCalledTimes(1)
    const event = new KeyboardEvent('keydown', {key: 'j', bubbles: true, cancelable: true})
    inside.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('keeps the keys of a page behind a dialog to the page', () => {
    const page = vi.fn()
    const dialog = vi.fn()
    const global = vi.fn()
    render(
      <>
        <Global shortcuts={[{id: 'palette', shortcut: 'mod+k', label: 'Palette', run: global}]} />
        <Region label="page" shortcuts={[{id: 'next', shortcut: 'j', label: 'Page', run: page}]} />
        <Region role="dialog" label="dialog" shortcuts={[{id: 'save', shortcut: 'mod+s', label: 'Save', run: dialog}]}>
          <button type="button">In dialog</button>
        </Region>
      </>,
    )
    const inDialog = screen.getByRole('button', {name: 'In dialog'})
    press(inDialog, 'j')
    press(inDialog, 'k', {metaKey: true})
    press(inDialog, 's', {metaKey: true})
    expect(page).not.toHaveBeenCalled()
    expect(global).not.toHaveBeenCalled()
    expect(dialog).toHaveBeenCalledTimes(1)
    // With the focus on the body, the open dialog is in front as well.
    press(document.body, 'j')
    expect(page).not.toHaveBeenCalled()
  })

  it('runs a held key once unless the shortcut repeats', () => {
    const once = vi.fn()
    const repeating = vi.fn()
    render(
      <Region
        shortcuts={[
          {id: 'once', shortcut: 'e', label: 'Once', run: once},
          {id: 'repeat', shortcut: 'j', label: 'Repeat', repeat: true, run: repeating},
        ]}
      />,
    )
    press(document.body, 'e', {repeat: true})
    press(document.body, 'j', {repeat: true})
    expect(once).not.toHaveBeenCalled()
    expect(repeating).toHaveBeenCalledTimes(1)
  })

  it('lists every shortcut once, the one that wins first', () => {
    render(
      <Region label="outer" shortcuts={[{id: 'a', shortcut: 'e', label: 'Outer'}, {id: 'b', shortcut: 'f', label: 'Filter'}]}>
        <Region label="inner" shortcuts={[{id: 'a', shortcut: 'E', label: 'Inner'}]}>
          <button type="button">Inside</button>
        </Region>
      </Region>,
    )
    expect(shortcutsFor(screen.getByRole('button', {name: 'Inside'})).map(entry => entry.label)).toEqual(['Inner', 'Filter'])
  })

  it('stops listening once its component unmounts', () => {
    const run = vi.fn()
    const view = render(<Region shortcuts={[{id: 'next', shortcut: 'j', label: 'Next', run}]} />)
    view.unmount()
    press(document.body, 'j')
    expect(run).not.toHaveBeenCalled()
  })
})

function ActionRegion({actions, withButtons = false}: {actions: Action[]; withButtons?: boolean}) {
  const ref = useRef<HTMLDivElement>(null)
  useActionShortcuts(actions, {ref, label: 'Panel'})
  return <div ref={ref}>{withButtons && actions.map(action => <ActionButton key={action.id} action={action} />)}</div>
}

describe('useActionShortcuts', () => {
  it('runs an action on its shortcut through its control', () => {
    const run = vi.fn()
    render(<ActionRegion withButtons actions={[{id: 'assign', label: 'Assign', shortcut: 'a', run}]} />)
    const click = vi.spyOn(HTMLElement.prototype, 'click')
    press(document.body, 'a')
    expect(click).toHaveBeenCalledTimes(1)
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('runs an action without a control directly, and not a disabled or hidden one', () => {
    const run = vi.fn()
    const disabled = vi.fn()
    const hidden = vi.fn()
    render(
      <ActionRegion
        actions={[
          {id: 'assign', label: 'Assign', shortcut: 'a', run},
          {id: 'close', label: 'Close', shortcut: 'c', disabled: 'Already closed', run: disabled},
          {id: 'move', label: 'Move', shortcut: 'm', hidden: true, run: hidden},
        ]}
      />,
    )
    press(document.body, 'a')
    press(document.body, 'c')
    press(document.body, 'm')
    expect(run).toHaveBeenCalledTimes(1)
    expect(disabled).not.toHaveBeenCalled()
    expect(hidden).not.toHaveBeenCalled()
  })

  it('follows the link of an action through the app navigator', () => {
    const navigate = vi.fn()
    const unregister = registerNavigator(navigate)
    render(<ActionRegion actions={[{id: 'report', label: 'Report', shortcut: 'r', href: '/report'}]} />)
    press(document.body, 'r')
    expect(navigate).toHaveBeenCalledWith('/report')
    unregister()
  })

  it('runs a sub-action that names a shortcut', () => {
    const done = vi.fn()
    render(<ActionRegion actions={[{id: 'status', label: 'Status', children: [{id: 'done', label: 'Done', shortcut: 'shift+d', run: done}]}]} />)
    press(document.body, 'D', {shiftKey: true})
    expect(done).toHaveBeenCalledTimes(1)
  })
})
