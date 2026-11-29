// Absolute Datums-Formatierung (Konsument: DatePicker). Formatter werden pro
// Locale und Modus gecacht, weil Intl.DateTimeFormat teuer zu erzeugen ist.

type Input = Date | string
type Mode = 'list' | 'detail'

const OPTIONS: Record<Mode, Intl.DateTimeFormatOptions> = {
  list: {day: 'numeric', month: 'long', year: 'numeric'},
  detail: {day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'},
}

const cache = new Map<string, Intl.DateTimeFormat>()

function formatter(locale: string, mode: Mode, timeZone: string | undefined): Intl.DateTimeFormat {
  const key = `${locale}|${mode}|${timeZone ?? ''}`
  let f = cache.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat(locale, {...OPTIONS[mode], timeZone})
    cache.set(key, f)
  }
  return f
}

/** `date` in the locale's long form; with `timeZone` the day and time in that zone, else in the runtime's. */
export function formatAbsoluteDate(date: Input, mode: Mode, locale: string, timeZone?: string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return formatter(locale, mode, timeZone).format(d)
}

// Values of the date field types are strings without a time zone: `YYYY-MM-DD`,
// `YYYY-MM` and `HH:mm`. They are read as UTC parts and formatted in UTC, so
// the shown day never depends on the time zone of the reader.

type ValueKind = 'date' | 'month' | 'time'

const VALUE_OPTIONS: Record<ValueKind, Intl.DateTimeFormatOptions> = {
  date: {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC'},
  month: {month: 'short', year: 'numeric', timeZone: 'UTC'},
  time: {hour: '2-digit', minute: '2-digit', timeZone: 'UTC'},
}

const valueCache = new Map<string, Intl.DateTimeFormat>()

function valueFormatter(locale: string, kind: ValueKind): Intl.DateTimeFormat {
  const key = `${locale}|${kind}`
  let f = valueCache.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat(locale, VALUE_OPTIONS[kind])
    valueCache.set(key, f)
  }
  return f
}

/** `2026-05-19` as the locale's short date. Text that is not a date is returned unchanged. */
export function formatDateValue(value: string, locale: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!match) return value
  return valueFormatter(locale, 'date').format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))))
}

/** `2026-05` as the locale's month and year. Text that is not a month is returned unchanged. */
export function formatMonthValue(value: string, locale: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value)
  if (!match) return value
  return valueFormatter(locale, 'month').format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1)))
}

/** `14:30` in the locale's clock notation. Text that is not a time is returned unchanged. */
export function formatTimeValue(value: string, locale: string): string {
  const match = /^(\d{2}):(\d{2})/.exec(value)
  if (!match) return value
  return valueFormatter(locale, 'time').format(new Date(Date.UTC(1970, 0, 1, Number(match[1]), Number(match[2]))))
}

// Values of the `datetime` field type are instants in ISO 8601, e.g. `2026-05-20T14:30:00Z` or with an offset. They
// are shown, filtered and grouped in a display zone: an IANA name such as `Europe/Berlin`, or `undefined` for the
// zone of the runtime.

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i

/** The instant of a `datetime` value: an ISO 8601 date and time with `Z` or an offset, or a `Date`; else `null`. */
export function parseInstant(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  if (typeof value !== 'string' || !ISO_INSTANT.test(value)) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** `date` as a `datetime` value: ISO 8601 in UTC to the second, without fractions (`2026-05-20T14:30:00Z`). */
export function toInstantValue(date: Date): string {
  return `${date.toISOString().slice(0, 19)}Z`
}

interface ZonedParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

const partsCache = new Map<string, Intl.DateTimeFormat>()

function zonedParts(date: Date, timeZone: string | undefined): ZonedParts {
  const key = timeZone ?? ''
  let f = partsCache.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    partsCache.set(key, f)
  }
  const parts: Record<string, number> = {}
  for (const part of f.formatToParts(date)) if (part.type !== 'literal') parts[part.type] = Number(part.value)
  return {year: parts.year!, month: parts.month!, day: parts.day!, hour: parts.hour! % 24, minute: parts.minute!, second: parts.second!}
}

const pad = (value: number, length = 2) => String(value).padStart(length, '0')

/** The calendar day (`YYYY-MM-DD`) of a `datetime` value in `timeZone`; `null` for a value that is no instant. */
export function zonedDayOf(value: unknown, timeZone?: string): string | null {
  const date = parseInstant(value)
  if (date === null) return null
  const parts = zonedParts(date, timeZone)
  return `${pad(parts.year, 4)}-${pad(parts.month)}-${pad(parts.day)}`
}

/** The time of day (`HH:mm`) of a `datetime` value in `timeZone`; `null` for a value that is no instant. */
export function zonedTimeOf(value: unknown, timeZone?: string): string | null {
  const date = parseInstant(value)
  if (date === null) return null
  const parts = zonedParts(date, timeZone)
  return `${pad(parts.hour)}:${pad(parts.minute)}`
}

/** How far `timeZone` is ahead of UTC at the instant `utc`, in milliseconds. */
function zoneOffset(utc: number, timeZone: string | undefined): number {
  const whole = Math.floor(utc / 1000) * 1000
  const parts = zonedParts(new Date(whole), timeZone)
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - whole
}

/**
 * The `datetime` value of the wall-clock time `time` (`HH:mm`) on `day` (`YYYY-MM-DD`) in `timeZone`; `null` when
 * either is malformed. A time the zone skips when its clocks go forward resolves to the instant an hour later.
 */
export function zonedInstantOf(day: string, time: string, timeZone?: string): string | null {
  const dayMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(time)
  if (!dayMatch || !timeMatch) return null
  const wall = Date.UTC(Number(dayMatch[1]), Number(dayMatch[2]) - 1, Number(dayMatch[3]), Number(timeMatch[1]), Number(timeMatch[2]))
  if (Number.isNaN(wall)) return null
  const first = wall - zoneOffset(wall, timeZone)
  const second = wall - zoneOffset(first, timeZone)
  return toInstantValue(new Date(second === first ? first : Math.max(first, second)))
}

/** The instant `day` (`YYYY-MM-DD`) begins in `timeZone`, for a query that compares `datetime` values with days. */
export function dayStartInstant(day: string, timeZone?: string): string | null {
  return zonedInstantOf(day, '00:00', timeZone)
}

const dateTimeCache = new Map<string, Intl.DateTimeFormat>()

/**
 * A `datetime` value as the locale's short date and time in `timeZone` (`20.05.2026, 16:30` in `de-DE` and
 * `Europe/Berlin`). Text that is no instant is returned unchanged.
 */
export function formatDateTimeValue(value: string, locale: string, timeZone?: string): string {
  const date = parseInstant(value)
  if (date === null) return value
  const key = `${locale}|${timeZone ?? ''}`
  let f = dateTimeCache.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat(locale, {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone})
    dateTimeCache.set(key, f)
  }
  return f.format(date)
}
