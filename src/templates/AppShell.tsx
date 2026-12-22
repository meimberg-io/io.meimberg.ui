'use client'

// App frame: sidebar + top bar (trigger + slots) + main.
//
// Purely structural: provides the SidebarProvider, renders the consumer's
// sidebar on the left, a top bar with the off-canvas trigger, `headerStart`
// (e.g. breadcrumbs) and the end of the bar, and the scrollable main area. No
// content padding — pages bring their own (e.g. via PageContainer).
//
// The end of the top bar is a zone (E-08): the app's actions as data
// (`headerActions`), shown as icon buttons in the size of the bar and offered
// by the command palette, then the named exits `themeToggle` and `userMenu`,
// which the bar renders in its size as well.
//
// The frame has the height of the viewport and the main area scrolls, not the
// document. The main area therefore has a definite height: a page can fill it
// (`ListPage` with `layout="fill"`) and scroll only its content. While the
// main area scrolls it is a tab stop, so the keyboard can scroll a page that
// has nothing focusable in it.
//
// Keyboard: the frame mounts the command palette (Cmd+K or Ctrl+K) and the
// shortcut overview (`?`) once for the app, and the link the keyboard
// navigates through. Cmd+B or Ctrl+B toggles the sidebar, except while typing. The palette offers the navigation of the `AppSidebar`
// and the actions of the page in front; `commandPalette` adds the records
// search of the app, or `false` leaves palette and overview out.

import {useEffect, useRef, type CSSProperties, type ReactNode, type RefObject} from 'react'
import {SidebarProvider, SidebarTrigger, useSidebar} from '../ui/sidebar'
import {useActionShortcuts, useShortcuts} from '../hooks/use-shortcuts'
import {visibleActions, type Action} from '../lib/actions'
import {ThemeToggle} from '../atoms/ThemeToggle'
import {ActionButton} from '../atoms/ActionButton'
import {UserMenu, type UserMenuProps} from '../molecules/UserMenu'
import {useLabels} from '../i18n/context'
import {cn} from '../lib/cn'
import {ChildSlot} from '../internal/child-slot'
import {DEFAULT_SHORTCUT_LABELS} from '../internal/keyboard/labels'
import {LinkNavigator} from '../internal/keyboard/LinkNavigator'
import {CommandPalette, type CommandPaletteProps} from '../organisms/CommandPalette'
import {ShortcutOverview} from '../organisms/ShortcutOverview'

export interface AppShellLabels {
  /** Accessible name of the sidebar toggle in the top bar. */
  toggleSidebar: string
  /** The heading of the top bar's actions in the command palette. */
  appActions: string
}

const defaultLabels: AppShellLabels = {
  toggleSidebar: 'Toggle sidebar',
  appActions: 'App',
}

/** The width of the sidebar with `sidebarWidth="wide"`. */
const SIDEBAR_WIDTH_WIDE = '20rem'

export interface AppShellProps {
  /** Configured <AppSidebar> (or a custom sidebar). */
  sidebar: ReactNode
  /** Top bar next to the trigger (e.g. breadcrumbs). */
  headerStart?: ReactNode
  /**
   * Actions of the app in the top bar, e.g. capture or notifications: icon buttons in the size of the bar with the
   * label as tooltip, a `count` beside the icon. They run on their `shortcut` and the command palette offers them.
   */
  headerActions?: Action[]
  /** Shows the theme switch at the end of the top bar, in the size of the bar. */
  themeToggle?: boolean
  /** The user menu at the end of the top bar, as `UserMenu placement="header"`; in the sidebar it goes into its footer. */
  userMenu?: Omit<UserMenuProps, 'placement' | 'collapsed'>
  children: ReactNode
  /** Extra classes for the frame (`flex h-svh w-full`). */
  className?: string
  /**
   * Width of the sidebar from `md` on: `default` (16rem), or `wide` (20rem) for a sidebar that holds more than the
   * navigation, e.g. a folder tree whose names would be cut short. Below `md` the sidebar is a sheet of its own width.
   */
  sidebarWidth?: 'default' | 'wide'
  /**
   * The command palette of the app, e.g. `{search: searchRecords, recent}`; `false` mounts neither palette nor
   * shortcut overview, for an app that mounts its own. Default: the palette with navigation and page actions.
   */
  commandPalette?: Omit<CommandPaletteProps, 'open' | 'onOpenChange'> | false
  labels?: Partial<AppShellLabels>
}

