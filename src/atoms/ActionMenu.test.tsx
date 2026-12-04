import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {ActionInputHostContext} from '../hooks/action-input-context'
import {UiI18nProvider} from '../i18n/context'
import {actionInput} from '../lib/form'
import {de} from '../i18n/de'
import type {Action} from '../lib/actions'
import {DeleteIcon, EditIcon} from '../particles/icons'
import {ActionMenu, ActionMenuItems} from './ActionMenu'
import {ContextMenu, ContextMenuContent, ContextMenuTrigger} from '../ui/context-menu'
import {DropdownMenu, DropdownMenuContent, DropdownMenuTrigger} from '../ui/dropdown-menu'

const actions: Action[] = [
  {id: 'edit', label: 'Edit', icon: EditIcon, shortcut: 'e', run: vi.fn()},
  {id: 'archive', label: 'Archive', disabled: 'Already archived', run: vi.fn()},
  {id: 'hidden', label: 'Hidden', hidden: true},
  {id: 'delete', label: 'Delete', icon: DeleteIcon, tone: 'destructive', run: vi.fn()},
]

describe('ActionMenu', () => {
  it('renders nothing for an empty list or only hidden actions', () => {
    const {container, rerender} = render(<ActionMenu actions={[]} />)
    expect(container).toBeEmptyDOMElement()
    rerender(<ActionMenu actions={[{id: 'h', label: 'H', hidden: true}]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('names the trigger from the labels, the prop winning', () => {
    const {rerender} = render(<ActionMenu actions={actions} />)
    expect(screen.getByRole('button', {name: 'More actions'})).toBeInTheDocument()
    rerender(<ActionMenu actions={actions} label="Row menu" />)
    expect(screen.getByRole('button', {name: 'Row menu'})).toBeInTheDocument()
  })

  it('takes the German label from the language package', () => {
    render(
      <UiI18nProvider {...de}>
        <ActionMenu actions={actions} />
      </UiI18nProvider>,
    )
    expect(screen.getByRole('button', {name: 'Weitere Aktionen'})).toBeInTheDocument()
  })

  it('lists the visible actions with shortcut, reason and destructive tone', async () => {
    const user = userEvent.setup()
    render(<ActionMenu actions={actions} />)
    await user.click(screen.getByRole('button', {name: 'More actions'}))
    const items = await screen.findAllByRole('menuitem')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('Edit')
    expect(screen.getByText('E')).toHaveClass('ml-auto')
    expect(items[1]).toHaveAttribute('data-disabled')
    expect(screen.getByText('Already archived')).toBeInTheDocument()
    expect(items[2]).toHaveClass('text-destructive-text')
  })

  it('runs an action on select and does not run a disabled one', async () => {
    const user = userEvent.setup()
    const run = vi.fn()
    const skipped = vi.fn()
    render(
      <ActionMenu
        actions={[
          {id: 'a', label: 'Do it', run},
          {id: 'b', label: 'Not now', disabled: true, run: skipped},
        ]}
      />,
    )
    await user.click(screen.getByRole('button', {name: 'More actions'}))
    await user.click(await screen.findByRole('menuitem', {name: 'Not now'}))
    expect(skipped).not.toHaveBeenCalled()
    await user.click(await screen.findByRole('menuitem', {name: 'Do it'}))
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('renders `href` actions as links', async () => {
    const user = userEvent.setup()
    render(<ActionMenu actions={[{id: 'go', label: 'Go there', href: '/there'}]} />)
    await user.click(screen.getByRole('button', {name: 'More actions'}))
    expect(await screen.findByRole('menuitem', {name: 'Go there'})).toHaveAttribute('href', '/there')
  })

  it('passes size and className to the trigger', () => {
    render(<ActionMenu actions={actions} size="sm" className="ml-auto" />)
    const trigger = screen.getByRole('button')
    expect(trigger).toHaveClass('size-6.5', 'ml-auto')
  })

  it('exports the items alone for another menu frame', async () => {
    const user = userEvent.setup()
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <ActionMenuItems actions={actions} />
        </DropdownMenuContent>
      </DropdownMenu>,
    )
    await user.click(screen.getByRole('button', {name: 'Open'}))
    expect(await screen.findAllByRole('menuitem')).toHaveLength(3)
  })

  describe('sub-actions', () => {
    const withChildren = (run = vi.fn()): Action[] => [
      {id: 'edit', label: 'Edit', run: vi.fn()},
      {
        id: 'status',
        label: 'Set status',
        shortcut: 's',
        children: [
          {id: 'open', label: 'Open', run},
          {id: 'done', label: 'Done', run: vi.fn()},
          {id: 'gone', label: 'Gone', hidden: true},
        ],
      },
      {id: 'assign', label: 'Assign', disabled: 'Nobody to assign to', children: [{id: 'me', label: 'Me'}]},
      {id: 'empty', label: 'Move', children: [{id: 'nowhere', label: 'Nowhere', hidden: true}]},
    ]

    it('renders an action with children as a submenu trigger and leaves out one without visible children', async () => {
      const user = userEvent.setup()
      render(<ActionMenu actions={withChildren()} />)
      await user.click(screen.getByRole('button', {name: 'More actions'}))
      const trigger = await screen.findByRole('menuitem', {name: 'Set status'})
      expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      expect(trigger).toHaveTextContent(/^Set status$/)
      expect(screen.queryByRole('menuitem', {name: 'Move'})).not.toBeInTheDocument()
      expect(screen.getByRole('menuitem', {name: /Assign/})).toHaveAttribute('data-disabled')
    })

    it('opens the submenu with the keyboard, runs a sub-action and closes the menu', async () => {
      const user = userEvent.setup()
      const run = vi.fn()
      render(<ActionMenu actions={withChildren(run)} />)
      await user.click(screen.getByRole('button', {name: 'More actions'}))
      const trigger = await screen.findByRole('menuitem', {name: 'Set status'})
      trigger.focus()
      await user.keyboard('{ArrowRight}')
      const open = await screen.findByRole('menuitem', {name: 'Open'})
      expect(trigger).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getAllByRole('menu')).toHaveLength(2)
      expect(screen.queryByRole('menuitem', {name: 'Gone'})).not.toBeInTheDocument()
      await user.click(open)
      expect(run).toHaveBeenCalledTimes(1)
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })

    it('closes the submenu with ArrowLeft and keeps the menu open', async () => {
      const user = userEvent.setup()
      render(<ActionMenu actions={withChildren()} />)
      await user.click(screen.getByRole('button', {name: 'More actions'}))
      const trigger = await screen.findByRole('menuitem', {name: 'Set status'})
      trigger.focus()
      await user.keyboard('{Enter}')
      await screen.findByRole('menuitem', {name: 'Open'})
      await user.keyboard('{ArrowLeft}')
      expect(screen.queryByRole('menuitem', {name: 'Open'})).not.toBeInTheDocument()
      expect(screen.getByRole('menuitem', {name: 'Set status'})).toHaveFocus()
    })

    it('renders the submenu in a context menu frame', async () => {
      const user = userEvent.setup()
      const run = vi.fn()
      render(
        <ContextMenu>
          <ContextMenuTrigger>Row</ContextMenuTrigger>
          <ContextMenuContent>
            <ActionMenuItems frame="context" actions={withChildren(run)} />
          </ContextMenuContent>
        </ContextMenu>,
      )
      await user.pointer({keys: '[MouseRight]', target: screen.getByText('Row')})
      const trigger = await screen.findByRole('menuitem', {name: 'Set status'})
      expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
      trigger.focus()
      await user.keyboard('{ArrowRight}')
      await user.click(await screen.findByRole('menuitem', {name: 'Open'}))
      expect(run).toHaveBeenCalledTimes(1)
    })
  })

  describe('with input', () => {
    it('hands a chosen action with input to the host', async () => {
      const user = userEvent.setup()
      const open = vi.fn()
      const onDone = vi.fn()
      const withInput: Action = {
        id: 'transition',
        label: 'Change status',
        run: vi.fn(),
        input: actionInput({fields: [{id: 'comment', label: 'Comment', type: 'text'}], submit: () => ({ok: true})}),
      }
      render(
        <ActionInputHostContext.Provider value={{open}}>
          <ActionMenu actions={[withInput]} onDone={onDone} />
        </ActionInputHostContext.Provider>,
      )
      await user.click(screen.getByRole('button', {name: 'More actions'}))
      await user.click(await screen.findByRole('menuitem', {name: 'Change status'}))
      expect(open).toHaveBeenCalledWith(withInput, onDone)
      expect(withInput.run).not.toHaveBeenCalled()
    })

    it('calls onDone after a chosen action ran', async () => {
      const user = userEvent.setup()
      const onDone = vi.fn()
      render(<ActionMenu actions={[{id: 'archive', label: 'Archive', run: async () => {}}]} onDone={onDone} />)
      await user.click(screen.getByRole('button', {name: 'More actions'}))
      await user.click(await screen.findByRole('menuitem', {name: 'Archive'}))
      await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1))
    })
  })

  describe('toggle with count (gap 74)', () => {
    it('renders a pressed action as a checkbox item with its count', async () => {
      const user = userEvent.setup()
      const run = vi.fn()
      render(
        <ActionMenu
          actions={[
            {id: 'overdue', label: 'Overdue', pressed: true, count: 4, run},
            {id: 'today', label: 'Today', pressed: false, count: 12, run: vi.fn()},
            {id: 'plain', label: 'Plain', count: 2, run: vi.fn()},
          ]}
        />,
      )
      await user.click(screen.getByRole('button', {name: 'More actions'}))
      const overdue = await screen.findByRole('menuitemcheckbox', {name: 'Overdue 4'})
      expect(overdue).toHaveAttribute('aria-checked', 'true')
      expect(overdue.querySelector('[data-slot="check"] svg')).not.toBeNull()
      const today = screen.getByRole('menuitemcheckbox', {name: 'Today 12'})
      expect(today).toHaveAttribute('aria-checked', 'false')
      expect(today.querySelector('[data-slot="check"] svg')).toBeNull()
      expect(screen.getByRole('menuitem', {name: 'Plain 2'})).toBeInTheDocument()
      await user.click(overdue)
      expect(run).toHaveBeenCalledTimes(1)
    })

    it('names the shortcut in aria-keyshortcuts and keeps its printed form out of the name', async () => {
      vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel')
      const user = userEvent.setup()
      render(<ActionMenu actions={[{id: 'up', label: 'Move up', shortcut: 'alt+arrowup', run: vi.fn()}]} />)
      await user.click(screen.getByRole('button', {name: 'More actions'}))
      const item = await screen.findByRole('menuitem', {name: 'Move up'})
      expect(item).toHaveAttribute('aria-keyshortcuts', 'Alt+ArrowUp')
      expect(item).toHaveTextContent('⌥↑')
      vi.restoreAllMocks()
    })

    it('shows the same checkbox item in a context menu', async () => {
      render(
        <ContextMenu>
          <ContextMenuTrigger>Area</ContextMenuTrigger>
          <ContextMenuContent>
            <ActionMenuItems frame="context" actions={[{id: 'pin', label: 'Pinned', pressed: true}]} />
          </ContextMenuContent>
        </ContextMenu>,
      )
      const area = screen.getByText('Area')
      area.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, clientX: 10, clientY: 10}))
      expect(await screen.findByRole('menuitemcheckbox', {name: 'Pinned'})).toHaveAttribute('aria-checked', 'true')
    })
  })
})
