// The registry behind the keyboard of the library: one `keydown` listener on
// the window and the scopes that registered. A scope is what a page, a panel,
// a dialog or a form owns: its keys, the actions the command palette offers
// from it, the navigation of the app. Scopes read their content when a key
// arrives or the palette opens, so what they offer is always the current one.
//
// Which scopes a key goes to (the scopes in front):
//   • The layer of the focus is the dialog or popover around it, else the
//     document; with the focus on the body, the last open dialog.
//   • A scope with an element takes part while its element is connected and
//     either holds the focus or stands in the same layer. A page behind a
//     dialog therefore keeps its keys to itself.
//   • A scope without an element belongs to the document and takes part only
//     while no layer is in front, e.g. the command palette.
// They get the key in this order: scopes around the focus, the innermost
// first; then the other scopes of the layer, the latest registered first;
// then those without an element. The first shortcut that matches and runs
// takes the key and prevents its default.
//
// The listener runs in the bubble phase, after the controls: a control that
// handled the key (`preventDefault`) keeps it. A key without Cmd, Ctrl or Alt
// is never a shortcut while the focus is where typing goes, nor one that says
// `whileTyping: false`.

import type {ReactNode} from 'react'
import type {Action} from '../../lib/actions'
import {requestLeave} from '../../lib/leave-guard'
import {isPlainShortcut, isTypingTarget, matchesShortcut} from '../../lib/shortcut'

/** Where the shortcut overview lists a shortcut. */
export type ShortcutGroup = 'general' | 'page' | 'actions'

export interface Shortcut {
  /** Stable key within its scope. */
  id: string
  /** The key in the notation of an `Action`: `mod+k`, `shift+enter`, `j`, `?`. */
  shortcut: string
  /** What the key does, as the shortcut overview names it. */
  label: string
  /** Default `page`. */
  group?: ShortcutGroup
  /**
   * Runs on the key. Returning `false` hands the key on to the next scope, e.g. Escape with nothing to close.
   * Without `run` the shortcut is only listed: the key is handled by a control, e.g. Enter on a row.
   */
  run?: (event: KeyboardEvent) => boolean | void
  /** The key is taken but does nothing, e.g. "next" on the last record. */
  disabled?: boolean
  /** Runs again while the key is held, e.g. moving to the next row. Default `false`: a held key runs once. */
  repeat?: boolean
  /**
   * Whether the key runs while the focus is where typing goes. Default: a key with Cmd, Ctrl or Alt does, a key
   * without does not. `false` leaves a key such as Cmd+B to the text field or editor, where it sets bold.
   */
  whileTyping?: boolean
}

/** Actions the command palette offers under one heading, and how one of them runs. */
export interface CommandSource {
  id: string
  label: string
  actions: readonly Action[]
  run: (action: Action) => void
}

export interface CommandNavigationItem {
  label: string
  href: string
  icon?: ReactNode
}

export interface CommandNavigationGroup {
  label?: string
  items: readonly CommandNavigationItem[]
}

export interface ShortcutScopeContent {
  shortcuts?: readonly Shortcut[]
  commands?: readonly CommandSource[]
  navigation?: readonly CommandNavigationGroup[]
}

export interface ShortcutScope {
  /** `null`: the scope belongs to the document and has no element. */
  element: (() => HTMLElement | null) | null
  content: () => ShortcutScopeContent
}

interface RegisteredScope extends ShortcutScope {
  order: number
}

const scopes = new Set<RegisteredScope>()
let registered = 0

const LAYER = '[role="dialog"], [role="alertdialog"]'
const OPEN_LAYER = '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]'

function layerOf(element: Element): Element | null {
  return element.closest(LAYER)
}

/** The layer in front for a key pressed on `target`: the dialog around it, else the document (`null`). */
function frontLayer(target: Element | null): Element | null {
  if (target !== null && target !== document.body && target !== document.documentElement) return layerOf(target)
  const open = document.querySelectorAll(OPEN_LAYER)
  return open.length > 0 ? open[open.length - 1]! : null
}

function depthOf(element: Element): number {
  let depth = 0
  for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) depth++
  return depth
}

