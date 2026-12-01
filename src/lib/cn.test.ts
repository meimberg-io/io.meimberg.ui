import {describe, expect, it} from 'vitest'
import {cn} from './cn'

describe('cn', () => {
  it('lets a later utility win over an earlier one', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4')
  })

  it('lets p-2 override the cell padding', () => {
    expect(cn('px-cell-x py-cell-y', 'p-2')).toBe('p-2')
  })

  it('lets h-10 override the header height', () => {
    expect(cn('h-row-head', 'h-10')).toBe('h-10')
  })

  it('lets px-3 override the inset of a card', () => {
    expect(cn('px-card-x', 'px-3')).toBe('px-3')
  })

  it('keeps the named spacing keys of different properties apart', () => {
    expect(cn('px-cell-x', 'py-cell-y', 'h-field', 'w-row-control')).toBe('px-cell-x py-cell-y h-field w-row-control')
  })

  it('keeps typography roles next to a text colour', () => {
    expect(cn('body', 'text-primary-text')).toBe('body text-primary-text')
    expect(cn('caption', 'text-muted-foreground')).toBe('caption text-muted-foreground')
  })

  it('drops falsy values like clsx', () => {
    expect(cn('a', false && 'b', undefined, ['c'])).toBe('a c')
  })
})
