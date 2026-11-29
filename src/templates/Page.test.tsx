import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {Action} from '../lib/actions'
import {actionInput} from '../lib/form'
import {ActionButton} from '../molecules/ActionButton'
import {Page} from './Page'

const follows = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

describe('Page', () => {
  it('wraps header and content in the PageContainer by default', () => {
    const {container} = render(<Page title="Tasks"><p>Body</p></Page>)
    const root = container.firstElementChild!
    expect(root.className).toContain('max-w-[1440px]')
    const heading = screen.getByRole('heading', {level: 1, name: 'Tasks'})
    expect(root).toContainElement(heading)
    expect(root).toContainElement(screen.getByText('Body'))
    expect(heading.compareDocumentPosition(screen.getByText('Body')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('renders no PageContainer when contained is false', () => {
    const {container} = render(<Page title="Profile" contained={false}>x</Page>)
    expect(container.querySelector('[class*="max-w-[1440px]"]')).toBeNull()
    expect(container.firstElementChild).toHaveAttribute('data-slot', 'page')
    expect(screen.getByRole('heading', {name: 'Profile'})).toBeInTheDocument()
  })

  it('places the zone above the header before the header, inside the page (gap 58)', () => {
    const {container} = render(
      <Page title="Sales" aboveHeader={<nav aria-label="Areas">Areas</nav>}>
        <p>Body</p>
      </Page>,
    )
    const zone = container.querySelector('[data-slot="above-header"]')!
    expect(zone).toContainElement(screen.getByRole('navigation', {name: 'Areas'}))
    expect(container.querySelector('[data-slot="page"]')).toContainElement(zone as HTMLElement)
    expect(follows(zone, screen.getByRole('heading', {level: 1, name: 'Sales'}))).toBe(true)
  })

  it('renders no zone above the header without one', () => {
    const {container} = render(<Page title="Sales">x</Page>)
    expect(container.querySelector('[data-slot="above-header"]')).toBeNull()
  })

  it('frames the header as a panel with framedHeader, the zone above it outside the frame (gap 80)', () => {
    const {container} = render(
      <Page title="Sales" aboveHeader={<span>Areas</span>} framedHeader actions={[{id: 'new', label: 'New task', run: () => {}}]}>
        x
      </Page>,
    )
    const header = screen.getByRole('heading', {level: 1, name: 'Sales'}).closest('[data-framed]')!
    expect(header).not.toBeNull()
    expect(header).toHaveClass('rounded-lg', 'border', 'bg-card')
    expect(header).toContainElement(screen.getByRole('button', {name: 'New task'}))
    expect(header).not.toContainElement(container.querySelector<HTMLElement>('[data-slot="above-header"]'))
  })

  it('renders actions in the header action area', () => {
    render(<Page title="Tasks" actions={<button type="button">New task</button>}>x</Page>)
    const button = screen.getByRole('button', {name: 'New task'})
    expect(button.closest('[data-slot="actions"]')).not.toBeNull()
  })

  it('passes description, leading, meta and HTML attributes through', () => {
    render(
      <Page
        title="Tasks"
        description="All open tasks"
        leading={<span>Glyph</span>}
        meta={<span>3 overdue</span>}
        className="gap-2"
        data-testid="page"
      >
        x
      </Page>,
    )
    expect(screen.getByText('All open tasks')).toBeInTheDocument()
    expect(screen.getByText('Glyph').closest('[data-slot="leading"]')).not.toBeNull()
    expect(screen.getByText('3 overdue').closest('[data-slot="meta"]')).not.toBeNull()
    expect(screen.getByTestId('page').className).toContain('gap-2')
  })

  describe('actions as data', () => {
    const actions = (overrides: Partial<Record<string, Partial<Action>>> = {}): Action[] =>
      [
        {id: 'create', label: 'New request'},
        {id: 'import', label: 'Import'},
        {id: 'export', label: 'Export'},
        {id: 'archive', label: 'Archive'},
        {id: 'settings', label: 'Settings'},
      ].map(action => ({...action, ...overrides[action.id]}))

    it('renders the first action as the primary button and two more as outline buttons', () => {
      render(<Page title="Requests" actions={actions()}>x</Page>)
      const area = screen.getByRole('button', {name: 'New request'}).closest<HTMLElement>('[data-slot="actions"]')!
      expect(screen.getByRole('button', {name: 'New request'}).className).toContain('bg-primary')
      for (const name of ['Import', 'Export']) {
        const button = within(area).getByRole('button', {name})
        expect(button.className).toContain('border')
        expect(button.className).not.toContain('bg-primary')
      }
      expect(within(area).queryByRole('button', {name: 'Archive'})).toBeNull()
      expect(within(area).queryByRole('button', {name: 'Settings'})).toBeNull()
    })

    it('moves the actions after the third into a menu', async () => {
      const user = userEvent.setup()
      const run = vi.fn()
      render(<Page title="Requests" actions={actions({archive: {run}})}>x</Page>)
      await user.click(screen.getByRole('button', {name: 'More actions'}))
      expect(screen.getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Archive', 'Settings'])
      await user.click(screen.getByRole('menuitem', {name: 'Archive'}))
      expect(run).toHaveBeenCalledTimes(1)
    })

    it('shows no menu for up to three actions and runs an action on click', async () => {
      const user = userEvent.setup()
      const run = vi.fn()
      render(<Page title="Requests" actions={actions({create: {run}}).slice(0, 3)}>x</Page>)
      expect(screen.queryByRole('button', {name: 'More actions'})).toBeNull()
      await user.click(screen.getByRole('button', {name: 'New request'}))
      expect(run).toHaveBeenCalledTimes(1)
    })

    it('leaves hidden actions out, so the next one becomes the primary button', () => {
      render(<Page title="Requests" actions={actions({create: {hidden: true}})}>x</Page>)
      expect(screen.queryByRole('button', {name: 'New request'})).toBeNull()
      expect(screen.getByRole('button', {name: 'Import'}).className).toContain('bg-primary')
    })

    it('renders an action with href as a link', () => {
      render(<Page title="Requests" actions={[{id: 'create', label: 'New request', href: '/requests/new'}]}>x</Page>)
      expect(screen.getByRole('link', {name: 'New request'})).toHaveAttribute('href', '/requests/new')
    })

    it('renders no action area without a visible action', () => {
      const {container, rerender} = render(<Page title="Requests" actions={[]}>x</Page>)
      expect(container.querySelector('[data-slot="actions"]')).toBeNull()
      rerender(<Page title="Requests" actions={[{id: 'create', label: 'New request', hidden: true}]}>x</Page>)
      expect(container.querySelector('[data-slot="actions"]')).toBeNull()
    })

    it('still renders an array of elements as given', () => {
      render(
        <Page title="Requests" actions={[<button key="a" type="button">First</button>, <button key="b" type="button">Second</button>]}>
          x
        </Page>,
      )
      const first = screen.getByRole('button', {name: 'First'})
      expect(first.className).toBe('')
      expect(follows(first, screen.getByRole('button', {name: 'Second'}))).toBe(true)
    })
  })

  describe('banner', () => {
    it('renders the banner between the header and the content', () => {
      render(<Page title="Requests" banner={<p>Read only this week</p>}><p>Body</p></Page>)
      const banner = screen.getByText('Read only this week')
      expect(banner.closest('[data-slot="banner"]')).not.toBeNull()
      expect(follows(screen.getByRole('heading', {name: 'Requests'}), banner)).toBe(true)
      expect(follows(banner, screen.getByText('Body'))).toBe(true)
    })

    it('renders no banner wrapper without a banner', () => {
      const {container, rerender} = render(<Page title="Requests">x</Page>)
      expect(container.querySelector('[data-slot="banner"]')).toBeNull()
      rerender(<Page title="Requests" banner={false}>x</Page>)
      expect(container.querySelector('[data-slot="banner"]')).toBeNull()
    })
  })

  it('opens the form of an action with input from its header and from its content', async () => {
    const user = userEvent.setup()
    const submit = vi.fn(() => ({ok: true as const}))
    const action: Action = {
      id: 'comment',
      label: 'Comment',
      input: actionInput<{text: string}>({title: 'Add a comment', fields: [{id: 'text', label: 'Text', type: 'text'}], submit}),
    }
    render(
      <Page title="Ticket" actions={[action]}>
        <ActionButton action={{...action, id: 'inline-comment', label: 'Comment here'}} />
      </Page>,
    )
    await user.click(screen.getByRole('button', {name: 'Comment'}))
    const dialog = await screen.findByRole('dialog', {name: 'Add a comment'})
    await user.type(within(dialog).getByRole('textbox', {name: 'Text'}), 'Seen')
    await user.click(within(dialog).getByRole('button', {name: 'Comment'}))
    await waitFor(() => expect(submit).toHaveBeenCalledWith({text: 'Seen'}))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await user.click(screen.getByRole('button', {name: 'Comment here'}))
    expect(await screen.findByRole('dialog', {name: 'Add a comment'})).toBeInTheDocument()
  })
})
