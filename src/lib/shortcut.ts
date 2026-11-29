// Display notation of keyboard shortcuts. The notation of an `Action`
// (`mod+k`, `shift+enter`, `c`) becomes what the platform prints on a key.

const KEY_NAMES: Record<string, {mac: string; other: string}> = {
  mod: {mac: '⌘', other: 'Ctrl'},
  ctrl: {mac: '⌃', other: 'Ctrl'},
  shift: {mac: '⇧', other: 'Shift'},
  alt: {mac: '⌥', other: 'Alt'},
  enter: {mac: '↵', other: 'Enter'},
  esc: {mac: 'Esc', other: 'Esc'},
  escape: {mac: 'Esc', other: 'Esc'},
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

/** `mod+k` prints as `⌘K` on macOS and as `Ctrl+K` elsewhere; `alt+arrowup` as `⌥↑` and `Alt+↑`. */
export function formatShortcut(shortcut: string, mac: boolean = isMacPlatform()): string {
  const keys = shortcut
    .split('+')
    .map(key => key.trim())
    .filter(key => key !== '')
    .map(key => {
      const known = KEY_NAMES[key.toLowerCase()]
      if (known) return mac ? known.mac : known.other
      return key.length === 1 ? key.toUpperCase() : key
    })
  return keys.join(mac ? '' : '+')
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
