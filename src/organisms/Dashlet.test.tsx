import type {AnchorHTMLAttributes} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {UiLinkProvider} from '../hooks/link-context'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {Plus, RefreshCw} from '../particles/icons'
import {Dashlet} from './Dashlet'

const region = (name: string) => screen.getByRole('region', {name})

describe('Dashlet', () => {
  it('gives the title the height of the head actions, so both share one middle line', () => {
    const {rerender} = render(
      <Dashlet title="With actions" actions={[{id: 'refresh', label: 'Refresh', icon: RefreshCw, run: () => undefined}]}>
        Body
      </Dashlet>,
    )
    expect(screen.getByRole('heading', {name: 'With actions'}).parentElement!.className).toContain('min-h-7.5')
    rerender(<Dashlet title="Without actions">Body</Dashlet>)
    expect(screen.getByRole('heading', {name: 'Without actions'}).parentElement!.className).not.toContain('min-h-7.5')
  })

  it('is a region named by its title, with count, description and meta in the head', () => {
    render(
      <Dashlet title="Due today" count={7} description="Tasks of this area" meta={[{kind: 'text', text: 'Synced 5 min ago'}]}>
        <p>Rows</p>
      </Dashlet>,
    )
    const dashlet = region('Due today')
    expect(within(dashlet).getByRole('heading', {level: 2, name: 'Due today'})).toBeInTheDocument()
    expect(dashlet.querySelector('[data-slot="dashlet-count"]')).toHaveTextContent('7')
    expect(dashlet).toHaveTextContent('Tasks of this area')
    expect(dashlet.querySelector('[data-slot="meta-item"]')).toHaveTextContent('Synced 5 min ago')
    expect(dashlet.querySelector('[data-slot="dashlet-body"]')).toHaveTextContent('Rows')
    // Its head is part of the card, not a banner of the page.
    expect(screen.queryByRole('banner')).toBeNull()
  })

  it('takes actions as data: two quiet buttons, the rest in a menu, "Show all" as a link of its own', async () => {
    const user = userEvent.setup()
    const sync = vi.fn()
    const AppLink = (props: AnchorHTMLAttributes<HTMLAnchorElement> & {href: string}) => <a data-app-link="" {...props} />
    render(
      <UiLinkProvider linkComponent={AppLink}>
        <Dashlet
          title="Inbox"
          allHref="/inbox"
          actions={[
            {id: 'new', label: 'New mail', icon: Plus, iconOnly: true, run: () => {}},
            {id: 'sync', label: 'Synchronise', icon: RefreshCw, run: sync},
            {id: 'archive', label: 'Archive read', run: () => {}},
          ]}
        >
          <p>Mails</p>
        </Dashlet>
      </UiLinkProvider>,
    )
    const head = region('Inbox').querySelector<HTMLElement>('[data-slot="dashlet-actions"]')!
    expect(within(head).getByRole('button', {name: 'New mail'})).toBeInTheDocument()
    await user.click(within(head).getByRole('button', {name: 'Synchronise'}))
    expect(sync).toHaveBeenCalledTimes(1)
    expect(within(head).getByRole('button', {name: 'More actions'})).toBeInTheDocument()
    const all = within(head).getByRole('link', {name: 'Show all'})
    expect(all).toHaveAttribute('href', '/inbox')
    expect(all).toHaveAttribute('data-app-link')
  })

  it('shows placeholder lines while it loads and marks the region busy', () => {
    render(
      <Dashlet title="Activity" loading empty={{title: 'Nothing yet', description: 'Changes show here.'}}>
        <p>Entries</p>
      </Dashlet>,
    )
    const dashlet = region('Activity')
    expect(dashlet).toHaveAttribute('aria-busy', 'true')
    expect(dashlet.querySelector('[data-slot="dashlet-loading"]')).toHaveTextContent('Loading')
    expect(dashlet).not.toHaveTextContent('Entries')
    expect(dashlet).not.toHaveTextContent('Nothing yet')
  })

  it('shows its empty state in place of the body, with one way out', async () => {
    const user = userEvent.setup()
    const create = vi.fn()
    render(
      <Dashlet title="Backlog" empty={{title: 'No tasks', description: 'Everything is planned.', action: {id: 'new', label: 'New task', run: create}}}>
        <p>Rows</p>
      </Dashlet>,
    )
    const dashlet = region('Backlog')
    expect(dashlet.querySelector('[data-slot="dashlet-empty"]')).toHaveTextContent('No tasksEverything is planned.')
    expect(dashlet).not.toHaveTextContent('Rows')
    await user.click(within(dashlet).getByRole('button', {name: 'New task'}))
    expect(create).toHaveBeenCalledTimes(1)
  })

  it('heads the card as every section card is headed: the tinted head role over the body', () => {
    render(<Dashlet title="Week">x</Dashlet>)
    expect(region('Week').querySelector('[data-slot="dashlet-head"]')).toHaveClass('surface-card-head')
  })

  it('lets a list run to the edges of the card when the body is flush', () => {
    const {rerender} = render(<Dashlet title="Week">x</Dashlet>)
    expect(region('Week').querySelector('[data-slot="dashlet-body"]')).toHaveClass('px-4', 'pb-4')
    rerender(<Dashlet title="Week" flush>x</Dashlet>)
    const body = region('Week').querySelector('[data-slot="dashlet-body"]')!
    expect(body).not.toHaveClass('px-4')
    expect(body).not.toHaveClass('pb-4')
  })

  it('takes the heading level of the page and reads German labels from the provider', () => {
    render(
      <UiI18nProvider {...de}>
        <Dashlet title="Posteingang" headingLevel={3} allHref="/inbox" loading>
          x
        </Dashlet>
      </UiI18nProvider>,
    )
    expect(screen.getByRole('heading', {level: 3, name: 'Posteingang'})).toBeInTheDocument()
    expect(screen.getByRole('link', {name: 'Alle anzeigen'})).toBeInTheDocument()
    expect(region('Posteingang')).toHaveTextContent('Wird geladen')
  })
})
