import {describe, expect, it} from 'vitest'
import {cn} from './cn'

describe('cn', () => {
  it('lets a later utility win over an earlier one', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4')
  })

  it('lets p-2 override the density cell padding', () => {
    expect(cn('px-cell-x py-cell-y', 'p-2')).toBe('p-2')
  })

  it('lets h-10 override the density header height', () => {
    expect(cn('h-row-head', 'h-10')).toBe('h-10')
  })

  it('lets gap-2 override the density gap', () => {
    expect(cn('gap-density', 'gap-2')).toBe('gap-2')
  })

  it('keeps the density keys of different properties apart', () => {
    expect(cn('px-cell-x', 'py-cell-y', 'h-field', 'gap-section')).toBe('px-cell-x py-cell-y h-field gap-section')
  })

  it('keeps typography roles next to a text colour', () => {
    expect(cn('body', 'text-primary-text')).toBe('body text-primary-text')
    expect(cn('caption', 'text-muted-foreground')).toBe('caption text-muted-foreground')
  })

  it('drops falsy values like clsx', () => {
    expect(cn('a', false && 'b', undefined, ['c'])).toBe('a c')
  })
})
