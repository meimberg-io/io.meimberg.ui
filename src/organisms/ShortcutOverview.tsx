'use client'

// ShortcutOverview — the keys that work where the user stands, opened with `?`
// or from the command palette. It lists the shortcuts of the scopes in front
// of the focus at the moment it opens, in three groups: the keys of the whole
// app, the fixed keys of the page type in front, and the app's own actions
// with a shortcut. A key two scopes name appears once, as the one that wins.
// Keys print in the notation of the platform.

import {useCallback, useEffect, useId, useRef, useState} from 'react'
import {Kbd} from '../particles/Kbd'
import {useShortcuts} from '../hooks/use-shortcuts'
import {useLabels} from '../i18n/context'
import {DEFAULT_SHORTCUT_LABELS} from '../internal/keyboard/labels'
import {focusOrigin, shortcutsFor, subscribeKeyboardDialogs, type Shortcut, type ShortcutGroup} from '../internal/keyboard/registry'
import {Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle} from '../ui/dialog'

export interface ShortcutOverviewLabels {
  title: string
  description: string
  empty: string
}

export const DEFAULT_SHORTCUT_OVERVIEW_LABELS: ShortcutOverviewLabels = {
  title: 'Keyboard shortcuts',
  description: 'The keys that work on this page.',
  empty: 'No shortcuts here.',
}

export interface ShortcutOverviewProps {
  /** The key that opens the overview; `false` for none. Default `?`. */
  shortcut?: string | false
  /** Controlled open state; uncontrolled when omitted. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  labels?: Partial<ShortcutOverviewLabels>
}

const GROUPS: readonly ShortcutGroup[] = ['page', 'actions', 'general']

export function ShortcutOverview({shortcut = '?', open: givenOpen, onOpenChange, labels}: ShortcutOverviewProps) {
  const l = useLabels('shortcutOverview', DEFAULT_SHORTCUT_OVERVIEW_LABELS, labels)
  const keys = useLabels('shortcuts', DEFAULT_SHORTCUT_LABELS)
  const [ownOpen, setOwnOpen] = useState(false)
  const controlled = givenOpen !== undefined
  const open = controlled ? givenOpen : ownOpen
  const [shortcuts, setShortcuts] = useState<Shortcut[]>([])
  const [origin, setOrigin] = useState<Element | null>(null)
  const id = useId()

  // Read in the render that opens the overview, before the dialog takes the focus.
  const [shownOpen, setShownOpen] = useState(open)
  if (open !== shownOpen) {
    setShownOpen(open)
    if (open) {
      const from = focusOrigin()
      setOrigin(from)
      setShortcuts(shortcutsFor(from))
    }
  }

  const latest = useRef({open, controlled, onOpenChange})
  useEffect(() => {
    latest.current = {open, controlled, onOpenChange}
  })
  const setOpen = useCallback((next: boolean) => {
    if (!latest.current.controlled) setOwnOpen(next)
    latest.current.onOpenChange?.(next)
  }, [])

  useShortcuts(shortcut === false ? [] : [{id: 'shortcut-overview', shortcut, label: keys.overview, group: 'general', run: () => setOpen(true)}])
  useEffect(() => subscribeKeyboardDialogs(request => request.kind === 'overview' && setOpen(true)), [setOpen])

  const groupLabel: Record<ShortcutGroup, string> = {general: keys.general, page: keys.page, actions: keys.actions}
  const groups = GROUPS.map(group => ({group, entries: shortcuts.filter(entry => (entry.group ?? 'page') === group)})).filter(entry => entry.entries.length > 0)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        data-slot="shortcut-overview"
        className="max-h-[85dvh] gap-5 overflow-y-auto sm:max-w-md"
        onCloseAutoFocus={event => {
          // Opened by a key, the overview has no trigger to return to: the focus goes back where it was.
          if (origin instanceof HTMLElement && origin.isConnected) {
            event.preventDefault()
            origin.focus()
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{l.title}</DialogTitle>
          <DialogDescription>{l.description}</DialogDescription>
        </DialogHeader>
        {groups.length === 0 ? (
          <p className="body-sm text-muted-foreground">{l.empty}</p>
        ) : (
          groups.map(({group, entries}) => (
            <section key={group} aria-labelledby={`${id}-${group}`} data-group={group} className="flex flex-col gap-1">
              <h3 id={`${id}-${group}`} className="caption font-medium text-muted-foreground">
                {groupLabel[group]}
              </h3>
              <dl className="flex flex-col">
                {entries.map(entry => (
                  <div key={entry.id} className="flex min-h-9 items-center justify-between gap-4 border-b border-border/60 last:border-b-0">
                    <dt className="body-sm text-foreground">{entry.label}</dt>
                    <dd>
                      <Kbd shortcut={entry.shortcut} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))
        )}
      </DialogContent>
    </Dialog>
  )
}
