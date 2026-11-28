import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import type {Action} from '../lib/actions'
import {DeleteIcon, EditIcon} from '../particles/icons'
import {ActionMenu, ActionMenuItems} from './ActionMenu'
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
    expect(items[2]).toHaveClass('text-destructive')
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
    render(<ActionMenu actions={actions} size="xs" className="ml-auto" />)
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
})
