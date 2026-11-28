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
}

/** Whether the shortcut notation of the running platform is the Mac one. */
export function isMacPlatform(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
}

/** `mod+k` prints as `⌘K` on macOS and as `Ctrl+K` elsewhere. */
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
