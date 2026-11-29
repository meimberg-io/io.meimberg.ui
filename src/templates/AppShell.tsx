'use client'

// App frame: sidebar + top bar (trigger + slots) + main.
//
// Purely structural: provides the SidebarProvider, renders the consumer's
// sidebar on the left, a top bar with the off-canvas trigger and two slots
// (`headerStart`, e.g. breadcrumbs; `headerEnd`, e.g. action buttons) and the
// scrollable main area. No content padding — pages bring their own (e.g. via
// PageContainer).
//
// The frame has the height of the viewport and the main area scrolls, not the
// document. The main area therefore has a definite height: a page can fill it
// (`ListPage` with `layout="fill"`) and scroll only its content. While the
// main area scrolls it is a tab stop, so the keyboard can scroll a page that
// has nothing focusable in it.

import {useEffect, useRef, type ReactNode, type RefObject} from 'react'
import {SidebarProvider, SidebarTrigger} from '../ui/sidebar'
import {useLabels} from '../i18n/context'
import {cn} from '../lib/cn'

export interface AppShellLabels {
  /** Accessible name of the sidebar toggle in the top bar. */
  toggleSidebar: string
}

const defaultLabels: AppShellLabels = {
  toggleSidebar: 'Toggle sidebar',
}

export interface AppShellProps {
  /** Configured <AppSidebar> (or a custom sidebar). */
  sidebar: ReactNode
  /** Top bar next to the trigger (e.g. breadcrumbs). */
  headerStart?: ReactNode
  /** Top bar, right side (e.g. action buttons). */
  headerEnd?: ReactNode
  children: ReactNode
  /** Extra classes for the frame (`flex h-svh w-full`). */
  className?: string
  labels?: Partial<AppShellLabels>
}

/**
 * Makes the element a tab stop while its content is higher than the element, so that a keyboard can scroll it.
 *
 * Writes the attribute on the element, never React state: a state update in the frame while streamed Suspense
 * boundaries below it are still dehydrated makes React render them on the client and drop the server HTML.
 */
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

export function AppShell({sidebar, headerStart, headerEnd, children, className, labels}: AppShellProps) {
  const l = useLabels('appShell', defaultLabels, labels)
  const mainRef = useRef<HTMLElement>(null)
  useTabStopWhileScrolling(mainRef)
  return (
    <SidebarProvider>
      <div className={cn('flex h-svh w-full', className)}>
        {sidebar}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface-1 px-4">
            <SidebarTrigger
              className="text-muted-foreground hover:text-foreground"
              aria-label={l.toggleSidebar}
              title={l.toggleSidebar}
            />
            {headerStart}
            {headerEnd ? <div className="ml-auto flex shrink-0 items-center gap-2">{headerEnd}</div> : null}
          </header>
          {/* `relative`: what is positioned inside a page (visually hidden inputs and texts) scrolls with the main area and does not grow the document. */}
          <main
            ref={mainRef}
            className="relative min-h-0 flex-1 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
