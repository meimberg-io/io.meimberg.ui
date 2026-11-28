'use client'

// The frame every example page stands in: the shell of an invented
// application with its navigation, breadcrumbs and user menu, and what the
// root layout of an app provides (German labels, tooltips, toasts).
//
// The examples import the library the way an application does: components
// through the root entry (`../index` for `@meimberg/ui`), fields and views
// through the entry without client code (`../collection` for
// `@meimberg/ui/collection`), icons and vendor primitives through their own
// (`@meimberg/ui/icons`, `@meimberg/ui/ui/*`).

import type {ReactNode} from 'react'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {
  AppShell,
  AppSidebar,
  Breadcrumbs,
  Logo,
  Toaster,
  UserMenu,
  type BreadcrumbEntry,
  type SidebarLinkComponent,
  type SidebarNavGroup,
} from '../index'
import {Building2, FolderKanban, LayoutDashboard, ListTodo, ReceiptText, Settings, Ticket, UserRound} from '../particles/icons'
import {TooltipProvider} from '../ui/tooltip'
import {CURRENT_USER, CURRENT_USER_EMAIL} from './directory'

export const APP_NAME = 'Musterwerk'

const NAVIGATION: SidebarNavGroup[] = [
  {
    label: 'Arbeit',
    items: [
      {label: 'Übersicht', href: '/', icon: <LayoutDashboard className="size-4" />},
      {label: 'Tickets', href: '/tickets', icon: <Ticket className="size-4" />},
      {label: 'Aufträge', href: '/auftraege', icon: <ReceiptText className="size-4" />},
      {label: 'Aufgaben', href: '/aufgaben', icon: <ListTodo className="size-4" />},
    ],
  },
  {
    label: 'Stammdaten',
    items: [
      {label: 'Kunden', href: '/kunden', icon: <Building2 className="size-4" />},
      {label: 'Projekte', href: '/projekte', icon: <FolderKanban className="size-4" />},
    ],
  },
  {
    items: [{label: 'Einstellungen', href: '/einstellungen', icon: <Settings className="size-4" />}],
  },
]

const AppMark = () => (
  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <rect width="32" height="32" rx="8" className="fill-primary" />
    <path d="M9 23V10l7 9 7-9v13" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="stroke-primary-foreground" />
  </svg>
)

// The examples have no router: a link shows its address and stays on the page.
const StaticLink: SidebarLinkComponent = ({href, onClick, children, ...rest}) => (
  <a
    href={href}
    {...rest}
    onClick={event => {
      event.preventDefault()
      onClick?.()
    }}
  >
    {children}
  </a>
)

export interface ExampleFrameProps {
  /** The path of the page in the invented application; marks the navigation entry. */
  currentPath: string
  /** The breadcrumbs after the application's name. */
  crumbs: BreadcrumbEntry[]
  children: ReactNode
}

export function ExampleFrame({currentPath, crumbs, children}: ExampleFrameProps) {
  return (
    <UiI18nProvider {...de}>
      <TooltipProvider>
        <AppShell
          sidebar={
            <AppSidebar
              groups={NAVIGATION}
              currentPath={currentPath}
              linkComponent={StaticLink}
              header={({collapsed}) => <Logo mark={<AppMark />} wordmark={APP_NAME} collapsed={collapsed} />}
              footer={({collapsed, closeMobile}) => (
                <UserMenu
                  name={CURRENT_USER.label}
                  email={CURRENT_USER_EMAIL}
                  collapsed={collapsed}
                  linkComponent={StaticLink}
                  onNavigate={closeMobile}
                  items={[
                    {label: 'Profil', href: '/profil', icon: UserRound},
                    {label: 'Einstellungen', href: '/einstellungen', icon: Settings},
                  ]}
                />
              )}
            />
          }
          headerStart={<Breadcrumbs className="hidden md:block" rootLabel={APP_NAME} rootHref="/" items={crumbs} linkComponent={StaticLink} />}
        >
          {children}
        </AppShell>
        <Toaster />
      </TooltipProvider>
    </UiI18nProvider>
  )
}