/** The scopes a key pressed on `target` goes to, in the order they get it. */
export function scopesFor(target: Element | null): ShortcutScope[] {
  if (typeof document === 'undefined') return []
  const front = frontLayer(target)
  const ranked: {scope: RegisteredScope; rank: number; depth: number}[] = []
  for (const scope of scopes) {
    if (scope.element === null) {
      if (front === null) ranked.push({scope, rank: 2, depth: 0})
      continue
    }
    const element = scope.element()
    if (element === null || !element.isConnected) continue
    const holdsFocus = target !== null && element.contains(target)
    if (!holdsFocus && layerOf(element) !== front) continue
    ranked.push({scope, rank: holdsFocus ? 0 : 1, depth: holdsFocus ? depthOf(element) : 0})
  }
  ranked.sort((a, b) => a.rank - b.rank || b.depth - a.depth || b.scope.order - a.scope.order)
  return ranked.map(entry => entry.scope)
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.isComposing || event.key === 'Dead' || event.key === 'Process' || event.key === 'Unidentified') return
  const target = event.target instanceof Element ? event.target : null
  const typing = isTypingTarget(target)
  for (const scope of scopesFor(target)) {
    for (const shortcut of scope.content().shortcuts ?? []) {
      if (shortcut.run === undefined) continue
      if (typing && !(shortcut.whileTyping ?? !isPlainShortcut(shortcut.shortcut))) continue
      if (!matchesShortcut(shortcut.shortcut, event)) continue
      if (shortcut.disabled === true) return
      if (event.repeat && shortcut.repeat !== true) {
        event.preventDefault()
        return
      }
      if (shortcut.run(event) === false) continue
      event.preventDefault()
      return
    }
  }
}

/** Registers a scope; the returned function removes it. The listener is on the window while any scope is. */
export function registerScope(scope: ShortcutScope): () => void {
  const entry: RegisteredScope = {...scope, order: ++registered}
  if (scopes.size === 0) window.addEventListener('keydown', onKeyDown)
  scopes.add(entry)
  return () => {
    scopes.delete(entry)
    if (scopes.size === 0) window.removeEventListener('keydown', onKeyDown)
  }
}

// --- What the palette and the overview read ----------------------------------

/** The element a key or the palette starts from: the focus, or `null` on the body. */
export function focusOrigin(): Element | null {
  if (typeof document === 'undefined') return null
  const active = document.activeElement
  return active === null || active === document.body ? null : active
}

/** Every shortcut that would get its key from `origin`, the one that wins first; a key taken by an earlier one is left out. */
export function shortcutsFor(origin: Element | null): Shortcut[] {
  const seen = new Set<string>()
  const list: Shortcut[] = []
  for (const scope of scopesFor(origin)) {
    for (const shortcut of scope.content().shortcuts ?? []) {
      const key = shortcut.shortcut.toLowerCase().replace(/\s/g, '')
      if (seen.has(key)) continue
      seen.add(key)
      list.push(shortcut)
    }
  }
  return list
}

/** The actions the palette offers from `origin`, by source, the innermost scope first. */
export function commandsFor(origin: Element | null): CommandSource[] {
  const seen = new Set<string>()
  const list: CommandSource[] = []
  for (const scope of scopesFor(origin)) {
    for (const source of scope.content().commands ?? []) {
      if (seen.has(source.id) || source.actions.length === 0) continue
      seen.add(source.id)
      list.push(source)
    }
  }
  return list
}

/** The navigation of the app: every scope that offers one, the latest first. */
export function navigationFor(origin: Element | null): CommandNavigationGroup[] {
  return scopesFor(origin).flatMap(scope => scope.content().navigation ?? [])
}

// --- Requests to the palette and the overview ----------------------------------

/** What opens the palette: nothing in particular, or the sub-actions of one action. */
export type PaletteRequest = {kind: 'palette'; source?: CommandSource; action?: Action} | {kind: 'overview'}

const requestListeners = new Set<(request: PaletteRequest) => void>()

/** Asks the mounted palette or overview to open; `false` when none is mounted. */
export function requestKeyboardDialog(request: PaletteRequest): boolean {
  if (requestListeners.size === 0) return false
  for (const listener of requestListeners) listener(request)
  return true
}

export function subscribeKeyboardDialogs(listener: (request: PaletteRequest) => void): () => void {
  requestListeners.add(listener)
  return () => {
    requestListeners.delete(listener)
  }
}

/** Whether a palette is mounted that sub-actions could open in. */
export function hasKeyboardDialogs(): boolean {
  return requestListeners.size > 0
}

// --- Navigation -----------------------------------------------------------------

type Navigate = (href: string) => void

const navigators: Navigate[] = []

/** Registers how the app navigates, e.g. a hidden link through its link component; the latest wins. */
export function registerNavigator(navigate: Navigate): () => void {
  navigators.push(navigate)
  return () => {
    const index = navigators.lastIndexOf(navigate)
    if (index >= 0) navigators.splice(index, 1)
  }
}

/**
 * Goes to `href` the way the app links: through the registered navigator, else as a document load once the leave
 * guards let the user go. An external target opens in a new tab.
 */
export function navigateTo(href: string, external = false): void {
  if (external) {
    window.open(href, '_blank', 'noopener,noreferrer')
    return
  }
  const navigate = navigators.at(-1)
  if (navigate !== undefined) {
    navigate(href)
    return
  }
  void requestLeave().then(leave => {
    if (leave) window.location.assign(href)
  })
}
