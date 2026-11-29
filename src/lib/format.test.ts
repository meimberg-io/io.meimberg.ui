import {describe, expect, it} from 'vitest'
import {
  EMPTY_VALUE,
  formatCurrency,
  formatDuration,
  formatNumber,
  formatPercent,
  formatRelativeTime,
  getCurrencySymbol,
  parseDuration,
  parseNumber,
} from './format'

const nbsp = (text: string) => text.replace(/[  ]/g, ' ')

describe('formatNumber', () => {
  it('uses the grouping and decimal separators of the locale', () => {
    expect(formatNumber(1234567.891, {locale: 'en-US'})).toBe('1,234,567.89')
    expect(formatNumber(1234567.891, {locale: 'de-DE'})).toBe('1.234.567,89')
  })

  it('pads to a fixed number of decimals', () => {
    expect(formatNumber(12, {locale: 'de-DE', decimals: 2})).toBe('12,00')
    expect(formatNumber(12.345, {locale: 'en-US', decimals: 1})).toBe('12.3')
  })

  it('shows the placeholder for a missing value', () => {
    expect(formatNumber(null, {locale: 'en-US'})).toBe(EMPTY_VALUE)
    expect(formatNumber(undefined, {locale: 'en-US'})).toBe(EMPTY_VALUE)
    expect(formatNumber(Number.NaN, {locale: 'en-US'})).toBe(EMPTY_VALUE)
  })
})

describe('formatCurrency', () => {
  it('formats with the currency of the field and the notation of the locale', () => {
    expect(formatCurrency(1234.5, {locale: 'en-US', currency: 'USD'})).toBe('$1,234.50')
    expect(nbsp(formatCurrency(1234.5, {locale: 'de-DE', currency: 'EUR'}))).toBe('1.234,50 €')
  })

  it('honours a fixed number of decimals', () => {
    expect(nbsp(formatCurrency(1234.5, {locale: 'de-DE', currency: 'EUR', decimals: 0}))).toBe('1.235 €')
  })
})

describe('formatPercent', () => {
  it('reads a fraction by default', () => {
    expect(formatPercent(0.256, {locale: 'en-US'})).toBe('26%')
    expect(nbsp(formatPercent(0.256, {locale: 'de-DE', decimals: 1}))).toBe('25,6 %')
  })

  it('reads a percent value when told so', () => {
    expect(formatPercent(25, {locale: 'en-US', basis: 'percent'})).toBe('25%')
  })
})

describe('formatDuration', () => {
  it('shows hours and minutes', () => {
    expect(formatDuration(90, {locale: 'en-US'})).toBe('1:30')
    expect(formatDuration(5, {locale: 'en-US'})).toBe('0:05')
    expect(formatDuration(-75, {locale: 'en-US'})).toBe('-1:15')
    expect(formatDuration(6000, {locale: 'en-US'})).toBe('100:00')
  })

  it('shows decimal hours in the notation of the locale', () => {
    expect(formatDuration(90, {locale: 'de-DE', display: 'decimal'})).toBe('1,50')
    expect(formatDuration(90, {locale: 'en-US', display: 'decimal'})).toBe('1.50')
  })

  it('names hours and minutes with the short units of the locale, leaving out a part that is zero', () => {
    expect(formatDuration(90, {locale: 'de-DE', display: 'units'})).toBe('1 Std. 30 Min.')
    expect(formatDuration(90, {locale: 'en-US', display: 'units'})).toBe('1 hr 30 min')
    expect(formatDuration(120, {locale: 'de-DE', display: 'units'})).toBe('2 Std.')
    expect(formatDuration(45, {locale: 'de-DE', display: 'units'})).toBe('45 Min.')
    expect(formatDuration(0, {locale: 'en-US', display: 'units'})).toBe('0 min')
    expect(formatDuration(-75, {locale: 'en-US', display: 'units'})).toBe('-1 hr 15 min')
  })

  it('shows the placeholder for a missing value', () => {
    expect(formatDuration(null, {locale: 'en-US'})).toBe(EMPTY_VALUE)
  })
})

describe('parseNumber', () => {
  it('reads the notation of the locale', () => {
    expect(parseNumber('1.234,5', 'de-DE')).toBe(1234.5)
    expect(parseNumber('1,234.5', 'en-US')).toBe(1234.5)
    expect(parseNumber(' -12 ', 'en-US')).toBe(-12)
  })

  it('reads plain and grouped numbers without a fraction part', () => {
    expect(parseNumber('1.500', 'de-DE')).toBe(1500)
    expect(parseNumber('1,500', 'en-US')).toBe(1500)
    expect(parseNumber('1.234.567,89', 'de-DE')).toBe(1234567.89)
    expect(parseNumber('1234,5', 'de-DE')).toBe(1234.5)
    expect(parseNumber('1500', 'de-DE')).toBe(1500)
    expect(parseNumber(',5', 'de-DE')).toBe(0.5)
    expect(parseNumber('-.5', 'en-US')).toBe(-0.5)
    expect(parseNumber('5.', 'en-US')).toBe(5)
  })

  it('accepts a space or apostrophe as group separator', () => {
    expect(parseNumber('1 234,5', 'fr-FR')).toBe(1234.5)
    expect(parseNumber('1\u202f234,5', 'fr-FR')).toBe(1234.5)
    expect(parseNumber("1'234.5", 'de-CH')).toBe(1234.5)
    expect(parseNumber('1’234.5', 'de-CH')).toBe(1234.5)
  })

  it('rejects a group separator that is not in a well-formed grouped number', () => {
    expect(parseNumber('1.5', 'de-DE')).toBeNaN()
    expect(parseNumber('1.50', 'de-DE')).toBeNaN()
    expect(parseNumber('1.2.3', 'de-DE')).toBeNaN()
    expect(parseNumber('1,5', 'en-US')).toBeNaN()
    expect(parseNumber('1,2345', 'en-US')).toBeNaN()
    expect(parseNumber('1234,567', 'en-US')).toBeNaN()
    expect(parseNumber(',123', 'en-US')).toBeNaN()
    expect(parseNumber('1,234,5', 'en-US')).toBeNaN()
    expect(parseNumber('1 5', 'en-US')).toBeNaN()
  })

  it('returns null for an empty string and NaN for text', () => {
    expect(parseNumber('  ', 'en-US')).toBeNull()
    expect(parseNumber('.', 'en-US')).toBeNaN()
    expect(parseNumber('abc', 'en-US')).toBeNaN()
    expect(parseNumber('1.2.3', 'en-US')).toBeNaN()
  })
})

