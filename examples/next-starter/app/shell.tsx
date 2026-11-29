'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  AppShell,
  AppSidebar,
  Breadcrumbs,
  ThemeToggle,
  UserMenu,
  type BreadcrumbEntry,
  type SidebarNavGroup,
} from '@meimberg/ui'
import { House, ListTodo, Server, Settings } from '@meimberg/ui/icons'

const groups: SidebarNavGroup[] = [
  {
    label: 'Navigation',
    items: [
      { label: 'Home', href: '/', icon: <House className="h-4 w-4" /> },
      { label: 'Anfragen', href: '/requests', icon: <ListTodo className="h-4 w-4" /> },
      { label: 'Anfragen (Server)', href: '/requests-server', icon: <Server className="h-4 w-4" /> },
      { label: 'Streaming', href: '/streaming', icon: <Server className="h-4 w-4" /> },
      { label: 'Settings', href: '/settings', icon: <Settings className="h-4 w-4" /> },
    ],
  },
]

const titles: Record<string, string> = {
  '/': 'Home',
  '/requests': 'Anfragen',
  '/requests-server': 'Anfragen (Server)',
  '/streaming': 'Streaming',
  '/settings': 'Settings',
}

/** The trail to the current page; a request and the form that creates one stand below the list. */
function crumbsOf(path: string): BreadcrumbEntry[] {
  const request = /^\/requests\/([^/]+)$/.exec(path)
  if (request === null) return [{ label: titles[path] ?? path }]
  return [{ label: titles['/requests'], href: '/requests' }, { label: request[1] === 'new' ? 'Anfrage anlegen' : decodeURIComponent(request[1]) }]
}

export interface ShellNotification {
  id: string
  title: string
}

export function Shell({ notifications, children }: { notifications: ShellNotification[]; children: ReactNode }) {
  const path = usePathname()
  const crumbs = crumbsOf(path)

  return (
    <AppShell
      sidebar={
        <AppSidebar
          groups={groups}
          currentPath={path}
          linkComponent={Link}
          header={({ collapsed }) => <span className="heading-3">{collapsed ? 'S' : 'Starter'}</span>}
          footer={({ collapsed, closeMobile }) => (
            <UserMenu
              name="Ada Lovelace"
              email="ada@example.com"
              collapsed={collapsed}
              linkComponent={Link}
              onNavigate={closeMobile}
              items={[{ label: 'Settings', href: '/settings', icon: Settings }]}
            />
          )}
        />
      }
      headerStart={<Breadcrumbs rootLabel="Starter" rootHref="/" items={crumbs} linkComponent={Link} />}
      headerEnd={
        <>
          <span className="caption text-muted-foreground" title={notifications[0]?.title}>
            {notifications.length} Meldungen
          </span>
          <ThemeToggle />
        </>
      }
    >
      {children}
    </AppShell>
  )
}
