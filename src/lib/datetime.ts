// Absolute Datums-Formatierung (Konsument: DatePicker). Formatter werden pro
// Locale und Modus gecacht, weil Intl.DateTimeFormat teuer zu erzeugen ist.

type Input = Date | string
type Mode = 'list' | 'detail'

const OPTIONS: Record<Mode, Intl.DateTimeFormatOptions> = {
  list: {day: 'numeric', month: 'long', year: 'numeric'},
  detail: {day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'},
}

const cache = new Map<string, Intl.DateTimeFormat>()

function formatter(locale: string, mode: Mode): Intl.DateTimeFormat {
  const key = `${locale}|${mode}`
  let f = cache.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat(locale, OPTIONS[mode])
    cache.set(key, f)
  }
  return f
}

export function formatAbsoluteDate(date: Input, mode: Mode, locale: string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return formatter(locale, mode).format(d)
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