/** Makes the element a tab stop while its content is higher than the element, so that a keyboard can scroll it. */
function useTabStopWhileScrolling(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => {
      if (element.scrollHeight > element.clientHeight + 1) element.setAttribute('tabindex', '0')
      else element.removeAttribute('tabindex')
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    // The size of the area and of the page inside it: either changes whether it scrolls.
    const observer = new ResizeObserver(measure)
    const observe = () => {
      observer.disconnect()
      observer.observe(element)
      for (const child of Array.from(element.children)) observer.observe(child)
    }
    observe()
    const children = new MutationObserver(() => {
      observe()
      measure()
    })
    children.observe(element, {childList: true})
    return () => {
      observer.disconnect()
      children.disconnect()
    }
  }, [ref])
}

/** The key that toggles the sidebar, as the vendor sidebar names it (`SIDEBAR_KEYBOARD_SHORTCUT`). */
const SIDEBAR_SHORTCUT = 'mod+b'

/** Cmd+B or Ctrl+B toggles the sidebar, except where typing goes: there it belongs to the field, e.g. bold in an editor. */
function SidebarKey() {
  const {toggleSidebar} = useSidebar()
  const keys = useLabels('shortcuts', DEFAULT_SHORTCUT_LABELS)
  useShortcuts([{id: 'sidebar', shortcut: SIDEBAR_SHORTCUT, label: keys.sidebar, group: 'general', whileTyping: false, run: () => toggleSidebar()}])
  return null
}

export function AppShell({sidebar, headerStart, headerActions, themeToggle = false, userMenu, children, className, sidebarWidth = 'default', commandPalette = {}, labels}: AppShellProps) {
  const l = useLabels('appShell', defaultLabels, labels)
  const mainRef = useRef<HTMLElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  useTabStopWhileScrolling(mainRef)
  const actions = visibleActions(headerActions)
  useActionShortcuts(actions, {ref: endRef, id: 'app', label: l.appActions})
  const hasEnd = actions.length > 0 || themeToggle || userMenu !== undefined
  return (
    <SidebarProvider keyboardShortcut={false} style={sidebarWidth === 'wide' ? ({'--sidebar-width': SIDEBAR_WIDTH_WIDE} as CSSProperties) : undefined}>
      <SidebarKey />
      <div className={cn('flex h-svh w-full', className)}>
        <ChildSlot>{sidebar}</ChildSlot>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface-1 px-4">
            <SidebarTrigger
              className="text-muted-foreground hover:text-foreground"
              aria-label={l.toggleSidebar}
              title={l.toggleSidebar}
            />
            <ChildSlot>{headerStart}</ChildSlot>
            {hasEnd ? (
              <div ref={endRef} data-slot="top-bar-end" className="ml-auto flex shrink-0 items-center gap-2">
                {actions.length > 0 && (
                  <div data-slot="top-bar-actions" className="flex items-center gap-1">
                    {actions.map(action => (
                      <ActionButton key={action.id} action={action} iconOnly variant="ghost" size="md" />
                    ))}
                  </div>
                )}
                {themeToggle && <ThemeToggle size="md" />}
                {userMenu !== undefined && <UserMenu {...userMenu} placement="header" />}
              </div>
            ) : null}
          </header>
          {/* `relative`: what is positioned inside a page (visually hidden inputs and texts) scrolls with the main area and does not grow the document. */}
          <main
            ref={mainRef}
            className="relative min-h-0 flex-1 overflow-auto [scrollbar-gutter:stable] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <ChildSlot>{children}</ChildSlot>
          </main>
        </div>
      </div>
      <LinkNavigator />
      {commandPalette !== false && (
        <>
          <CommandPalette {...commandPalette} />
          <ShortcutOverview />
        </>
      )}
    </SidebarProvider>
  )
}