describe('parseDuration', () => {
  it('reads clock notation, units and decimal hours', () => {
    expect(parseDuration('1:30', 'en-US')).toBe(90)
    expect(parseDuration('1h 30m', 'en-US')).toBe(90)
    expect(parseDuration('90m', 'en-US')).toBe(90)
    expect(parseDuration('2h', 'en-US')).toBe(120)
    expect(parseDuration('1,5', 'de-DE')).toBe(90)
    expect(parseDuration('1.5', 'en-US')).toBe(90)
    expect(parseDuration('-0:15', 'en-US')).toBe(-15)
    expect(parseDuration('1.234,5', 'de-DE')).toBe(74070)
  })

  it('rejects decimal hours in the notation of the other locale', () => {
    expect(parseDuration('1.5', 'de-DE')).toBeNaN()
    expect(parseDuration('1,5', 'en-US')).toBeNaN()
  })

  it('returns null for an empty string and NaN for text', () => {
    expect(parseDuration('', 'en-US')).toBeNull()
    expect(parseDuration('soon', 'en-US')).toBeNaN()
    expect(parseDuration('1:75', 'en-US')).toBeNaN()
  })
})

describe('getCurrencySymbol', () => {
  it('returns the symbol of the currency', () => {
    expect(getCurrencySymbol('en-US', 'EUR')).toBe('€')
    expect(getCurrencySymbol('de-DE', 'EUR')).toBe('€')
    expect(getCurrencySymbol('en-US', 'USD')).toBe('$')
  })

  it('follows the locale for currencies it writes differently', () => {
    expect(getCurrencySymbol('de-DE', 'USD')).toBe('$')
    expect(getCurrencySymbol('en-US', 'CHF')).toBe('CHF')
  })
})

describe('formatRelativeTime', () => {
  const now = new Date('2026-11-29T10:00:00Z')
  const ago = (seconds: number) => new Date(now.getTime() - seconds * 1000)
  const en = {locale: 'en-US', now}
  const de = {locale: 'de-DE', now}

  it('writes minutes, hours and days in German', () => {
    expect(formatRelativeTime(ago(12 * 60), de)).toBe('vor 12 Minuten')
    expect(formatRelativeTime(ago(-3 * 24 * 3600), de)).toBe('in 3 Tagen')
    expect(formatRelativeTime(ago(2 * 3600), de)).toBe('vor 2 Stunden')
  })

  it('takes the largest unit the span fills, cut to whole units', () => {
    expect(formatRelativeTime(ago(59 * 60 + 59), en)).toBe('59 minutes ago')
    expect(formatRelativeTime(ago(3600), en)).toBe('1 hour ago')
    expect(formatRelativeTime(ago(23 * 3600), en)).toBe('23 hours ago')
    expect(formatRelativeTime(ago(6 * 24 * 3600), en)).toBe('6 days ago')
    expect(formatRelativeTime(ago(14 * 24 * 3600), en)).toBe('2 weeks ago')
    expect(formatRelativeTime(ago(29 * 24 * 3600), en)).toBe('4 weeks ago')
    expect(formatRelativeTime(ago(30 * 24 * 3600), en)).toBe('last month')
    expect(formatRelativeTime(ago(75 * 24 * 3600), en)).toBe('2 months ago')
    expect(formatRelativeTime(ago(364 * 24 * 3600), en)).toBe('11 months ago')
    expect(formatRelativeTime(ago(365 * 24 * 3600), en)).toBe('last year')
    expect(formatRelativeTime(ago(3 * 365 * 24 * 3600), en)).toBe('3 years ago')
  })

  it('is "now" within a minute either way', () => {
    expect(formatRelativeTime(ago(59), en)).toBe('now')
    expect(formatRelativeTime(ago(-30), en)).toBe('now')
    expect(formatRelativeTime(ago(0), de)).toBe('jetzt')
  })

  it('names the day before and after where the locale has a word, unless numeric is always', () => {
    expect(formatRelativeTime(ago(26 * 3600), en)).toBe('yesterday')
    expect(formatRelativeTime(ago(-26 * 3600), de)).toBe('morgen')
    expect(formatRelativeTime(ago(26 * 3600), {...en, numeric: 'always'})).toBe('1 day ago')
  })

  it('takes a Date, an ISO string or milliseconds; anything else is no time', () => {
    expect(formatRelativeTime('2026-11-29T09:48:00Z', en)).toBe('12 minutes ago')
    expect(formatRelativeTime(now.getTime() + 5 * 60_000, en)).toBe('in 5 minutes')
    expect(formatRelativeTime('soon', en)).toBe(EMPTY_VALUE)
    expect(formatRelativeTime(Number.NaN, en)).toBe(EMPTY_VALUE)
  })

  it('measures against the clock without now', () => {
    expect(formatRelativeTime(new Date(Date.now() - 3 * 60_000), {locale: 'en-US'})).toBe('3 minutes ago')
  })
})
