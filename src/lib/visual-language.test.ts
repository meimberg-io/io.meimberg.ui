import {describe, expect, it} from 'vitest'
import {CONTEXT_TINTS, CONTEXT_TINT_FILL, PRESSURES, PRESSURE_FILL, PRESSURE_SOFT, PRESSURE_TEXT, dueDayOf, dueDaysOf, dueStatusOf} from './visual-language'

// Sunday, 29 November 2026, in the morning of the runtime's zone.
const today = new Date(2026, 10, 29, 9)

describe('the pressure scale and the context tints', () => {
  it('has four levels and nine tints, none of them red or amber', () => {
    expect(PRESSURES).toEqual([1, 2, 3, 4, 5])
    expect(CONTEXT_TINTS).toHaveLength(9)
    expect(CONTEXT_TINTS.filter(tint => /red|amber|orange|yellow/.test(tint))).toEqual([])
  })

  it('names a class for every level and tint', () => {
    for (const pressure of PRESSURES) {
      expect(PRESSURE_FILL[pressure]).toBe(`bg-pressure-${pressure}`)
      expect(PRESSURE_TEXT[pressure]).toBe(`text-pressure-${pressure}-text`)
      expect(PRESSURE_SOFT[pressure]).toBe(`bg-pressure-${pressure}-soft`)
    }
    for (const tint of CONTEXT_TINTS) expect(CONTEXT_TINT_FILL[tint]).toBe(`bg-context-${tint}`)
  })
})

describe('dueStatusOf', () => {
  it('places a date before today as late, today, the next two days as soon and the rest as later', () => {
    expect(dueStatusOf('2026-11-27', {today})).toBe('late')
    expect(dueStatusOf('2026-11-28', {today})).toBe('late')
    expect(dueStatusOf('2026-11-29', {today})).toBe('today')
    expect(dueStatusOf('2026-11-30', {today})).toBe('soon')
    expect(dueStatusOf('2026-12-01', {today})).toBe('soon')
    expect(dueStatusOf('2026-12-02', {today})).toBe('later')
  })

  it('counts calendar days, across a month and a year', () => {
    expect(dueDaysOf('2026-12-11', {today})).toBe(12)
    expect(dueDaysOf('2027-01-01', {today: new Date(2026, 11, 31, 23)})).toBe(1)
  })

  it('reads a datetime value by its day in the given zone', () => {
    expect(dueDayOf('2026-11-28T23:30:00Z', 'Europe/Berlin')).toBe('2026-11-29')
    expect(dueStatusOf('2026-11-28T23:30:00Z', {today, timeZone: 'Europe/Berlin'})).toBe('today')
    expect(dueStatusOf('2026-11-28T23:30:00Z', {today, timeZone: 'UTC'})).toBe('late')
  })

  it('has no status without a date', () => {
    for (const value of [null, undefined, '', 'soon', 42]) {
      expect(dueStatusOf(value, {today})).toBeNull()
      expect(dueDaysOf(value, {today})).toBeNull()
    }
  })
})
