'use client'

// CommandPalette — one search field for everything the app can do from where
// the user stands (R-24), on `cmdk`. Cmd+K or Ctrl+K opens and closes it.
//
// It lists, in this order: the records the user opened last (`recent`, while
// nothing is typed); the actions of the scopes in front of the focus, the
// innermost first, e.g. the open entry, the selection, the list and the page;
// the navigation of the `AppSidebar`; the records the app finds for the typed
// text (`search`); and the shortcut overview. What the scopes offer is read
// when the palette opens, so it shows the actions of that moment.
//
// Typing filters actions and navigation in the palette and asks `search` for
// records, debounced; a newer query aborts the older one through its signal.
// An action with sub-actions opens them as a page of their own; Backspace in
// the empty field goes back. Choosing an entry closes the palette, hands the
// focus back to where it was and then runs the entry, so a dialog the action
// opens takes the focus from there.

import {useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode} from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import {Command, defaultFilter} from 'cmdk'
import {Kbd} from '../particles/Kbd'
import {useShortcuts} from '../hooks/use-shortcuts'
import {useLabels} from '../i18n/context'
import {useAsyncItems} from '../atoms/internal/useAsyncItems'
import {DEFAULT_SHORTCUT_LABELS} from '../internal/keyboard/labels'
import {
  commandsFor,
  focusOrigin,
  navigateTo,
  navigationFor,
  requestKeyboardDialog,
  subscribeKeyboardDialogs,
  type CommandNavigationGroup,
  type CommandSource,
  type PaletteRequest,
} from '../internal/keyboard/registry'
import {isActionDisabled, subActions, type Action} from '../lib/actions'
import {matchesShortcut} from '../lib/shortcut'
import {AlertTriangle, ArrowLeft, ChevronRight, Keyboard, Search} from '../particles/icons'

export interface CommandPaletteLabels {
  /** Accessible name of the dialog and of its list. */
  title: string
  placeholder: string
  /** Heading of the navigation of the app. */
  navigation: string
  /** Heading of the records `search` finds, unless a record names its own `group`. */
  records: string
  /** Heading of `recent`. */
  recent: string
  /** Heading of the palette's own entries, such as the shortcut overview. */
  general: string
  empty: string
  searching: string
  searchFailed: string
  retry: string
  /** Accessible name of the button that leaves the sub-actions of an action. */
  back: string
}

export const DEFAULT_COMMAND_PALETTE_LABELS: CommandPaletteLabels = {
  title: 'Command palette',
  placeholder: 'Type a command or search…',
  navigation: 'Go to',
  records: 'Records',
  recent: 'Recent',
  general: 'General',
  empty: 'Nothing found.',
  searching: 'Searching…',
  searchFailed: 'The search failed.',
  retry: 'Try again',
  back: 'Back',
}

/** A record the palette offers: what `search` finds or `recent` lists. */
export interface CommandRecord {
  /** Stable key, unique among the records of one answer. */
  id: string
  label: string
  /** A line beside the label, e.g. the number and the status. */
  description?: string
  /** Pre-rendered leading icon or avatar. */
  icon?: ReactNode
  /** Where choosing the record goes, through the app's link component. */
  href?: string
  /** With `href`: opens in a new tab. */
  external?: boolean
  /** Runs instead of following `href`. */
  run?: () => void
  /** Heading the record stands under; default the label `records`. */
  group?: string
}

/**
 * Finds records for the typed text, e.g. through the app's search endpoint. It runs debounced; a newer query aborts
 * the older one through `signal`, and an answer to an aborted query is dropped.
 */
export type CommandSearch = (query: string, options: {signal: AbortSignal}) => Promise<readonly CommandRecord[]>

