// The text of a field's value as a table cell shows it. Pure functions with
// the locale as an argument, so a server, an export and a custom cell format
// a value the way the table does.

import {formatDateTimeValue, formatDateValue, formatMonthValue, formatTimeValue, parseInstant, toInstantValue} from './datetime'
import {getFieldReference, isNumericField} from './fields'
import type {DateFieldDefinition, FieldDefinition, FieldFile, FieldOption} from './fields'
import {EMPTY_VALUE, formatCurrency, formatDuration, formatNumber, formatPercent, type DurationDisplay} from './format'

// Text held aside while the inline rules run, as `<index>`: code and escaped characters are literal.
const HELD = /(\d+)/g
const FENCE = /^ {0,3}(`{3,}|~{3,})/
const REFERENCE_DEFINITION = /^ {0,3}\[[^\]]+\]:\s*\S/
const RULE_OR_UNDERLINE = /^ {0,3}(?:(?:[-*_]\s*){3,}|=+|-+)\s*$/
const TABLE_DELIMITER = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)+\|?\s*$/
const BLOCK_QUOTE = /^\s*>\s?/
const LIST_MARKER = /^\s*(?:[-*+]|\d{1,9}[.)])\s+(?:\[[ xX]\]\s+)?/
const HEADING = /^\s{0,3}#{1,6}(?:\s+|$)/
const CLOSING_HASHES = /\s+#+\s*$/
const BLOCK_TAGS = new Set(['br', 'p', 'div', 'li', 'ul', 'ol', 'tr', 'td', 'th', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'hr'])
const NAMED_ENTITIES: Record<string, string> = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' '}

function decodeEntities(text: string): string {
  return text.replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]+));/gi, (entity, decimal?: string, hex?: string, name?: string) => {
    if (name !== undefined) return NAMED_ENTITIES[name.toLowerCase()] ?? entity
    const code = decimal !== undefined ? Number(decimal) : Number.parseInt(hex!, 16)
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity
  })
}

/** The lines of the Markdown without block syntax; a fenced code block becomes one held text. */
function blockText(markdown: string, hold: (text: string) => string): string[] {
  const lines: string[] = []
  let fence: string | null = null
  let code: string[] = []
  for (const raw of markdown.split(/\r\n?|\n/)) {
    const fenceMatch = FENCE.exec(raw)
    if (fence !== null) {
      if (fenceMatch !== null && fenceMatch[1]![0] === fence[0] && fenceMatch[1]!.length >= fence.length && raw.trim() === fenceMatch[1]) {
        lines.push(hold(code.join(' ')))
        fence = null
        code = []
      } else {
        code.push(raw)
      }
      continue
    }
    if (fenceMatch !== null) {
      fence = fenceMatch[1]!
      continue
    }
    if (REFERENCE_DEFINITION.test(raw) || RULE_OR_UNDERLINE.test(raw) || TABLE_DELIMITER.test(raw)) continue
    let line = raw
    while (BLOCK_QUOTE.test(line)) line = line.replace(BLOCK_QUOTE, '')
    line = line.replace(LIST_MARKER, '')
    if (HEADING.test(line)) line = line.replace(HEADING, '').replace(CLOSING_HASHES, '')
    if (/^\s*\|/.test(line)) line = line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim()).join(' ')
    lines.push(line)
  }
  // An unclosed fence runs to the end of the text.
  if (fence !== null) lines.push(hold(code.join(' ')))
  return lines
}

/** The Markdown with emphasis, links, images, code marks and HTML tags removed, their text kept. */
function inlineText(text: string): string {
  let result = text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/!\[([^\]]*)\]\[[^\]]*\]/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
    .replace(/<((?:https?|ftp|mailto):[^\s<>]+)>/gi, '$1')
    .replace(/<([^\s<>@]+@[^\s<>]+)>/g, '$1')
    .replace(/<\/?([A-Za-z][A-Za-z0-9-]*)(?:\s[^<>]*)?\/?>/g, (_, tag: string) => (BLOCK_TAGS.has(tag.toLowerCase()) ? ' ' : ''))
  for (let previous = ''; previous !== result; ) {
    previous = result
    result = result
      .replace(/~~(?=\S)([\s\S]*?\S)~~/g, '$1')
      .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '$1')
      .replace(/(^|[^\p{L}\p{N}_])__(?=\S)([\s\S]*?\S)__(?![\p{L}\p{N}_])/gu, '$1$2')
      .replace(/\*(?=\S)([\s\S]*?\S)\*/g, '$1')
      .replace(/(^|[^\p{L}\p{N}_])_(?=\S)([\s\S]*?\S)_(?![\p{L}\p{N}_])/gu, '$1$2')
  }
  return result
}

const PLAIN_TEXT_CACHE_SIZE = 500
const plainTexts = new Map<string, string>()

/**
 * The plain text of a `richText` value: the Markdown without its syntax, in one line. Headings, lists, quotes,
 * tables, emphasis, links (their text), images (their alternative text), code and HTML tags give their text; line
 * breaks and runs of whitespace become one space.
 */
export function richTextPlainText(markdown: string): string {
  const cached = plainTexts.get(markdown)
  if (cached !== undefined) return cached
  const held: string[] = []
  const hold = (text: string) => `${held.push(text) - 1}`
  const source = markdown.replace(/[]/g, '').replace(/<!--[\s\S]*?(?:-->|$)/g, ' ')
  const text = blockText(source, hold)
    .join('\n')
    .replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, _ticks: string, code: string) => hold(code.trim()))
    .replace(/\\([!-/:-@[-`{-~])/g, (_, character: string) => hold(character))
    .replace(/\\$/gm, '')
  const plain = decodeEntities(inlineText(text))
    .replace(HELD, (_, index: string) => held[Number(index)] ?? '')
    .replace(/\s+/g, ' ')
    .trim()
  if (plainTexts.size >= PLAIN_TEXT_CACHE_SIZE) plainTexts.clear()
  plainTexts.set(markdown, plain)
  return plain
}

