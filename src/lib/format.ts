// Number formats shared by table cells, fields and forms. Pure functions: the
// locale is an argument, so they run on the server as well. Components read
// the locale from `useUiLocale()` and pass it in.

export interface NumberFormatOptions {
  locale: string
  /** Fixed number of fraction digits. Default 0 for integers, up to 2 otherwise. */
  decimals?: number
}

export interface CurrencyFormatOptions {
  locale: string
  /** ISO 4217 code, e.g. `EUR`. */
  currency: string
  decimals?: number
}

export interface PercentFormatOptions {
  locale: string
  decimals?: number
  /** `fraction`: 0.25 is 25 %. `percent`: 25 is 25 %. Default `fraction`. */
  basis?: 'fraction' | 'percent'
}

/** `hm`: 1:30. `decimal`: 1.5 hours. `units`: hours and minutes named, e.g. "1 hr 30 min", "1 Std. 30 Min.". */
export type DurationDisplay = 'hm' | 'decimal' | 'units'

export interface DurationFormatOptions {
  locale: string
  /**
   * `hm`: 1:30. `decimal`: 1.5 with the locale's decimal separator. `units`: hours and minutes with the locale's short
   * unit names, a part that is zero left out. Default `hm`.
   */
  display?: DurationDisplay
}

/** The placeholder for a missing value in a numeric cell. */
export const EMPTY_VALUE = '–'

const formatters = new Map<string, Intl.NumberFormat>()

/** `Intl.NumberFormat` instances are costly to create; a table formats thousands of cells with a handful of them. */
function numberFormat(locale: string, options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options)}`
  let formatter = formatters.get(key)
  if (formatter === undefined) {
    formatter = new Intl.NumberFormat(locale, options)
    formatters.set(key, formatter)
  }
  return formatter
}

function isMissing(value: number | null | undefined): value is null | undefined {
  return value == null || Number.isNaN(value)
}

export function formatNumber(value: number | null | undefined, {locale, decimals}: NumberFormatOptions): string {
  if (isMissing(value)) return EMPTY_VALUE
  return numberFormat(locale, {
    minimumFractionDigits: decimals ?? 0,
    maximumFractionDigits: decimals ?? 2,
  }).format(value)
}

export function formatCurrency(value: number | null | undefined, {locale, currency, decimals}: CurrencyFormatOptions): string {
  if (isMissing(value)) return EMPTY_VALUE
  return numberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatPercent(
  value: number | null | undefined,
  {locale, decimals = 0, basis = 'fraction'}: PercentFormatOptions,
): string {
  if (isMissing(value)) return EMPTY_VALUE
  return numberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(basis === 'percent' ? value / 100 : value)
}

/** "1 hr 30 min": the hours and the minutes of `total` minutes, each left out while it is zero, 0 as minutes. */
function durationUnits(total: number, locale: string): string {
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  const unit = (value: number, name: 'hour' | 'minute') => numberFormat(locale, {style: 'unit', unit: name, unitDisplay: 'short'}).format(value)
  if (hours === 0) return unit(minutes, 'minute')
  return minutes === 0 ? unit(hours, 'hour') : `${unit(hours, 'hour')} ${unit(minutes, 'minute')}`
}

/** Formats a duration given in minutes. */
export function formatDuration(minutes: number | null | undefined, {locale, display = 'hm'}: DurationFormatOptions): string {
  if (isMissing(minutes)) return EMPTY_VALUE
  if (display === 'decimal') return formatNumber(minutes / 60, {locale, decimals: 2})
  const sign = minutes < 0 ? '-' : ''
  const total = Math.round(Math.abs(minutes))
  if (display === 'units') return `${sign}${durationUnits(total, locale)}`
  return `${sign}${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export interface RelativeTimeFormatOptions {
  locale: string
  /** The moment the time is relative to. Default: the clock of the runtime. */
  now?: Date
  /** `auto` writes "yesterday" and "now" where the locale has a word for them, `always` "1 day ago". Default `auto`. */
  numeric?: 'auto' | 'always'
}

const relativeFormatters = new Map<string, Intl.RelativeTimeFormat>()

const MINUTE = 60
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY
const MONTH = 30.436875 * DAY
const YEAR = 365 * DAY

/** From how many seconds on a unit is used, largest first; below a minute the time is "now". */
const RELATIVE_UNITS: readonly [Intl.RelativeTimeFormatUnit, number, number][] = [
  ['year', YEAR, YEAR],
  ['month', 30 * DAY, MONTH],
  ['week', WEEK, WEEK],
  ['day', DAY, DAY],
  ['hour', HOUR, HOUR],
  ['minute', MINUTE, MINUTE],
]

/**
 * `date` relative to `now` in the largest unit it fills: "12 minutes ago", "in 3 days", "2 months ago". Under a
 * minute either way it is "now" (with `numeric: 'always'` "in 0 seconds"). Units count whole elapsed spans, not
 * calendar days: 23 hours ago is "23 hours ago", not "yesterday"; from 30 days on months, from 365 days years.
 * `date` is a `Date`, an ISO string or milliseconds; anything that is no time gives `EMPTY_VALUE`.
 */
export function formatRelativeTime(date: Date | string | number, {locale, now, numeric = 'auto'}: RelativeTimeFormatOptions): string {
  const time = date instanceof Date ? date.getTime() : typeof date === 'number' ? date : Date.parse(date)
  if (!Number.isFinite(time)) return EMPTY_VALUE
  const key = `${locale}|${numeric}`
  let formatter = relativeFormatters.get(key)
  if (formatter === undefined) {
    formatter = new Intl.RelativeTimeFormat(locale, {numeric})
    relativeFormatters.set(key, formatter)
  }
  const seconds = (time - (now ?? new Date()).getTime()) / 1000
  for (const [unit, from, size] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= from) return formatter.format(Math.trunc(seconds / size) || Math.sign(seconds), unit)
  }
  return formatter.format(0, 'second')
}

