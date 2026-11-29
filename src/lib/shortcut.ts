// Keyboard shortcuts in the notation of an `Action` (`mod+k`, `shift+enter`,
// `c`): how they print on the platform, how `aria-keyshortcuts` names them,
// and whether a key event is one of them. Pure functions, no DOM state.

const KEY_NAMES: Record<string, {mac: string; other: string}> = {
  mod: {mac: '⌘', other: 'Ctrl'},
  ctrl: {mac: '⌃', other: 'Ctrl'},
  shift: {mac: '⇧', other: 'Shift'},
  alt: {mac: '⌥', other: 'Alt'},
  enter: {mac: '↵', other: 'Enter'},
  esc: {mac: 'Esc', other: 'Esc'},
  escape: {mac: 'Esc', other: 'Esc'},
  tab: {mac: '⇥', other: 'Tab'},
  backspace: {mac: '⌫', other: 'Backspace'},
  delete: {mac: '⌦', other: 'Del'},
  space: {mac: 'Space', other: 'Space'},
  arrowup: {mac: '↑', other: '↑'},
  arrowdown: {mac: '↓', other: '↓'},
  arrowleft: {mac: '←', other: '←'},
  arrowright: {mac: '→', other: '→'},
}

/** Whether the shortcut notation of the running platform is the Mac one. */
export function isMacPlatform(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
}

/** The keys of a shortcut as the platform prints them, one entry per key: `mod+k` is `['⌘', 'K']` on macOS and `['Ctrl', 'K']` elsewhere. */
export function shortcutKeys(shortcut: string, mac: boolean = isMacPlatform()): string[] {
  return shortcut
    .split('+')
    .map(key => key.trim())
    .filter(key => key !== '')
    .map(key => {
      const known = KEY_NAMES[key.toLowerCase()]
      if (known) return mac ? known.mac : known.other
      return key.length === 1 ? key.toUpperCase() : key
    })
}

/** `mod+k` prints as `⌘K` on macOS and as `Ctrl+K` elsewhere; `alt+arrowup` as `⌥↑` and `Alt+↑`. */
export function formatShortcut(shortcut: string, mac: boolean = isMacPlatform()): string {
  return shortcutKeys(shortcut, mac).join(mac ? '' : '+')
}

const ARIA_MODIFIERS: Record<string, {mac: string; other: string}> = {
  mod: {mac: 'Meta', other: 'Control'},
  meta: {mac: 'Meta', other: 'Meta'},
  cmd: {mac: 'Meta', other: 'Meta'},
  ctrl: {mac: 'Control', other: 'Control'},
  control: {mac: 'Control', other: 'Control'},
  shift: {mac: 'Shift', other: 'Shift'},
  alt: {mac: 'Alt', other: 'Alt'},
}

const ARIA_KEYS: Record<string, string> = {
  enter: 'Enter',
  return: 'Enter',
  esc: 'Escape',
  escape: 'Escape',
  space: 'Space',
  backspace: 'Backspace',
  delete: 'Delete',
  del: 'Delete',
  tab: 'Tab',
  arrowup: 'ArrowUp',
  arrowdown: 'ArrowDown',
  arrowleft: 'ArrowLeft',
  arrowright: 'ArrowRight',
  pageup: 'PageUp',
  pagedown: 'PageDown',
  home: 'Home',
  end: 'End',
}

/**
 * The shortcut in the notation of `aria-keyshortcuts`: modifiers first, by their names in the UI Events spec, then
 * the key; `mod+s` is `Meta+S` on macOS and `Control+S` elsewhere, `shift+enter` is `Shift+Enter`.
 */
export function ariaKeyShortcuts(shortcut: string, mac: boolean = isMacPlatform()): string {
  return shortcut
    .split('+')
    .map(key => key.trim())
    .filter(key => key !== '')
    .map(key => {
      const lower = key.toLowerCase()
      const modifier = ARIA_MODIFIERS[lower]
      if (modifier) return mac ? modifier.mac : modifier.other
      if (ARIA_KEYS[lower]) return ARIA_KEYS[lower]
      return key.length === 1 ? key.toUpperCase() : key.charAt(0).toUpperCase() + key.slice(1)
    })
    .join('+')
}

// --- Matching ------------------------------------------------------------------

