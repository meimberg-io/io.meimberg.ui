import {describe, expect, it} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import {useRecordForm} from './use-record-form'
import {UiLinkProvider, useLinkComponent, type LinkComponent} from './link-context'
import {defineFields} from '../lib/fields'
import {ActionButton} from '../molecules/ActionButton'
import {ActionMenu} from '../molecules/ActionMenu'
import {AppSidebar} from '../organisms/AppSidebar'
import {Breadcrumbs} from '../organisms/Breadcrumbs'
import {UserMenu} from '../organisms/UserMenu'
import {renderWithUi} from '../testing'
import {FormPage} from '../templates/FormPage'
import {Page} from '../templates/Page'
import {RecordPage} from '../templates/RecordPage'
import {SubNavLayout} from '../templates/SubNavLayout'
import {SidebarProvider} from '../ui/sidebar'

/** The app's link: marks what it renders, so a test sees which component rendered a link. */
const AppLink: LinkComponent = ({children, ...rest}) => (
  <a data-link="app" {...rest}>
    {children}
  </a>
)

const OwnLink: LinkComponent = ({children, ...rest}) => (
  <a data-link="own" {...rest}>
    {children}
  </a>
)

const providers = {linkComponent: AppLink}

interface Request {
  id: string
  title: string
}

const fields = defineFields<Request>([{id: 'title', label: 'Title', type: 'text', editable: true}])

function NewRequestPage() {
  const form = useRecordForm<Request, {title: string}>({fields, defaultValues: {title: ''}, save: {mode: 'explicit', submit: () => ({ok: true})}})
  return <FormPage form={form} title="New request" sections={[{id: 'base', title: 'Base', fields: ['title']}]} cancel={{href: '/requests'}} />
}

describe('the link component of the providers', () => {
  it('is a plain anchor without providers', () => {
    function Show({link: Link}: {link: LinkComponent}) {
      return <Link href="/somewhere">Somewhere</Link>
    }
    function Probe() {
      return <Show link={useLinkComponent()} />
    }
    render(<Probe />)
    expect(screen.getByRole('link', {name: 'Somewhere'})).toHaveAttribute('href', '/somewhere')
    expect(screen.getByRole('link', {name: 'Somewhere'})).not.toHaveAttribute('data-link')
  })

  it('renders the navigation, the breadcrumbs and the secondary navigation', () => {
    renderWithUi(
      <SidebarProvider>
        <AppSidebar groups={[{items: [{label: 'Projects', href: '/projects'}]}]} currentPath="/" />
        <Breadcrumbs rootLabel="App" items={[{label: 'Projects', href: '/projects'}, {label: 'Atlas'}]} />
        <SubNavLayout items={[{label: 'Profile', href: '/settings/profile'}]} currentPath="/settings/profile">
          content
        </SubNavLayout>
      </SidebarProvider>,
      {providers},
    )
    const links = screen.getAllByRole('link').filter(link => link.hasAttribute('href'))
    expect(links.map(link => link.textContent)).toEqual(['Projects', 'App', 'Projects', 'Profile'])
    for (const link of links) expect(link).toHaveAttribute('data-link', 'app')
  })

  it('renders the links of the user menu', async () => {
    const {user} = renderWithUi(<UserMenu name="Ada" email="ada@example.com" items={[{label: 'Settings', href: '/settings'}]} />, {providers})
    await user.click(screen.getByRole('button', {name: /User menu$/}))
    expect(await screen.findByRole('link', {name: 'Settings'})).toHaveAttribute('data-link', 'app')
  })

  it('renders actions with href as buttons and in menus', async () => {
    const {user} = renderWithUi(
      <>
        <ActionButton action={{id: 'open', label: 'Open', href: '/orders/1'}} />
        <ActionMenu actions={[{id: 'export', label: 'Export', href: '/orders/export'}]} />
      </>,
      {providers},
    )
    expect(screen.getByRole('link', {name: 'Open'})).toHaveAttribute('data-link', 'app')
    await user.click(screen.getByRole('button', {name: 'More actions'}))
    const item = await screen.findByRole('menuitem', {name: 'Export'})
    expect(item.closest('a') ?? item.querySelector('a')).toHaveAttribute('data-link', 'app')
  })

  it('renders the actions of a page, the back link and paging of a record page and the cancel of a form page', () => {
    const {unmount} = renderWithUi(<Page title="Orders" actions={[{id: 'all', label: 'All orders', href: '/orders'}]} />, {providers})
    expect(screen.getByRole('link', {name: 'All orders'})).toHaveAttribute('data-link', 'app')
    unmount()

    const rendered = renderWithUi(
      <RecordPage<Request, Record<string, unknown>, Record<string, unknown>>
        fields={fields}
        record={{id: '1', title: 'Atlas'}}
        title="Atlas"
        sections={[{id: 'base', title: 'Base', fields: ['title']}]}
        back={{label: 'Requests', href: '/requests'}}
        paging={{position: 1, total: 2, previous: null, next: {id: '2', href: '/requests/2'}}}
      />,
      {providers},
    )
    const navigation = within(document.querySelector<HTMLElement>('[data-slot="record-navigation"]')!)
    expect(navigation.getByRole('link', {name: /Requests/})).toHaveAttribute('data-link', 'app')
    expect(navigation.getByRole('link', {name: 'Next'})).toHaveAttribute('data-link', 'app')
    rendered.unmount()

    renderWithUi(<NewRequestPage />, {providers})
    expect(screen.getByRole('link', {name: 'Cancel'})).toHaveAttribute('data-link', 'app')
  })

  it('gives way to the link component of a single component', () => {
    renderWithUi(
      <>
        <Breadcrumbs rootLabel="App" items={[{label: 'Here'}]} linkComponent={OwnLink} />
        <ActionButton action={{id: 'open', label: 'Open', href: '/orders/1'}} linkComponent={OwnLink} />
      </>,
      {providers},
    )
    expect(screen.getByRole('link', {name: 'App'})).toHaveAttribute('data-link', 'own')
    expect(screen.getByRole('link', {name: 'Open'})).toHaveAttribute('data-link', 'own')
  })

  it('is set by UiLinkProvider on its own as well', () => {
    render(
      <UiLinkProvider linkComponent={AppLink}>
        <ActionButton action={{id: 'open', label: 'Open', href: '/orders/1'}} />
      </UiLinkProvider>,
    )
    expect(screen.getByRole('link', {name: 'Open'})).toHaveAttribute('data-link', 'app')
  })
})
