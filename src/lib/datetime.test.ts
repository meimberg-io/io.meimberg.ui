import { describe, expect, it } from 'vitest'
import {
  dayStartInstant,
  formatAbsoluteDate,
  formatDateTimeValue,
  formatDateValue,
  formatMonthValue,
  formatTimeValue,
  parseInstant,
  toInstantValue,
  zonedDayOf,
  zonedInstantOf,
  zonedTimeOf,
} from './datetime'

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

describe('datetime values', () => {
  it('reads an instant with Z, with an offset, or as a Date, and nothing else', () => {
    expect(parseInstant('2026-05-20T14:30:00Z')?.getTime()).toBe(Date.UTC(2026, 4, 20, 14, 30))
    expect(parseInstant('2026-05-20T16:30:00+02:00')?.getTime()).toBe(Date.UTC(2026, 4, 20, 14, 30))
    expect(parseInstant('2026-05-20T14:30Z')?.getTime()).toBe(Date.UTC(2026, 4, 20, 14, 30))
    expect(parseInstant(new Date(Date.UTC(2026, 4, 20)))?.getTime()).toBe(Date.UTC(2026, 4, 20))
    // Without a zone the instant would depend on the reader's zone.
    expect(parseInstant('2026-05-20T14:30:00')).toBeNull()
    expect(parseInstant('2026-05-20')).toBeNull()
    expect(parseInstant('soon')).toBeNull()
    expect(parseInstant(new Date(Number.NaN))).toBeNull()
    expect(parseInstant(42)).toBeNull()
  })

  it('writes an instant in UTC to the second', () => {
    expect(toInstantValue(new Date(Date.UTC(2026, 4, 20, 14, 30, 5, 678)))).toBe('2026-05-20T14:30:05Z')
  })

  it('reads the day and the time of an instant in a fixed zone', () => {
    const late = '2026-05-20T22:30:00Z'
    expect(zonedDayOf(late, 'UTC')).toBe('2026-05-20')
    expect(zonedDayOf(late, 'Europe/Berlin')).toBe('2026-05-21')
    expect(zonedTimeOf(late, 'Europe/Berlin')).toBe('00:30')
    expect(zonedDayOf(late, 'America/New_York')).toBe('2026-05-20')
    expect(zonedTimeOf(late, 'America/New_York')).toBe('18:30')
    expect(zonedDayOf('2026-05-20', 'UTC')).toBeNull()
  })

  it('turns a wall-clock time in a zone into its instant, in summer and in winter', () => {
    expect(zonedInstantOf('2026-05-20', '16:30', 'Europe/Berlin')).toBe('2026-05-20T14:30:00Z')
    expect(zonedInstantOf('2026-01-20', '16:30', 'Europe/Berlin')).toBe('2026-01-20T15:30:00Z')
    expect(zonedInstantOf('2026-05-20', '09:00', 'America/New_York')).toBe('2026-05-20T13:00:00Z')
    expect(zonedInstantOf('2026-05-20', '16:30', 'UTC')).toBe('2026-05-20T16:30:00Z')
  })

  it('resolves a time the clocks skip to the hour after, and keeps the round trip elsewhere', () => {
    // Berlin goes from 02:00 to 03:00 on 29 March 2026.
    expect(zonedInstantOf('2026-03-29', '02:30', 'Europe/Berlin')).toBe('2026-03-29T01:30:00Z')
    expect(zonedTimeOf('2026-03-29T01:30:00Z', 'Europe/Berlin')).toBe('03:30')
    for (const time of ['00:00', '01:59', '03:00', '23:59']) {
      const instant = zonedInstantOf('2026-03-29', time, 'Europe/Berlin')
      expect(zonedTimeOf(instant, 'Europe/Berlin')).toBe(time)
      expect(zonedDayOf(instant, 'Europe/Berlin')).toBe('2026-03-29')
    }
  })

  it('rejects a malformed day or time', () => {
    expect(zonedInstantOf('2026-5-20', '16:30', 'UTC')).toBeNull()
    expect(zonedInstantOf('2026-05-20', '4pm', 'UTC')).toBeNull()
  })

  it('gives the instant a day begins in a zone', () => {
    expect(dayStartInstant('2026-05-21', 'Europe/Berlin')).toBe('2026-05-20T22:00:00Z')
    expect(dayStartInstant('2026-05-21', 'America/New_York')).toBe('2026-05-21T04:00:00Z')
  })

  it('formats an instant as date and time of the locale in a zone', () => {
    expect(formatDateTimeValue('2026-05-20T14:30:00Z', 'de-DE', 'Europe/Berlin')).toBe('20.05.2026, 16:30')
    expect(formatDateTimeValue('2026-05-20T22:30:00Z', 'de-DE', 'Europe/Berlin')).toBe('21.05.2026, 00:30')
    expect(formatDateTimeValue('2026-05-20T14:30:00Z', 'en-US', 'America/New_York')).toBe('05/20/2026, 10:30 AM')
    expect(formatDateTimeValue('later', 'de-DE', 'UTC')).toBe('later')
  })

  it('formats the long date of an instant in a zone', () => {
    expect(formatAbsoluteDate(new Date('2026-05-20T22:30:00Z'), 'list', 'de-DE', 'Europe/Berlin')).toBe('21. Mai 2026')
    expect(formatAbsoluteDate(new Date('2026-05-20T22:30:00Z'), 'list', 'de-DE', 'UTC')).toBe('20. Mai 2026')
  })
})