/** The symbol of a currency in the locale's notation (`€`, `$`), or the ISO code when there is none. */
export function getCurrencySymbol(locale: string, currency: string): string {
  const parts = numberFormat(locale, {style: 'currency', currency}).formatToParts(0)
  return parts.find(part => part.type === 'currency')?.value ?? currency
}

function separators(locale: string): {group: string; decimal: string} {
  const parts = numberFormat(locale).formatToParts(12345.6)
  return {
    group: parts.find(part => part.type === 'group')?.value ?? '',
    decimal: parts.find(part => part.type === 'decimal')?.value ?? '.',
  }
}

const SPACES = ' \u00a0\u202f'

function escapeForClass(chars: string): string {
  return chars.replace(/[\\\]^-]/g, '\\$&')
}

/**
 * Reads a number typed in the locale's notation. Returns `null` for an empty
 * string and `NaN` for text that is not a number. A grouping separator counts
 * only in a well-formed grouped number: one to three digits, then groups of
 * three (`1.234,5` in `de-DE`, `1,234.5` in `en-US`). `1.5` in `de-DE` is not a
 * number there, nor is `1,5` in `en-US`. Where the locale groups with a space or
 * an apostrophe, any of the usual spellings of it is accepted.
 */
export function parseNumber(text: string, locale: string): number | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  const {group, decimal} = separators(locale)
  const groupChars = SPACES + (/^['’]$/.test(group) ? "'’" : group.trim() === '' ? '' : group)
  const parts = trimmed.split(decimal)
  if (parts.length > 2) return Number.NaN
  const [integer, fraction = ''] = parts
  if (!/^\d*$/.test(fraction)) return Number.NaN
  const groupClass = `[${escapeForClass(groupChars)}]`
  const grouped = new RegExp(`^([+-]?)(\\d{1,3}(?:${groupClass}\\d{3})+|\\d+)$`).exec(integer)
  if (grouped) {
    const digits = grouped[2].replace(new RegExp(groupClass, 'g'), '')
    return Number(`${grouped[1]}${digits}.${fraction || '0'}`)
  }
  // `.5` and `-.5` have no integer digits, `5,` has no fraction digits.
  const bare = /^([+-]?)$/.exec(integer)
  if (bare && fraction !== '') return Number(`${bare[1]}0.${fraction}`)
  return Number.NaN
}

/**
 * Reads a duration and returns minutes. Accepts `1:30`, `1h 30m`, `90m` and
 * a decimal number of hours in the locale's notation (`1,5`). Returns `null`
 * for an empty string and `NaN` for text that is not a duration.
 */
export function parseDuration(text: string, locale: string): number | null {
  const trimmed = text.trim().toLowerCase()
  if (trimmed === '') return null
  const clock = /^(-)?(\d+):([0-5]?\d)$/.exec(trimmed)
  if (clock) return (clock[1] ? -1 : 1) * (Number(clock[2]) * 60 + Number(clock[3]))
  const units = /^(-)?(?:(\d+)\s*h)?\s*(?:(\d+)\s*m(?:in)?)?$/.exec(trimmed)
  if (units && (units[2] !== undefined || units[3] !== undefined)) {
    return (units[1] ? -1 : 1) * (Number(units[2] ?? 0) * 60 + Number(units[3] ?? 0))
  }
  const hours = parseNumber(trimmed, locale)
  if (hours === null || Number.isNaN(hours)) return Number.NaN
  return Math.round(hours * 60)
}
