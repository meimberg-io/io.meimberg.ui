import {describe, expect, it} from 'vitest'
import {roundTo} from './numeric'

describe('roundTo', () => {
  it('rounds half away from zero, as Intl shows it', () => {
    expect(roundTo(2.345, 2)).toBe(2.35)
    expect(roundTo(-2.345, 2)).toBe(-2.35)
    expect(roundTo(2.5, 0)).toBe(3)
    expect(roundTo(-2.5, 0)).toBe(-3)
  })

  it('does not return negative zero', () => {
    expect(Object.is(roundTo(-0.001, 2), 0)).toBe(true)
  })
})
