'use client'

// The frame every example page stands in: the shell of an invented
// application with its navigation, breadcrumbs and user menu, the command
// palette with a records search over the example data, and what the root
// layout of an app provides (German labels, tooltips, toasts).
//
// The examples import the library the way an application does: components
// through the root entry (`../index` for `@meimberg/ui`), fields and views
// through the entry without client code (`../collection` for
// `@meimberg/ui/collection`), icons and vendor primitives through their own
// (`@meimberg/ui/icons`, `@meimberg/ui/ui/*`).

import type {AnchorHTMLAttributes, ReactNode} from 'react'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {
  ActionConfirmHostProvider,
  AppShell,
  AppSidebar,
  Breadcrumbs,
  Logo,
  Toaster,
  UiCurrentPersonProvider,
  UiLinkProvider,
  type BreadcrumbEntry,
  type SidebarNavGroup,
} from '../index'
import {LayoutDashboard, ListTodo, ReceiptText, Rocket, Settings, Ticket, UserRound} from '../particles/icons'
import {TooltipProvider} from '../ui/tooltip'
import {tasks} from './aufgabenliste/data'
import {orders} from './auftragsliste/data'
import {RUNNING_STATUSES} from './auftragsliste/fields'
import {ContextGlyph} from './ContextGlyph'
import {CONTEXTS} from './contexts'
import {CURRENT_USER, CURRENT_USER_EMAIL} from './directory'
import {tickets} from './ticketliste/data'
import {isOpen} from './ticketliste/fields'
import {undertakings} from './vorhaben/data'
import {RECENT_RECORDS, searchExamples} from './search'

export const APP_NAME = 'Musterwerk'

const count = (value: number) => value

/** What the navigation counts: the open work of the signed-in user and the running records. */
const COUNTS = {
  tickets: tickets.filter(ticket => isOpen(ticket) && ticket.assignee?.id === CURRENT_USER.id).length,
  orders: orders.filter(order => RUNNING_STATUSES.includes(order.status)).length,
  tasks: tasks.filter(task => !task.done).length,
  undertakings: undertakings.filter(undertaking => undertaking.status !== 'done').length,
}

const NAVIGATION: SidebarNavGroup[] = [
  {
    label: 'Arbeit',
    items: [
      {label: 'Tickets', href: '/tickets', icon: <Ticket className="size-4" />, badge: count(COUNTS.tickets)},
      {label: 'Aufträge', href: '/auftraege', icon: <ReceiptText className="size-4" />, badge: count(COUNTS.orders)},
      {label: 'Aufgaben', href: '/aufgaben', icon: <ListTodo className="size-4" />, badge: count(COUNTS.tasks)},
      {label: 'Vorhaben', href: '/vorhaben', icon: <Rocket className="size-4" />, badge: count(COUNTS.undertakings)},
    ],
  },
  {
    label: 'Bereiche',
    items: [
      {label: 'Alle Bereiche', href: '/bereiche', icon: <LayoutDashboard className="size-4" />},
      ...CONTEXTS.map(context => ({
        label: context.label,
        href: `/bereiche/${context.value}`,
        icon: <ContextGlyph context={context.value} className="size-5" />,
      })),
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

/**
 * The link of the examples, set once for the frame: navigation, breadcrumbs,
 * menus, actions and row links render through it. The examples have no
 * router: a link shows its address and stays on the page.
 */
export function StaticLink({onClick, children, ...rest}: AnchorHTMLAttributes<HTMLAnchorElement> & {href: string}) {
  return (
    <a
      {...rest}
      onClick={event => {
        event.preventDefault()
        onClick?.(event)
      }}
    >
      {children}
    </a>
  )
}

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
      <UiLinkProvider linkComponent={StaticLink}>
        <UiCurrentPersonProvider currentPerson={CURRENT_USER}>
        <TooltipProvider>
          <ActionConfirmHostProvider>
            <AppShell
              commandPalette={{search: searchExamples, recent: RECENT_RECORDS}}
              sidebar={
                <AppSidebar
                  groups={NAVIGATION}
                  currentPath={currentPath}
                  // The exact path is the active entry: the areas live under the entry that lists all of them.
                  isActive={(href, path) => href === path}
                  header={({collapsed}) => <Logo mark={<AppMark />} wordmark={APP_NAME} collapsed={collapsed} />}
                />
              }
              headerStart={<Breadcrumbs className="flex-1" rootLabel={APP_NAME} rootHref="/" items={crumbs} />}
              userMenu={{
                name: CURRENT_USER.label,
                email: CURRENT_USER_EMAIL,
                items: [
                  {label: 'Profil', href: '/profil', icon: UserRound},
                  {label: 'Einstellungen', href: '/einstellungen', icon: Settings},
                ],
              }}
            >
              {children}
            </AppShell>
          </ActionConfirmHostProvider>
          <Toaster />
        </TooltipProvider>
        </UiCurrentPersonProvider>
      </UiLinkProvider>
    </UiI18nProvider>
  )
}
