import type {Meta, StoryObj} from '@storybook/react-vite'
import {Page} from './Page'
import {SubNavLayout} from './SubNavLayout'
import {Avatar} from '../atoms/Avatar'
import {Badge} from '../atoms/Badge'
import {Button} from '../atoms/Button'
import {InfoBanner} from '../atoms/InfoBanner'
import type {Action} from '../lib/actions'
import {PageContainer} from '../particles/PageContainer'
import {DashboardCard} from '../molecules/DashboardCard'
import {Archive, Bell, Download, Plus, Settings, Upload, User} from '../particles/icons'

const meta: Meta<typeof Page> = {
  title: '05 Templates/Page',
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
      actions={<Button icon={Plus}>New project</Button>}
    >
      <DashboardCard>Page content</DashboardCard>
    </Page>
  ),
}

export const WithLeadingAndMeta: Story = {
  render: () => (
    <Page
      title="Ada Lovelace"
      description="Analytical Engine team"
      leading={<Avatar initials="AL" label="Ada Lovelace" size="xl" />}
      meta={<><Badge tone="success" variant="soft">Active</Badge><Badge variant="outline">Admin</Badge></>}
      actions={<><Button variant="outline">Message</Button><Button>Edit profile</Button></>}
    >
      <DashboardCard>Profile details</DashboardCard>
    </Page>
  ),
}

const requestActions: Action[] = [
  {id: 'create', label: 'New request', icon: Plus, shortcut: 'c', run: () => {}},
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
      <DashboardCard>Page content</DashboardCard>
    </Page>
  ),
}

export const WithSingleAction: Story = {
  render: () => (
    <Page title="Service requests" actions={requestActions.slice(0, 1)}>
      <DashboardCard>Page content</DashboardCard>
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
      <DashboardCard>Page content</DashboardCard>
    </Page>
  ),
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
          <DashboardCard>Profile form</DashboardCard>
        </Page>
      </SubNavLayout>
    </PageContainer>
  ),
}