/** The plain text of a `richText` value of unknown shape; `''` for anything that is no string. */
export function richTextValueText(value: unknown): string {
  return typeof value === 'string' ? richTextPlainText(value) : ''
}

/** The files a `files` value holds: its entries with a name; anything else holds none. */
export function fieldFilesOf(value: unknown): FieldFile[] {
  if (!Array.isArray(value)) return []
  return value.filter((file): file is FieldFile => typeof file === 'object' && file !== null && typeof (file as {name?: unknown}).name === 'string')
}

/** How a secret reads wherever it shows: always the same dots, so the text does not give away its length. */
export const SECRET_MASK = '••••••••'

/**
 * A colour as a `color` field stores it, `#rrggbb` in lower case: from `#rgb`, `#rrggbb`, either without `#`, in
 * any case and with spaces around; `null` for any other text.
 */
export function parseHexColor(text: string): string | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim())
  if (match === null) return null
  const digits = match[1].toLowerCase()
  return `#${digits.length === 3 ? [...digits].map(digit => digit + digit).join('') : digits}`
}

/** The words of a boolean field without labels of its own. */
export interface FieldFormatLabels {
  yes: string
  no: string
}

export const defaultFieldFormatLabels: FieldFormatLabels = {yes: 'Yes', no: 'No'}

export interface FieldFormatOptions {
  /** BCP-47 locale for numbers and dates. */
  locale: string
  /** Overrides the display of duration fields; a view option. */
  durationDisplay?: DurationDisplay
  /** Default: English. */
  labels?: Partial<FieldFormatLabels>
  /** The user's time zone: where a `datetime` field without a `timeZone` of its own is shown. Default: the runtime's. */
  timeZone?: string
}

/** The display zone of a `datetime` field: its own `timeZone`, else `timeZone` of the options. */
export function displayTimeZoneOf<Row>(field: FieldDefinition<Row>, timeZone: string | undefined): string | undefined {
  return field.type === 'datetime' ? (field.timeZone ?? timeZone) : timeZone
}

/** The option of a select value, if the field has it. */
export function findFieldOption<Row>(field: FieldDefinition<Row>, value: unknown): FieldOption | undefined {
  if (field.type !== 'select' && field.type !== 'multiSelect') return undefined
  return field.options.find(option => option.value === value)
}

