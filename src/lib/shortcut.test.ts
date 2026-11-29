import {describe, expect, it} from 'vitest'
import {ariaKeyShortcuts, formatShortcut, isPlainShortcut, isTypingTarget, matchesShortcut, parseShortcut, shortcutKeys} from './shortcut'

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

const key = (value: string, modifiers: Partial<Record<'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey', boolean>> = {}, code?: string) => ({
  key: value,
  code,
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...modifiers,
})

describe('shortcutKeys', () => {
  it('gives one entry per key in the notation of the platform', () => {
    expect(shortcutKeys('mod+shift+k', true)).toEqual(['⌘', '⇧', 'K'])
    expect(shortcutKeys('mod+shift+k', false)).toEqual(['Ctrl', 'Shift', 'K'])
    expect(shortcutKeys('?', false)).toEqual(['?'])
  })
})

describe('parseShortcut', () => {
  it('takes modifiers and key apart and resolves aliases', () => {
    expect(parseShortcut('mod+Shift+K')).toEqual({key: 'k', mod: true, meta: false, ctrl: false, alt: false, shift: true})
    expect(parseShortcut('esc')?.key).toBe('escape')
    expect(parseShortcut('cmd+return')).toMatchObject({key: 'enter', meta: true})
    expect(parseShortcut('space')?.key).toBe(' ')
    expect(parseShortcut('')).toBeNull()
  })
})

describe('isPlainShortcut', () => {
  it('is a key without Cmd, Ctrl or Alt', () => {
    expect(isPlainShortcut('j')).toBe(true)
    expect(isPlainShortcut('?')).toBe(true)
    expect(isPlainShortcut('shift+enter')).toBe(true)
    expect(isPlainShortcut('escape')).toBe(true)
    expect(isPlainShortcut('mod+k')).toBe(false)
    expect(isPlainShortcut('alt+arrowup')).toBe(false)
  })
})

describe('matchesShortcut', () => {
  it('takes Cmd or Ctrl for mod on every platform, not both', () => {
    expect(matchesShortcut('mod+k', key('k', {metaKey: true}))).toBe(true)
    expect(matchesShortcut('mod+k', key('k', {ctrlKey: true}))).toBe(true)
    expect(matchesShortcut('mod+k', key('k'))).toBe(false)
    expect(matchesShortcut('mod+k', key('k', {metaKey: true, ctrlKey: true}))).toBe(false)
    expect(matchesShortcut('mod+ctrl+k', key('k', {metaKey: true, ctrlKey: true}))).toBe(true)
  })

  it('takes only their own key for meta and ctrl', () => {
    expect(matchesShortcut('ctrl+k', key('k', {ctrlKey: true}))).toBe(true)
    expect(matchesShortcut('ctrl+k', key('k', {metaKey: true}))).toBe(false)
    expect(matchesShortcut('meta+k', key('k', {metaKey: true}))).toBe(true)
  })

  it('needs the shift state a letter names', () => {
    expect(matchesShortcut('c', key('c'))).toBe(true)
    expect(matchesShortcut('c', key('C', {shiftKey: true}))).toBe(false)
    expect(matchesShortcut('shift+c', key('C', {shiftKey: true}))).toBe(true)
    expect(matchesShortcut('j', key('j', {metaKey: true}))).toBe(false)
  })

  it('takes a character whatever shift typed it', () => {
    expect(matchesShortcut('?', key('?', {shiftKey: true}))).toBe(true)
    expect(matchesShortcut('/', key('/', {shiftKey: true}))).toBe(true)
    expect(matchesShortcut('/', key('/'))).toBe(true)
    expect(matchesShortcut('?', key('/'))).toBe(false)
  })

  it('finds a letter by its physical key with Alt, where macOS types another character', () => {
    expect(matchesShortcut('alt+n', key('˜', {altKey: true}, 'KeyN'))).toBe(true)
    expect(matchesShortcut('n', key('m', {}, 'KeyN'))).toBe(false)
  })

  it('matches named keys and their aliases', () => {
    expect(matchesShortcut('escape', key('Escape'))).toBe(true)
    expect(matchesShortcut('esc', key('Escape'))).toBe(true)
    expect(matchesShortcut('mod+enter', key('Enter', {ctrlKey: true}))).toBe(true)
    expect(matchesShortcut('shift+enter', key('Enter'))).toBe(false)
    expect(matchesShortcut('alt+arrowup', key('ArrowUp', {altKey: true}))).toBe(true)
    expect(matchesShortcut('space', key(' '))).toBe(true)
  })
})

describe('isTypingTarget', () => {
  it('is a text field, editable content, or a list or menu that picks by letter', () => {
    document.body.innerHTML = `
      <input id="text" /><input id="check" type="checkbox" /><textarea id="area"></textarea>
      <div id="editable" contenteditable="true"><span id="inside">x</span></div>
      <div role="menu"><div id="item" role="menuitem">a</div></div>
      <button id="button">b</button>`
    for (const id of ['text', 'area', 'editable', 'inside', 'item']) expect(isTypingTarget(document.getElementById(id))).toBe(true)
    for (const id of ['check', 'button']) expect(isTypingTarget(document.getElementById(id))).toBe(false)
    expect(isTypingTarget(null)).toBe(false)
    document.body.innerHTML = ''
  })
})
