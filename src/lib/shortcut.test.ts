import {describe, expect, it} from 'vitest'
import {formatShortcut} from './shortcut'

describe('formatShortcut', () => {
  it('prints modifier keys as symbols on macOS', () => {
    expect(formatShortcut('mod+k', true)).toBe('⌘K')
    expect(formatShortcut('mod+shift+enter', true)).toBe('⌘⇧↵')
  })

  it('prints key names joined by + elsewhere', () => {
    expect(formatShortcut('mod+k', false)).toBe('Ctrl+K')
    expect(formatShortcut('shift+enter', false)).toBe('Shift+Enter')
  })

  it('upper-cases a single letter and keeps other names', () => {
    expect(formatShortcut('c', false)).toBe('C')
    expect(formatShortcut('F2', false)).toBe('F2')
  })
})
