import type {Decorator, Meta, StoryObj} from '@storybook/react-vite'
import {UserMenu, type UserMenuItem} from './UserMenu'
import {AppSidebar, type SidebarNavGroup} from './AppSidebar'
import {Breadcrumbs} from './Breadcrumbs'
import {AppShell} from '../templates/AppShell'
import {ThemeToggle} from '../atoms/ThemeToggle'
import {FolderKanban, House, ListTodo, User, Settings, LogOut} from '../particles/icons'

const meta: Meta<typeof UserMenu> = {
  title: '04 Organisms/UserMenu',
  component: UserMenu,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

// The width of the sidebar footer the default placement is made for.
const inSidebarWidth: Decorator = Story => <div style={{width: 240}}><Story /></div>

const items: UserMenuItem[] = [
  {label: 'Edit profile', href: '/settings/profile', icon: User},
  {label: 'Settings', href: '/settings', icon: Settings},
]

const signOut = (
  <button
    type="button"
    className="flex w-full items-center gap-2 rounded-sm px-2 py-2 body text-destructive-text hover:bg-destructive/10 cursor-pointer"
  >
    <LogOut className="h-4 w-4" />
    Sign out
  </button>
)

// Inline image: stories and their baseline screenshots must not depend on the network.
const AVATAR_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#4f6bed"/><circle cx="40" cy="30" r="14" fill="#fff"/><path d="M12 80c2-18 14-28 28-28s26 10 28 28z" fill="#fff"/></svg>',
  )

export const Expanded: Story = {
  decorators: [inSidebarWidth],
  render: () => (
    <UserMenu name="Alex Morgan" email="alex@example.com" items={items} footer={signOut} />
  ),
}

export const Collapsed: Story = {
  decorators: [inSidebarWidth],
  render: () => (
    <div style={{width: 56}}>
      <UserMenu name="Alex Morgan" email="alex@example.com" collapsed items={items} footer={signOut} />
    </div>
  ),
}

export const WithAvatarImage: Story = {
  decorators: [inSidebarWidth],
  render: () => (
    <UserMenu
      name="Alex Morgan"
      email="alex@example.com"
      avatarUrl={AVATAR_IMAGE}
      items={items}
      footer={signOut}
    />
  ),
}

/** Action items (`onSelect`) next to links; `tone="destructive"` for sign-out. */
export const WithActionItems: Story = {
  decorators: [inSidebarWidth],
  render: () => (
    <UserMenu
      name="Alex Morgan"
      email="alex@example.com"
      items={[
        ...items,
        {label: 'Keyboard shortcuts', onSelect: () => {}},
        {label: 'Sign out', icon: LogOut, onSelect: () => {}, tone: 'destructive'},
      ]}
    />
  ),
}

/** `placement="header"`: the compact trigger for the end of a top bar; the name shows from `md` up. */
export const HeaderPlacement: Story = {
  name: 'Header placement',
  decorators: [
    Story => (
      <div className="flex w-[420px] justify-end rounded-md border border-border bg-surface-1 px-4 py-2.5">
        <Story />
      </div>
    ),
  ],
  render: () => <UserMenu placement="header" name="Alex Morgan" email="alex@example.com" items={items} footer={signOut} />,
}

/** `collapsed` in the header: the avatar alone at every width. */
export const HeaderPlacementAvatarOnly: Story = {
  name: 'Header placement, avatar only',
  decorators: HeaderPlacement.decorators,
  render: () => (
    <UserMenu placement="header" collapsed name="Alex Morgan" email="alex@example.com" avatarUrl={AVATAR_IMAGE} items={items} footer={signOut} />
  ),
}

const groups: SidebarNavGroup[] = [
  {
    label: 'Workspace',
    items: [
      {label: 'Home', href: '/', icon: <House className="h-4 w-4" />},
      {label: 'Projects', href: '/projects', icon: <FolderKanban className="h-4 w-4" />},
      {label: 'Tasks', href: '/tasks', icon: <ListTodo className="h-4 w-4" />},
    ],
  },
]

/** In the frame of an app: breadcrumbs at the start of the top bar, global actions and the user menu at its end. */
export const InAppShellHeader: Story = {
  name: 'In the AppShell header',
  parameters: {layout: 'fullscreen'},
  render: () => (
    <AppShell
      sidebar={
        <AppSidebar
          groups={groups}
          currentPath="/projects"
          header={({collapsed}) => (collapsed ? <span className="font-bold">A</span> : <span className="body font-bold">Acme</span>)}
        />
      }
      // `flex-1` gives the trail the width the end of the bar leaves: on a narrow screen it shrinks, not the actions.
      headerStart={
        <Breadcrumbs className="flex-1" rootLabel="Home" items={[{label: 'Projects', href: '/projects'}, {label: 'Website relaunch'}]} />
      }
      headerEnd={
        <>
          <ThemeToggle />
          <UserMenu placement="header" name="Alex Morgan" email="alex@example.com" items={items} footer={signOut} />
        </>
      }
    >
      <div className="p-8">
        <h1 className="heading-1">Website relaunch</h1>
        <p className="body text-muted-foreground mt-2">Main content area.</p>
      </div>
    </AppShell>
  ),
}
