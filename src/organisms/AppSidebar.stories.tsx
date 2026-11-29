import type {Meta, StoryObj} from '@storybook/react-vite'
import {useMemo, useState} from 'react'
import {UiLinkProvider, type LinkComponent} from '../hooks/link-context'
import {SidebarProvider} from '../ui/sidebar'
import {AppSidebar, type SidebarNavGroup} from './AppSidebar'
import {Badge} from '../atoms/Badge'
import {House, FolderKanban, ListTodo, Settings} from '../particles/icons'

const meta: Meta<typeof AppSidebar> = {
  title: '06 Organisms/AppSidebar',
  component: AppSidebar,
  parameters: {layout: 'fullscreen'},
  decorators: [
    Story => (
      <SidebarProvider>
        <div style={{display: 'flex', minHeight: 400}}>
          <Story />
        </div>
      </SidebarProvider>
    ),
  ],
}
export default meta

type Story = StoryObj<typeof meta>

const groups: SidebarNavGroup[] = [
  {
    label: 'Workspace',
    items: [
      {label: 'Home', href: '/', icon: <House className="h-4 w-4" />},
      {label: 'Projects', href: '/projects', icon: <FolderKanban className="h-4 w-4" />, badge: <Badge compact>5</Badge>},
      {label: 'Tasks', href: '/tasks', icon: <ListTodo className="h-4 w-4" />, badge: <Badge compact>12</Badge>},
    ],
  },
  {
    items: [{label: 'Settings', href: '/settings', icon: <Settings className="h-4 w-4" />}],
  },
]

export const Default: Story = {
  render: () => (
    <AppSidebar
      groups={groups}
      currentPath="/projects"
      header={({collapsed}) => (collapsed ? <span className="font-bold">A</span> : <span className="body font-bold">Acme</span>)}
      footer={() => <div className="caption text-muted-foreground">v1.0</div>}
    />
  ),
}

/** A link component as a router provides it: it navigates in place instead of loading the address. */
function routerLink(navigate: (href: string) => void): LinkComponent {
  return function RouterLink({onClick, ...rest}) {
    return (
      <a
        {...rest}
        onClick={event => {
          event.preventDefault()
          onClick?.(event)
          navigate(rest.href)
        }}
      />
    )
  }
}

function ProvidedLinkSidebar() {
  const [path, setPath] = useState('/projects')
  const link = useMemo(() => routerLink(setPath), [])
  return (
    <UiLinkProvider linkComponent={link}>
      <AppSidebar
        groups={groups}
        currentPath={path}
        header={() => <span className="body font-bold">Acme</span>}
        footer={() => <div className="caption text-muted-foreground">Router: {path}</div>}
      />
    </UiLinkProvider>
  )
}

/**
 * The link component set once for the app (`UiProviders linkComponent`, gap 60): the navigation renders through it
 * without a `linkComponent` of its own, as breadcrumbs, user menu, actions and row links do.
 */
export const LinkFromProviders: Story = {
  render: () => <ProvidedLinkSidebar />,
}