export interface CommandPaletteProps {
  /** The records search; without it the palette offers actions and navigation only. */
  search?: CommandSearch
  /** Records offered while nothing is typed, e.g. the ones the user opened last. */
  recent?: readonly CommandRecord[]
  /** Delay after the last keystroke before `search` runs, in ms. Default 200. */
  searchDelay?: number
  /** The key that opens and closes the palette; `false` for none. Default `mod+k`. */
  shortcut?: string | false
  /** Controlled open state; uncontrolled when omitted. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  labels?: Partial<CommandPaletteLabels>
}

/** What the palette offers, read from the scopes in front when it opens, and where the focus was then. */
interface Offer {
  origin: Element | null
  commands: CommandSource[]
  navigation: CommandNavigationGroup[]
}

interface SubPage {
  source: CommandSource
  action: Action
}

const NO_RECORDS: readonly CommandRecord[] = []

const ITEM_CLASS =
  'flex min-h-9 cursor-pointer select-none items-center gap-2.5 rounded-md px-2.5 py-1.5 body-sm text-foreground outline-none data-[selected=true]:bg-surface-hover data-[selected=true]:text-surface-hover-foreground data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground'

const GROUP_CLASS =
  'py-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:caption [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground'

/** Scores an entry by its keywords, what it is called; its value is an internal key and would match stray letters. */
const filterByKeywords = (_value: string, search: string, keywords?: string[]) => defaultFilter('', search, keywords)

function readOffer(): Offer {
  const origin = focusOrigin()
  return {origin, commands: commandsFor(origin), navigation: navigationFor(origin)}
}

export function CommandPalette({search, recent, searchDelay = 200, shortcut = 'mod+k', open: givenOpen, onOpenChange, labels}: CommandPaletteProps) {
  const l = useLabels('commandPalette', DEFAULT_COMMAND_PALETTE_LABELS, labels)
  const keys = useLabels('shortcuts', DEFAULT_SHORTCUT_LABELS)
  const [ownOpen, setOwnOpen] = useState(false)
  const controlled = givenOpen !== undefined
  const open = controlled ? givenOpen : ownOpen
  const [offer, setOffer] = useState<Offer>({origin: null, commands: [], navigation: []})
  const [subPage, setSubPage] = useState<SubPage | null>(null)
  const [query, setQuery] = useState('')
  const list = useRef<HTMLDivElement>(null)
  // What runs once the palette has closed and handed the focus back.
  const pending = useRef<(() => void) | null>(null)
  const input = useRef<HTMLInputElement>(null)

  // A palette opened from outside reads what the scopes offer in the render that opens it, before the focus moves.
  const [shownOpen, setShownOpen] = useState(open)
  if (open !== shownOpen) {
    setShownOpen(open)
    if (open) {
      setOffer(readOffer())
      setSubPage(null)
      setQuery('')
    }
  }

  const latest = useRef({open, controlled, onOpenChange})
  useEffect(() => {
    latest.current = {open, controlled, onOpenChange}
  })
  const setOpen = useCallback((next: boolean, request?: PaletteRequest) => {
    const current = latest.current
    if (next && request?.kind === 'palette' && request.source !== undefined && request.action !== undefined) {
      setOffer(readOffer())
      setSubPage({source: request.source, action: request.action})
      setQuery('')
      setShownOpen(true)
    }
    if (!current.controlled) setOwnOpen(next)
    current.onOpenChange?.(next)
  }, [])

  useShortcuts(
    shortcut === false
      ? []
      : [{id: 'command-palette', shortcut, label: keys.palette, group: 'general', run: () => setOpen(!latest.current.open)}],
  )
  useEffect(() => subscribeKeyboardDialogs(request => request.kind === 'palette' && setOpen(true, request)), [setOpen])

  const searching = search !== undefined && open && subPage === null && query.trim() !== ''
  const records = useAsyncItems<CommandRecord>({loadItems: search === undefined ? undefined : (text, signal) => search(text.trim(), {signal}), active: searching, query, delay: searchDelay, initialItems: NO_RECORDS})


  const choose = (run: () => void) => {
    pending.current = run
    setOpen(false)
  }

  const onContentKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    // The palette is a layer of its own: its key closes it from in there.
    if (shortcut !== false && matchesShortcut(shortcut, event.nativeEvent)) {
      event.preventDefault()
      setOpen(false)
    }
  }

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && query === '' && subPage !== null) {
      event.preventDefault()
      setSubPage(null)
    }
    // cmdk runs only the entry it has selected. Entries that appear while a search is typed, such as the records
    // `search` answers with, or the sub-actions of a page, render before cmdk selects one, so Enter in that moment
    // runs the first entry that can be chosen.
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      const root = list.current
      if (root === null || root.querySelector('[cmdk-item][aria-selected="true"]') !== null) return
      const first = root.querySelector<HTMLElement>('[cmdk-item]:not([aria-disabled="true"])')
      if (first === null) return
      event.preventDefault()
      first.click()
    }
  }

  const actionItem = (source: CommandSource, action: Action) => {
    const children = subActions(action)
    const disabled = isActionDisabled(action)
    const Icon = action.icon
    return (
      <Command.Item
        key={`${source.id}:${action.id}`}
        value={`${source.id}:${action.id}`}
        keywords={[action.label, source.label]}
        disabled={disabled}
        className={ITEM_CLASS}
        onSelect={() => {
          if (children !== null) {
            setSubPage({source, action})
            setQuery('')
            input.current?.focus()
            return
          }
          choose(() => source.run(action))
        }}
      >
        {Icon !== undefined ? <Icon aria-hidden /> : <span aria-hidden className="size-4 shrink-0" />}
        <span className="min-w-0 flex-1 truncate">{action.label}</span>
        {typeof action.disabled === 'string' && <span className="caption truncate text-muted-foreground">{action.disabled}</span>}
        {action.shortcut !== undefined && <Kbd shortcut={action.shortcut} variant="quiet" aria-hidden />}
        {children !== null && <ChevronRight aria-hidden />}
      </Command.Item>
    )
  }

  const recordItem = (record: CommandRecord, prefix: string) => (
    <Command.Item
      key={`${prefix}:${record.id}`}
      value={`${prefix}:${record.id}`}
      // The app found the record for the typed text: it matches, whatever cmdk scores its label.
      keywords={[record.label, record.description ?? '', query]}
      forceMount={prefix === 'record'}
      className={ITEM_CLASS}
      onSelect={() =>
        choose(() => {
          if (record.run !== undefined) record.run()
          else if (record.href !== undefined) navigateTo(record.href, record.external === true)
        })
      }
    >
      {record.icon != null ? <span aria-hidden className="flex size-4 shrink-0 items-center justify-center">{record.icon}</span> : <span aria-hidden className="size-4 shrink-0" />}
      <span className="min-w-0 flex-1 truncate">{record.label}</span>
      {record.description !== undefined && <span className="caption max-w-[45%] truncate text-muted-foreground">{record.description}</span>}
    </Command.Item>
  )

  const found = records.settled && subPage === null ? records.items : NO_RECORDS

  // cmdk selects the first entry when the typed text changes, not when records arrive later or a page of sub-actions
  // opens; the entry it chose may be gone by then. Home, cmdk's own key, then selects the first entry, so its
  // `aria-activedescendant` follows too. It runs a frame later, once cmdk has filtered and sorted the new entries.
  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => {
      const root = list.current
      if (root === null || root.querySelector('[cmdk-item][aria-selected="true"]') !== null || root.querySelector('[cmdk-item]') === null) return
      input.current?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Home', bubbles: true, cancelable: true}))
    })
    return () => cancelAnimationFrame(frame)
  }, [open, found, subPage])
  let body: ReactNode
  if (subPage !== null) {
    const children = subActions(subPage.action) ?? []
    body = (
      <Command.Group heading={subPage.action.label} className={GROUP_CLASS}>
        {children.map(action => actionItem(subPage.source, action))}
      </Command.Group>
    )
  } else {
    const groups = new Map<string, CommandRecord[]>()
    for (const record of found) {
      const heading = record.group ?? l.records
      groups.set(heading, [...(groups.get(heading) ?? []), record])
    }
    const navigation = offer.navigation.flatMap(group => group.items.map(item => ({...item, group: group.label})))
    body = (
      <>
        {query === '' && recent !== undefined && recent.length > 0 && (
          <Command.Group heading={l.recent} className={GROUP_CLASS}>
            {recent.map(record => recordItem(record, 'recent'))}
          </Command.Group>
        )}
        {offer.commands.map(source => (
          <Command.Group key={source.id} heading={source.label} className={GROUP_CLASS}>
            {source.actions.map(action => actionItem(source, action))}
          </Command.Group>
        ))}
        {navigation.length > 0 && (
          <Command.Group heading={l.navigation} className={GROUP_CLASS}>
            {navigation.map(item => (
              <Command.Item
                key={`nav:${item.href}`}
                value={`nav:${item.href}`}
                keywords={[item.label, item.group ?? '']}
                className={ITEM_CLASS}
                onSelect={() => choose(() => navigateTo(item.href))}
              >
                {item.icon != null ? <span aria-hidden className="flex size-4 shrink-0 items-center justify-center">{item.icon}</span> : <span aria-hidden className="size-4 shrink-0" />}
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.group !== undefined && <span className="caption truncate text-muted-foreground">{item.group}</span>}
              </Command.Item>
            ))}
          </Command.Group>
        )}
        {[...groups].map(([heading, entries]) => (
          <Command.Group key={`records:${heading}`} heading={heading} forceMount className={GROUP_CLASS}>
            {entries.map(record => recordItem(record, 'record'))}
          </Command.Group>
        ))}
        <Command.Group heading={l.general} className={GROUP_CLASS}>
          <Command.Item value="general:shortcuts" keywords={[keys.overview]} className={ITEM_CLASS} onSelect={() => choose(() => requestKeyboardDialog({kind: 'overview'}))}>
            <Keyboard aria-hidden />
            <span className="min-w-0 flex-1 truncate">{keys.overview}</span>
            <Kbd shortcut="?" variant="quiet" aria-hidden />
          </Command.Item>
        </Command.Group>
      </>
    )
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={next => setOpen(next)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 scrim motion-overlay data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          data-slot="command-palette"
          aria-describedby={undefined}
          className="fixed top-[12dvh] left-1/2 z-50 flex max-h-[76dvh] w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 flex-col overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-modal outline-none motion-overlay data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
          onKeyDown={onContentKeyDown}
          onCloseAutoFocus={event => {
            // Opened by a key, the palette has no trigger to return to: the focus goes back where it was.
            const origin = offer.origin
            if (origin instanceof HTMLElement && origin.isConnected) {
              event.preventDefault()
              origin.focus()
            }
            const run = pending.current
            pending.current = null
            // After the focus is back where the palette opened, so what the entry opens takes it from there.
            if (run !== null) setTimeout(run, 0)
          }}
        >
          <DialogPrimitive.Title className="sr-only">{l.title}</DialogPrimitive.Title>
          <Command label={l.title} loop filter={filterByKeywords} className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center gap-2 border-b border-border px-3">
              {subPage !== null ? (
                <button
                  type="button"
                  aria-label={l.back}
                  title={l.back}
                  className="-ml-1 flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => {
                    setSubPage(null)
                    input.current?.focus()
                  }}
                >
                  <ArrowLeft aria-hidden className="size-4" />
                </button>
              ) : (
                <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              )}
              <Command.Input
                ref={input}
                value={query}
                onValueChange={setQuery}
                onKeyDown={onInputKeyDown}
                placeholder={subPage !== null ? subPage.action.label : l.placeholder}
                className="h-12 min-w-0 flex-1 bg-transparent body text-foreground outline-none placeholder:text-muted-foreground"
              />
            </div>
            <Command.List ref={list} label={l.title} className="min-h-0 flex-1 scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5">
              {/* cmdk does not count the records the app found, which are always shown. */}
              {!(searching && records.status !== 'success') && found.length === 0 && (
                <Command.Empty className="px-2.5 py-6 text-center body-sm text-muted-foreground">{l.empty}</Command.Empty>
              )}
              {body}
            </Command.List>
            {/* Outside the list: a listbox holds options and groups only. */}
            {searching && records.status === 'loading' && (
              <div role="status" data-slot="command-palette-searching" className="px-4 pb-3 caption text-muted-foreground">
                {l.searching}
              </div>
            )}
            {searching && records.status === 'error' && (
              <div role="alert" data-slot="command-palette-error" className="flex items-center gap-2 px-4 pb-3 caption text-destructive-text">
                <AlertTriangle aria-hidden className="size-4 shrink-0" />
                <span className="flex-1">{l.searchFailed}</span>
                <button type="button" className="rounded px-1.5 py-0.5 font-medium text-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={records.retry}>
                  {l.retry}
                </button>
              </div>
            )}
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
