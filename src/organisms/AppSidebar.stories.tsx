import type {Meta, StoryObj} from '@storybook/react-vite'
import {useMemo, useState} from 'react'
import {UiLinkProvider, type LinkComponent} from '../hooks/link-context'
import {SidebarProvider} from '../ui/sidebar'
import {AppSidebar, type SidebarNavGroup} from './AppSidebar'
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
      {label: 'Projects', href: '/projects', icon: <FolderKanban className="h-4 w-4" />, badge: 5},
      {label: 'Tasks', href: '/tasks', icon: <ListTodo className="h-4 w-4" />, badge: 12},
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
      header={({collapsed}) => (collapsed ? <span className="font-semibold">A</span> : <span className="body font-semibold">Acme</span>)}
      footer={() => <div className="caption text-muted-foreground">v1.0</div>}
    />
  ),
}

/** Content of its own below the navigation: here a list of folders with counts, left out in the icon rail. */
export const WithContent: Story = {
  render: () => (
    <AppSidebar
      groups={groups}
      currentPath="/projects"
      header={({collapsed}) => (collapsed ? <span className="font-semibold">A</span> : <span className="body font-semibold">Acme</span>)}
      content={({collapsed}) =>
        collapsed ? null : (
          <section aria-label="Folders" className="px-4 py-2">
            <p className="eyebrow pb-2 text-muted-foreground">Folders</p>
            <ul className="body-sm m-0 flex list-none flex-col gap-1 p-0">
              {[['Contracts', 121], ['Insurance', 108], ['Invoices', 97]].map(([name, count]) => (
                <li key={name} className="flex justify-between">
                  <span>{name}</span>
                  <span className="text-muted-foreground">{count}</span>
                </li>
              ))}
            </ul>
          </section>
        )
      }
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
        header={() => <span className="body font-semibold">Acme</span>}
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

