import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {Page} from './Page'
import {TileGrid} from '../organisms/TileGrid'
import {SubNavLayout} from './SubNavLayout'
import {Avatar} from '../atoms/Avatar'
import {InfoBanner} from '../molecules/InfoBanner'
import type {Action} from '../lib/actions'
import {PageContainer} from '../layout/PageContainer'
import {Dashlet} from '../organisms/Dashlet'
import {Archive, Bell, Download, Plus, Settings, Upload, User} from '../particles/icons'

const meta: Meta<typeof Page> = {
  title: '07 Templates/Page',
  component: Page,
  parameters: {layout: 'fullscreen'},
}
export default meta

type Story = StoryObj<typeof Page>

export const Default: Story = {
  render: () => (
    <Page
      title="Projects"
      description="Overview of your active projects."
      actions={[{id: 'new', label: 'New project', icon: Plus, create: true, run: () => {}}]}
    >
      <Dashlet title="Overview">Page content</Dashlet>
    </Page>
  ),
}

export const WithLeadingAndMeta: Story = {
  render: () => (
    <Page
      title="Ada Lovelace"
      description="Analytical Engine team"
      leading={<Avatar initials="AL" label="Ada Lovelace" size="xl" />}
      meta={[
        {kind: 'badge', label: 'Active', tone: 'success', dot: true},
        {kind: 'badge', label: 'Admin', outline: true},
      ]}
      actions={[
        {id: 'edit', label: 'Edit profile', run: () => {}},
        {id: 'message', label: 'Message', run: () => {}},
      ]}
    >
      <Dashlet title="Profile">Profile details</Dashlet>
    </Page>
  ),
}

const requestActions: Action[] = [
  {id: 'create', label: 'New request', icon: Plus, create: true, run: () => {}},
  {id: 'import', label: 'Import', icon: Upload, run: () => {}},
  {id: 'export', label: 'Export', icon: Download, run: () => {}},
  {id: 'archive', label: 'Archive closed requests', icon: Archive, run: () => {}},
  {id: 'settings', label: 'List settings', icon: Settings, href: '#settings'},
]

// Actions as data: the first is the primary button, two more are outline
// buttons, the rest sits in the menu.
export const WithActionData: Story = {
  render: () => (
    <Page title="Service requests" description="Requests of all teams." actions={requestActions}>
      <Dashlet title="Overview">Page content</Dashlet>
    </Page>
  ),
}

export const WithSingleAction: Story = {
  render: () => (
    <Page title="Service requests" actions={requestActions.slice(0, 1)}>
      <Dashlet title="Overview">Page content</Dashlet>
    </Page>
  ),
}

// A state of the page stands as a banner directly under the header (R-23).
export const WithBanner: Story = {
  render: () => (
    <Page
      title="Service requests"
      description="Requests of all teams."
      actions={requestActions.slice(0, 2)}
      banner={<InfoBanner italic={false}>The list is read only during the inventory until Friday.</InfoBanner>}
    >
      <Dashlet title="Overview">Page content</Dashlet>
    </Page>
  ),
}

// A switcher of the context the page shows stands above the header (gap 58);
// the header itself is framed as a panel (gap 80).
const AREAS = [
  {id: 'clients', label: 'Clients', glyph: <User aria-hidden className="size-5" />},
  {id: 'sales', label: 'Sales', glyph: <Bell aria-hidden className="size-5" />},
  {id: 'office', label: 'Office', glyph: <Archive aria-hidden className="size-5" />},
  {id: 'team', label: 'Team', glyph: <Settings aria-hidden className="size-5" />},
] as const

type AreaId = (typeof AREAS)[number]['id']

function AreaPage() {
  const [area, setArea] = useState<AreaId>('sales')
  return (
    <Page
      title={AREAS.find(entry => entry.id === area)!.label}
      description="Monday, 30 November · updated 5 minutes ago"
      aboveHeader={<TileGrid cols={4} value={area} onChange={setArea} options={AREAS} />}
      framedHeader
      actions={requestActions.slice(0, 2)}
    >
      <Dashlet title="Overview">Page content</Dashlet>
    </Page>
  )
}

export const AboveHeaderAndFramed: Story = {
  render: () => <AreaPage />,
}

// A settings shell already provides the container: the page renders its
// header and content without a second PageContainer.
export const NotContained: Story = {
  render: () => (
    <PageContainer>
      <SubNavLayout
        currentPath="/settings/profile"
        items={[
          {label: 'Profile', href: '/settings/profile', icon: <User className="size-4" />},
          {label: 'Notifications', href: '/settings/notifications', icon: <Bell className="size-4" />},
          {label: 'General', href: '/settings/general', icon: <Settings className="size-4" />},
        ]}
      >
        <Page title="Profile" description="How others see you." contained={false}>
          <Dashlet title="Profile">Profile form</Dashlet>
        </Page>
      </SubNavLayout>
    </PageContainer>
  ),
}