const KEY_ALIASES: Record<string, string> = {
  esc: 'escape',
  return: 'enter',
  space: ' ',
  del: 'delete',
  cmd: 'meta',
  command: 'meta',
  control: 'ctrl',
  option: 'alt',
  up: 'arrowup',
  down: 'arrowdown',
  left: 'arrowleft',
  right: 'arrowright',
}

/** A shortcut in the notation of an `Action`, taken apart. */
export interface ParsedShortcut {
  /** The key in lower case: a character (`k`, `/`, `?`, ` ` for space) or a key name (`enter`, `arrowdown`, `f2`). */
  key: string
  /** Cmd on macOS, Ctrl elsewhere; either key is taken on every platform. */
  mod: boolean
  meta: boolean
  ctrl: boolean
  alt: boolean
  shift: boolean
}

/** Takes `mod+shift+k` apart; `null` for a notation without a key. */
export function parseShortcut(shortcut: string): ParsedShortcut | null {
  const parts = shortcut
    .split('+')
    .map(part => part.trim().toLowerCase())
    .filter(part => part !== '')
    .map(part => KEY_ALIASES[part] ?? part)
  const key = parts.pop()
  if (key === undefined) return null
  const modifiers = new Set(parts)
  return {
    key,
    mod: modifiers.has('mod'),
    meta: modifiers.has('meta'),
    ctrl: modifiers.has('ctrl'),
    alt: modifiers.has('alt'),
    shift: modifiers.has('shift'),
  }
}

/** Whether the shortcut is a key without Cmd, Ctrl or Alt, e.g. `j`, `?`, `escape`: one that typing would press. */
export function isPlainShortcut(shortcut: string): boolean {
  const parsed = parseShortcut(shortcut)
  return parsed !== null && !parsed.mod && !parsed.meta && !parsed.ctrl && !parsed.alt
}

/** The parts of a key event a shortcut is matched against. */
export type ShortcutKeyEvent = Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'> & {code?: string}

/**
 * Whether a key event is the shortcut. `mod` takes Cmd or Ctrl on every platform, as forms always did; `meta` and
 * `ctrl` take only their key. A letter or a digit needs the shift state the notation names; another character, such
 * as `/` or `?`, is the character typed, whatever shift it took on the keyboard's layout. With Alt, where macOS
 * types another character, a letter is found by its physical key.
 */
export function matchesShortcut(shortcut: string, event: ShortcutKeyEvent): boolean {
  const parsed = parseShortcut(shortcut)
  if (parsed === null) return false
  if (parsed.mod) {
    if (!event.metaKey && !event.ctrlKey) return false
    // Cmd and Ctrl together only where the notation names the other one as well.
    if (event.metaKey && event.ctrlKey && !parsed.meta && !parsed.ctrl) return false
  } else if (event.metaKey !== parsed.meta || event.ctrlKey !== parsed.ctrl) {
    return false
  }
  if (event.altKey !== parsed.alt) return false
  const key = event.key.toLowerCase()
  if (/^[a-z]$/.test(parsed.key)) {
    if (event.shiftKey !== parsed.shift) return false
    return key === parsed.key || (event.altKey && event.code === `Key${parsed.key.toUpperCase()}`)
  }
  if (/^[0-9]$/.test(parsed.key)) {
    if (event.shiftKey !== parsed.shift) return false
    return key === parsed.key || event.code === `Digit${parsed.key}`
  }
  if (parsed.key.length === 1) return key === parsed.key
  if (event.shiftKey !== parsed.shift) return false
  return key === parsed.key
}

/**
 * Where typing goes to a control: text fields, editable content, and lists and menus that pick by letter. A key
 * without Cmd, Ctrl or Alt pressed there belongs to the control; a shortcut with one of them still applies.
 */
export const TYPING_TARGETS = [
  'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="range"]):not([type="color"]):not([type="file"])',
  'textarea',
  'select',
  '[contenteditable=""]',
  '[contenteditable="true"]',
  '[contenteditable="plaintext-only"]',
  '[role="textbox"]',
  '[role="searchbox"]',
  '[role="combobox"]',
  '[role="spinbutton"]',
  '[role="slider"]',
  '[role="listbox"]',
  '[role="option"]',
  '[role="menu"]',
  '[role="menubar"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="tree"]',
].join(', ')

/** Whether a key pressed with the focus on `target` is typing; see `TYPING_TARGETS`. */
export function isTypingTarget(target: EventTarget | null): boolean {
  return typeof Element !== 'undefined' && target instanceof Element && target.closest(TYPING_TARGETS) !== null
}
