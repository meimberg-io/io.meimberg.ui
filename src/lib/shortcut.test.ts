import {describe, expect, it} from 'vitest'
import {ariaKeyShortcuts, formatShortcut} from './shortcut'

describe('formatShortcut', () => {
  it('prints modifier keys as symbols on macOS', () => {
    expect(formatShortcut('mod+k', true)).toBe('⌘K')
    expect(formatShortcut('mod+shift+enter', true)).toBe('⌘⇧↵')
  })

  it('prints key names joined by + elsewhere', () => {
    expect(formatShortcut('mod+k', false)).toBe('Ctrl+K')
    expect(formatShortcut('shift+enter', false)).toBe('Shift+Enter')
  })

  it('prints the arrow keys as arrows', () => {
    expect(formatShortcut('alt+arrowup', true)).toBe('⌥↑')
    expect(formatShortcut('alt+arrowdown', false)).toBe('Alt+↓')
    expect(formatShortcut('arrowleft', false)).toBe('←')
    expect(formatShortcut('ArrowRight', true)).toBe('→')
  })

  it('upper-cases a single letter and keeps other names', () => {
    expect(formatShortcut('c', false)).toBe('C')
    expect(formatShortcut('F2', false)).toBe('F2')
  })
})

describe('ariaKeyShortcuts', () => {
  it('names the modifier of the platform as the UI Events spec does', () => {
    expect(ariaKeyShortcuts('mod+s', true)).toBe('Meta+S')
    expect(ariaKeyShortcuts('mod+s', false)).toBe('Control+S')
    expect(ariaKeyShortcuts('ctrl+alt+delete', true)).toBe('Control+Alt+Delete')
  })

  it('names special keys and upper-cases a letter', () => {
    expect(ariaKeyShortcuts('shift+enter', false)).toBe('Shift+Enter')
    expect(ariaKeyShortcuts('esc', false)).toBe('Escape')
    expect(ariaKeyShortcuts('space', false)).toBe('Space')
    expect(ariaKeyShortcuts('a', false)).toBe('A')
    expect(ariaKeyShortcuts('F2', false)).toBe('F2')
  })

  it('names the arrow keys by their key values', () => {
    expect(ariaKeyShortcuts('alt+arrowup', true)).toBe('Alt+ArrowUp')
    expect(ariaKeyShortcuts('alt+arrowdown', false)).toBe('Alt+ArrowDown')
    expect(ariaKeyShortcuts('arrowleft', false)).toBe('ArrowLeft')
    expect(ariaKeyShortcuts('arrowright', false)).toBe('ArrowRight')
  })
})