/** `true` when a cell has nothing to show for the value: `null`, `undefined`, `''`, `NaN`, an empty array. */
export function isMissingFieldValue(value: unknown): boolean {
  if (value == null || value === '') return true
  if (typeof value === 'number') return Number.isNaN(value)
  if (Array.isArray(value)) return value.length === 0
  return false
}

function formatNumeric<Row>(field: FieldDefinition<Row>, value: number | null | undefined, options: FieldFormatOptions): string {
  const {locale} = options
  switch (field.type) {
    case 'number':
      return `${formatNumber(value, {locale, decimals: field.decimals})}${value != null && field.unit ? ` ${field.unit}` : ''}`
    case 'currency':
      return formatCurrency(value, {locale, currency: field.currency, decimals: field.decimals})
    case 'percent':
      return formatPercent(value, {locale, decimals: field.decimals, basis: field.basis})
    case 'duration':
      return formatDuration(value, {locale, display: options.durationDisplay ?? field.display})
    default:
      return EMPTY_VALUE
  }
}

function formatDateLike(field: DateFieldDefinition<unknown>, value: unknown, locale: string): string {
  if (field.type === 'dateRange') {
    const range = value as {from: string | null; to: string | null}
    const from = range.from ? formatDateValue(range.from, locale) : ''
    const to = range.to ? formatDateValue(range.to, locale) : ''
    return from || to ? `${from} – ${to}`.trim() : EMPTY_VALUE
  }
  const text = String(value)
  if (field.type === 'month') return formatMonthValue(text, locale)
  if (field.type === 'time') return formatTimeValue(text, locale)
  return formatDateValue(text, locale)
}

/**
 * The plain text of a value as the table shows it. Missing values give `EMPTY_VALUE`. A `datetime` value gives
 * its date and time in the field's display zone. A `richText` value gives its
 * plain text in one line (`richTextPlainText`), a `files` value the names of its files, separated by commas.
 */
export function formatFieldText<Row>(field: FieldDefinition<Row>, value: unknown, options: FieldFormatOptions): string {
  if (isMissingFieldValue(value)) return EMPTY_VALUE
  if (isNumericField(field)) return formatNumeric(field, typeof value === 'number' ? value : null, options)
  switch (field.type) {
    case 'text':
      return field.secret === true ? SECRET_MASK : String(value)
    case 'color':
      return String(value).toUpperCase()
    case 'richText':
      return richTextValueText(value) || EMPTY_VALUE
    case 'files': {
      const names = fieldFilesOf(value).map(file => file.name)
      return names.length === 0 ? EMPTY_VALUE : names.join(', ')
    }
    case 'date':
    case 'month':
    case 'time':
    case 'dateRange':
      return formatDateLike(field as DateFieldDefinition<unknown>, value, options.locale)
    case 'datetime': {
      const instant = parseInstant(value)
      return instant === null ? String(value) : formatDateTimeValue(toInstantValue(instant), options.locale, field.timeZone ?? options.timeZone)
    }
    case 'select':
      return findFieldOption(field, value)?.label ?? String(value)
    case 'multiSelect':
      return (value as unknown[]).map(entry => findFieldOption(field, entry)?.label ?? String(entry)).join(', ')
    case 'reference':
    case 'person':
      return getFieldReference(value)?.label ?? EMPTY_VALUE
    case 'boolean':
      return value === true
        ? (field.labels?.true ?? options.labels?.yes ?? defaultFieldFormatLabels.yes)
        : (field.labels?.false ?? options.labels?.no ?? defaultFieldFormatLabels.no)
  }
  return String(value)
}

/**
 * An aggregate as a group head, a footer or a summary row shows it: formatted like the field, a count as an integer,
 * a duration with its units named ("5 hr 30 min") unless the field or the view sets its display.
 */
export function formatFieldAggregate<Row>(field: FieldDefinition<Row>, value: number | null | undefined, options: FieldFormatOptions): string {
  if (value == null) return EMPTY_VALUE
  if (isNumericField(field) && field.aggregate === 'count') return formatNumber(value, {locale: options.locale})
  if (field.type === 'duration') return formatNumeric(field, value, {...options, durationDisplay: options.durationDisplay ?? field.display ?? 'units'})
  return formatNumeric(field, value, options)
}
