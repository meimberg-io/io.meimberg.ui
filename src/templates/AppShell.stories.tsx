import type {Meta, StoryObj} from '@storybook/react-vite'
import {AppShell} from './AppShell'
import {AppSidebar, type SidebarNavGroup} from '../organisms/AppSidebar'
import {Breadcrumbs} from '../molecules/Breadcrumbs'
import {Bell, House, FolderKanban, ListTodo, Plus, Settings} from '../particles/icons'

const meta: Meta<typeof AppShell> = {
  title: '07 Templates/AppShell',
  component: AppShell,
  parameters: {layout: 'fullscreen'},
}
export default meta

type Story = StoryObj<typeof meta>

const groups: SidebarNavGroup[] = [
  {
    label: 'Workspace',
    items: [
      {label: 'Home', href: '/', icon: <House className="h-4 w-4" />},
      {label: 'Projects', href: '/projects', icon: <FolderKanban className="h-4 w-4" />},
      {label: 'Tasks', href: '/tasks', icon: <ListTodo className="h-4 w-4" />},
    ],
  },
  {
    items: [{label: 'Settings', href: '/settings', icon: <Settings className="h-4 w-4" />}],
  },
]

export const Default: Story = {
  render: () => (
    <AppShell
      sidebar={
        <AppSidebar
          groups={groups}
          currentPath="/projects"
          header={({collapsed}) => (collapsed ? <span className="font-semibold">A</span> : <span className="body font-semibold">Acme</span>)}
        />
      }
      headerStart={
        <Breadcrumbs
          className="hidden md:block"
          rootLabel="Home"
          items={[{label: 'Projects'}]}
        />
      }
      themeToggle
      headerActions={[
        {id: 'capture', label: 'Capture', icon: Plus, shortcut: 'mod+shift+c', run: () => {}},
        {id: 'notifications', label: 'Notifications', icon: Bell, count: 3, run: () => {}},
      ]}
    >
      <div className="p-8">
        <h1 className="heading-1">Projects</h1>
        <p className="body text-muted-foreground mt-2">Main content area.</p>
      </div>
    </AppShell>
  ),
}

// The frame has the height of the viewport: sidebar and top bar stay, the main area scrolls.
export const LongContent: Story = {
  name: 'Long content scrolls in the main area',
  render: () => (
    <AppShell
      sidebar={<AppSidebar groups={groups} currentPath="/projects" header={({collapsed}) => <span className="body font-semibold">{collapsed ? 'A' : 'Acme'}</span>} />}
      headerStart={<Breadcrumbs className="hidden md:block" rootLabel="Home" items={[{label: 'Projects'}]} />}
    >
      <div className="flex flex-col gap-4 p-8">
        <h1 className="heading-1">Projects</h1>
        {Array.from({length: 40}, (_, index) => (
          <p key={index} className="body text-muted-foreground">
            Project {index + 1}: planned for the coming quarter.
          </p>
        ))}
      </div>
    </AppShell>
  ),
}
