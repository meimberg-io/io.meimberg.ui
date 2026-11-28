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

export type DurationDisplay = 'hm' | 'decimal'

export interface DurationFormatOptions {
  locale: string
  /** `hm`: 1:30. `decimal`: 1.5 with the locale's decimal separator. Default `hm`. */
  display?: DurationDisplay
}

/** The placeholder for a missing value in a numeric cell. */
export const EMPTY_VALUE = '–'

function isMissing(value: number | null | undefined): value is null | undefined {
  return value == null || Number.isNaN(value)
}

export function formatNumber(value: number | null | undefined, {locale, decimals}: NumberFormatOptions): string {
  if (isMissing(value)) return EMPTY_VALUE
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals ?? 0,
    maximumFractionDigits: decimals ?? 2,
  }).format(value)
}

export function formatCurrency(value: number | null | undefined, {locale, currency, decimals}: CurrencyFormatOptions): string {
  if (isMissing(value)) return EMPTY_VALUE
  return new Intl.NumberFormat(locale, {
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
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(basis === 'percent' ? value / 100 : value)
}

/** Formats a duration given in minutes. */
export function formatDuration(minutes: number | null | undefined, {locale, display = 'hm'}: DurationFormatOptions): string {
  if (isMissing(minutes)) return EMPTY_VALUE
  if (display === 'decimal') return formatNumber(minutes / 60, {locale, decimals: 2})
  const sign = minutes < 0 ? '-' : ''
  const total = Math.round(Math.abs(minutes))
  return `${sign}${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** The symbol of a currency in the locale's notation (`€`, `$`), or the ISO code when there is none. */
export function getCurrencySymbol(locale: string, currency: string): string {
  const parts = new Intl.NumberFormat(locale, {style: 'currency', currency}).formatToParts(0)
  return parts.find(part => part.type === 'currency')?.value ?? currency
}

function separators(locale: string): {group: string; decimal: string} {
  const parts = new Intl.NumberFormat(locale).formatToParts(12345.6)
  return {
    group: parts.find(part => part.type === 'group')?.value ?? '',
    decimal: parts.find(part => part.type === 'decimal')?.value ?? '.',
  }
}

/**
 * Reads a number typed in the locale's notation. Returns `null` for an empty
 * string and `NaN` for text that is not a number.
 */
export function parseNumber(text: string, locale: string): number | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  const {group, decimal} = separators(locale)
  let normalised = trimmed.replace(/[\s  ]/g, '')
  if (group) normalised = normalised.split(group).join('')
  if (decimal !== '.') normalised = normalised.replace(decimal, '.')
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(normalised)) return Number.NaN
  return Number(normalised)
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
