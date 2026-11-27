import type {Meta, StoryObj} from '@storybook/react-vite'
import {UserMenu, type UserMenuItem} from './UserMenu'
import {User, Settings, LogOut} from '../particles/icons'

const meta: Meta<typeof UserMenu> = {
  title: '04 Organisms/UserMenu',
  component: UserMenu,
  parameters: {layout: 'padded'},
  decorators: [Story => <div style={{width: 240}}><Story /></div>],
}
export default meta

type Story = StoryObj<typeof meta>

const items: UserMenuItem[] = [
  {label: 'Edit profile', href: '/settings/profile', icon: User},
  {label: 'Settings', href: '/settings', icon: Settings},
]

const signOut = (
  <button
    type="button"
    className="flex w-full items-center gap-2 rounded-sm px-2 py-2 body text-destructive hover:bg-destructive/10 cursor-pointer"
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
  render: () => (
    <UserMenu name="Alex Morgan" email="alex@example.com" items={items} footer={signOut} />
  ),
}

export const Collapsed: Story = {
  render: () => (
    <div style={{width: 56}}>
      <UserMenu name="Alex Morgan" email="alex@example.com" collapsed items={items} footer={signOut} />
    </div>
  ),
}

export const WithAvatarImage: Story = {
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
