import {describe, expect, it} from 'vitest'
import {isNavigationKey, nextIndex} from './keyboard'

describe('nextIndex', () => {
  it('moves by one and stops at the ends', () => {
    expect(nextIndex('ArrowDown', 0, 3)).toBe(1)
    expect(nextIndex('ArrowDown', 2, 3)).toBe(2)
    expect(nextIndex('ArrowUp', 1, 3)).toBe(0)
    expect(nextIndex('ArrowUp', 0, 3)).toBe(0)
  })

  it('jumps to the first and last item', () => {
    expect(nextIndex('Home', 2, 5)).toBe(0)
    expect(nextIndex('End', 0, 5)).toBe(4)
  })

  it('pages by ten', () => {
    expect(nextIndex('PageDown', 0, 50)).toBe(10)
    expect(nextIndex('PageDown', 45, 50)).toBe(49)
    expect(nextIndex('PageUp', 25, 50)).toBe(15)
    expect(nextIndex('PageUp', 3, 50)).toBe(0)
  })

  it('has nowhere to go without items', () => {
    expect(nextIndex('ArrowDown', -1, 0)).toBe(-1)
  })

  it('starts at the first item when nothing was active', () => {
    expect(nextIndex('ArrowDown', -1, 3)).toBe(0)
    expect(nextIndex('ArrowUp', -1, 3)).toBe(0)
  })
})

describe('isNavigationKey', () => {
  it('recognises navigation keys only', () => {
    expect(isNavigationKey('Home')).toBe(true)
    expect(isNavigationKey('Enter')).toBe(false)
  })
})
