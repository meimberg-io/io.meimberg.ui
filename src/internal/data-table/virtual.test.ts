import {describe, expect, it} from 'vitest'
import {cssLengthToPx} from './virtual'

describe('cssLengthToPx', () => {
  it('converts rem and em by the root font size', () => {
    expect(cssLengthToPx('2.5rem', 16)).toBe(40)
    expect(cssLengthToPx('2rem', 20)).toBe(40)
    expect(cssLengthToPx(' 1.5em ', 16)).toBe(24)
  })

  it('keeps pixels and reads unitless numbers as pixels', () => {
    expect(cssLengthToPx('36px', 16)).toBe(36)
    expect(cssLengthToPx('36', 16)).toBe(36)
  })

  it('returns undefined for values it cannot read', () => {
    expect(cssLengthToPx('', 16)).toBeUndefined()
    expect(cssLengthToPx('calc(2rem + 4px)', 16)).toBeUndefined()
  })
})
