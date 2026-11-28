import { describe, expect, it } from 'vitest'
import { formatAbsoluteDate, formatDateValue, formatMonthValue, formatTimeValue } from './datetime'

describe('formatAbsoluteDate', () => {
  it('list mode in German', () => {
    expect(formatAbsoluteDate(new Date('2026-05-04T10:00:00'), 'list', 'de-DE')).toBe('4. Mai 2026')
  })
  it('list mode in English', () => {
    expect(formatAbsoluteDate(new Date('2026-05-04T10:00:00'), 'list', 'en-US')).toBe('May 4, 2026')
  })
  it('detail mode adds hours:minutes', () => {
    const formatted = formatAbsoluteDate(new Date('2026-05-04T19:41:20'), 'detail', 'de-DE')
    expect(formatted).toContain('4. Mai 2026')
    expect(formatted).toContain('19:41')
    expect(formatted).not.toContain(':20')
  })
  it('handles year boundaries', () => {
    expect(formatAbsoluteDate(new Date('2026-01-01T08:00:00'), 'list', 'de-DE')).toBe('1. Januar 2026')
    expect(formatAbsoluteDate(new Date('2026-12-31T22:00:00'), 'list', 'de-DE')).toBe('31. Dezember 2026')
  })
  it('accepts ISO strings', () => {
    expect(formatAbsoluteDate('2026-05-04T10:00:00', 'list', 'de-DE')).toBe('4. Mai 2026')
  })
})

describe('date value formats', () => {
  it('formats a date, a month and a time per locale', () => {
    expect(formatDateValue('2026-05-19', 'en-US')).toBe('05/19/2026')
    expect(formatDateValue('2026-05-19', 'de-DE')).toBe('19.05.2026')
    expect(formatMonthValue('2026-05', 'de-DE')).toBe('Mai 2026')
    expect(formatTimeValue('14:30', 'en-US')).toBe('02:30 PM')
    expect(formatTimeValue('14:30', 'de-DE')).toBe('14:30')
  })

  it('returns text that is not a value of the type unchanged', () => {
    expect(formatDateValue('soon', 'en-US')).toBe('soon')
    expect(formatMonthValue('2026-05-19', 'en-US')).toBe('2026-05-19')
    expect(formatTimeValue('noon', 'en-US')).toBe('noon')
  })
})
