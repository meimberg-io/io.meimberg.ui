'use client'

// RecordHistory — the zone "history" of the record page (ST-03): messages,
// changes and events of a record in time, grouped by day in a given time zone,
// with a filter between all, messages and changes, an optional composer and
// loading of older entries.
//
// Structure: a heading per day and a list of the day's entries below it, each
// entry an `article` named by its author and its absolute time. Not a `feed`:
// a feed may own nothing but articles, so the days could not stay headings,
// and older entries load on an explicit button, not while the reader scrolls.
// While entries load, the lists carry `aria-busy`.
//
// With `order: 'newest'` the composer stands above and older entries load
// below; with `oldest` the other way round, as in a conversation. When the
// button that loaded them is gone, the focus moves to the first entry loaded.
//
// The server and the browser read different clocks and time zones. Until the
// history is mounted it therefore renders what both agree on: times as date and
// time, days and times in UTC unless `timeZone` is given, and "today" and
// relative times only when `now` is given.
//
// `variant: 'compact'` shows the entries without filter, days, composer and
// loading: inside a section that names them, or under a small heading of its
// own when it has a `title`. `limit` keeps the newest entries of those the
// filter keeps.
//
// The full form is one card: its title and the filter in the head, the
// composer as one framed input, then the timeline. A hairline runs through the
// markers, one size for everyone (`EventMarker`): a person by picture or
// initials, a system by the glyph of its origin. Each day opens with its name
// and a hairline. Every entry reads the same way: marker, who in bold, what,
// when muted; a note stands in a bubble, a change in one line whose values
// read as their field's role does (a priority as its dot and word, a due date
// as its date, a context as its tile).

import {
  Fragment,
  lazy,
  Suspense,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import {Button} from '../atoms/Button'
import {DueLabel} from '../atoms/DueLabel'
import {SegmentedControl} from '../atoms/SegmentedControl'
import {useRecordFormContext} from '../hooks/form-context'
import {useLabels, useUiLocale} from '../i18n/context'
import {fillLabel} from '../internal/collection/labels'
import {ContextValue, PressureDot, PriorityValue, contextMarkOf, priorityPressureOf} from '../internal/role-value'
import {SECTION_CARD, SECTION_CARD_BODY, SECTION_CARD_HEAD, SECTION_CARD_TITLE} from '../internal/section-card'
import {cn} from '../lib/cn'
import {findFieldOption, formatFieldText, isMissingFieldValue, richTextPlainText, type FieldFormatLabels} from '../lib/field-format'
import {fieldRoleOf, getFieldReference, type FieldDefinition} from '../lib/fields'
import {EMPTY_VALUE, formatRelativeTime} from '../lib/format'
import {normalizeSaveResult, saveFailure, type NormalizedSaveResult} from '../lib/form'
import {historyDays, type RecordFieldChange, type RecordHistoryEntry} from '../lib/record'
import type {RecordHistoryCompose, RecordHistoryFilter, RecordHistoryLabels, RecordHistoryProps} from '../lib/record-components'
import {formatShortcut} from '../lib/shortcut'
import {MarkdownRenderer} from '../atoms/markdown-renderer'
import {EventMarker} from '../particles/EventMarker'
import {AlertTriangle, Send, Zap} from '../particles/icons'
import {Skeleton} from '../ui/skeleton'

export type {RecordHistoryCompose, RecordHistoryFilter, RecordHistoryLabels, RecordHistoryProps} from '../lib/record-components'

const RichTextField = lazy(() => import('./RichTextField').then(module => ({default: module.RichTextField})))

const defaultLabels: RecordHistoryLabels = {
  title: 'History',
  filter: 'Show',
  all: 'All',
  messages: 'Notes',
  changes: 'Changes',
  today: 'Today',
  yesterday: 'Yesterday',
  compose: 'Note',
  composePlaceholder: 'Write a note …',
  send: 'Send',
  sendHint: '{shortcut} to send',
  sending: 'Sending…',
  sendFailed: 'The note could not be sent.',
  loadMore: 'Load older',
  loading: 'Loading older entries…',
  end: 'Beginning of the history',
  empty: 'No history yet',
  emptyFiltered: 'No entries in this selection',
  errorTitle: 'The history could not be loaded.',
  retry: 'Try again',
  system: 'System',
  changed: '{field} {from} → {to}',
  set: '{field} {to}',
  cleared: '{field} cleared',
}

const defaultFormatLabels: FieldFormatLabels = {yes: 'Yes', no: 'No'}

/** Longest value text a change shows; the whole text stands in its tooltip. */
const MAX_VALUE_LENGTH = 120

const SEND_SHORTCUT = 'mod+enter'

/** The glyph of an entry without author and without a glyph of its own origin. */
const SYSTEM_ICON = Zap

// --- Time --------------------------------------------------------------------

const formatters = new Map<string, Intl.DateTimeFormat>()

/** One formatter per kind, locale and time zone: they are costly to create. */
function cached<T extends Intl.DateTimeFormat>(key: string, create: () => T): T {
  let format = formatters.get(key) as T | undefined
  if (format === undefined) {
    format = create()
    formatters.set(key, format)
  }
  return format
}

/** The ISO date of `date` in `timeZone`, the way `historyDays` forms its days. */
function dayKeyOf(date: Date, timeZone: string | undefined): string {
  const format = cached(`day|${timeZone ?? ''}`, () => new Intl.DateTimeFormat('en-CA', {timeZone, year: 'numeric', month: '2-digit', day: '2-digit'}))
  const parts = Object.fromEntries(format.formatToParts(date).map(part => [part.type, part.value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}

/** The ISO date of the day before `day`. */
function dayBefore(day: string): string {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(Date.UTC(year!, month! - 1, date! - 1)).toISOString().slice(0, 10)
}

/**
 * The heading of a day: today, yesterday, else the date with weekday; the year only when it is not the current one.
 * Without `today` the date with weekday and year.
 */
function dayHeading(day: string, today: string | null, labels: RecordHistoryLabels, locale: string): string {
  if (day === today) return labels.today
  if (today !== null && day === dayBefore(today)) return labels.yesterday
  const [year, month, date] = day.split('-').map(Number)
  const withYear = today === null || day.slice(0, 4) !== today.slice(0, 4)
  const format = cached(`heading|${locale}|${withYear}`, () =>
    new Intl.DateTimeFormat(locale, {weekday: 'long', day: 'numeric', month: 'long', year: withYear ? 'numeric' : undefined, timeZone: 'UTC'}),
  )
  return format.format(new Date(Date.UTC(year!, month! - 1, date!)))
}

function absoluteTimeText(time: number, locale: string, timeZone: string | undefined): string {
  const format = cached(`absolute|${locale}|${timeZone ?? ''}`, () => new Intl.DateTimeFormat(locale, {dateStyle: 'medium', timeStyle: 'short', timeZone}))
  return format.format(new Date(time))
}

// --- Changes -----------------------------------------------------------------

interface ValueText {
  text: string
  full: string
}

function clip(text: string): ValueText {
  return {text: text.length > MAX_VALUE_LENGTH ? `${text.slice(0, MAX_VALUE_LENGTH - 1).trimEnd()}…` : text, full: text}
}

/** The text of a value without a field definition: a reference's label, list entries joined, else the value as text. */
function looseValueText(value: unknown): string {
  if (isMissingFieldValue(value)) return EMPTY_VALUE
  const reference = getFieldReference(value)
  if (reference !== null) return reference.label
  if (Array.isArray(value)) return value.map(entry => getFieldReference(entry)?.label ?? String(entry)).join(', ')
  return String(value)
}

/** The template with each `{name}` replaced by its node. */
function fillNodes(template: string, values: Record<string, ReactNode>): ReactNode[] {
  return template.split(/(\{\w+\})/).map((part, index) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1]
    return <Fragment key={index}>{name !== undefined && name in values ? values[name] : part}</Fragment>
  })
}

// --- Selection ---------------------------------------------------------------

function keeps(filter: RecordHistoryFilter, entry: RecordHistoryEntry): boolean {
  return filter === 'all' ? true : filter === 'messages' ? entry.kind === 'message' : entry.kind !== 'message'
}

/** The `limit` newest entries; an entry without a valid time counts as the oldest. */
function newest(entries: readonly RecordHistoryEntry[], limit: number): RecordHistoryEntry[] {
  const timeOf = (entry: RecordHistoryEntry) => {
    const time = Date.parse(entry.at)
    return Number.isNaN(time) ? -Infinity : time
  }
  return entries
    .map((entry, index) => ({entry, index, time: timeOf(entry)}))
    .sort((a, b) => b.time - a.time || a.index - b.index)
    .slice(0, Math.max(0, limit))
    .map(({entry}) => entry)
}

// --- Component ---------------------------------------------------------------

const subscribeNothing = () => () => {}

/** `false` on the server and while the browser hydrates, `true` from then on and in a render that does not hydrate. */
function useMounted(): boolean {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  )
}

export function RecordHistory<Row>({
  entries,
  fields: givenFields,
  compose: givenCompose,
  variant = 'full',
  filter: givenFilter = 'all',
  limit,
  order = 'newest',
  headingLevel = 2,
  timeZone: givenTimeZone,
  now,
  hasMore = false,
  onLoadMore,
  loading = false,
  error = null,
  title,
  className,
  labels,
}: RecordHistoryProps<Row>) {
  const l = useLabels('recordHistory', defaultLabels, labels)
  const formatLabels = useLabels('dataTable', defaultFormatLabels)
  const locale = useUiLocale()
  const form = useRecordFormContext()
  const titleId = useId()
  const compact = variant === 'compact'
  const compose = compact ? undefined : givenCompose
  const [chosenFilter, setFilter] = useState<RecordHistoryFilter>(givenFilter)
  const filter = compact ? givenFilter : chosenFilter
  const rootRef = useRef<HTMLElement>(null)
  const articles = useRef(new Map<string, HTMLElement>())
  const loadRequest = useRef<{entries: readonly RecordHistoryEntry[]; ids: Set<string>} | null>(null)

  const mounted = useMounted()
  const timeZone = givenTimeZone ?? (mounted ? undefined : 'UTC')
  const fields = (givenFields ?? form?.fields) as readonly FieldDefinition<unknown>[] | undefined
  const fieldsById = useMemo(() => new Map((fields ?? []).map(field => [field.id, field])), [fields])

  const visible = useMemo(() => {
    const kept = entries.filter(entry => keeps(filter, entry))
    return limit === undefined ? kept : newest(kept, limit)
  }, [entries, filter, limit])
  const days = useMemo(() => historyDays(visible, {order, timeZone}), [visible, order, timeZone])

  const moment = now !== undefined ? now() : mounted ? new Date() : null
  const nowTime = moment?.getTime() ?? null
  const today = moment === null ? null : dayKeyOf(moment, timeZone)

  const canLoadMore = !compact && hasMore && onLoadMore !== undefined
  const requestMore = () => {
    if (!canLoadMore || loading) return
    loadRequest.current = {entries, ids: new Set(entries.map(entry => entry.id))}
    onLoadMore?.()
  }

  useEffect(() => {
    const request = loadRequest.current
    if (request === null || loading) return
    if (request.entries === entries && error === null) return
    loadRequest.current = null
    const active = document.activeElement
    const focusLost = active === null || active === document.body || !rootRef.current?.contains(active)
    if (!focusLost) return
    const fresh = days.flatMap(day => day.entries).filter(entry => !request.ids.has(entry.id))
    const target = order === 'newest' ? fresh[0] : fresh.at(-1)
    if (target !== undefined) articles.current.get(target.id)?.focus()
  }, [entries, loading, error, days, order])

  const formatValue = (field: FieldDefinition<unknown> | undefined, value: unknown): ValueText =>
    clip(field === undefined ? looseValueText(value) : formatFieldText(field, value, {locale, labels: formatLabels}))

  /** A value of a change as its field's role reads it; the value it changed to carries the colour of its pressure. */
  const changeValue = (field: FieldDefinition<unknown> | undefined, value: unknown, after: boolean): ReactNode => {
    const role = field === undefined ? undefined : fieldRoleOf(field)
    if (field !== undefined && role === 'priority') {
      const option = findFieldOption(field, value)
      const pressure = priorityPressureOf(field, option)
      if (option !== undefined && pressure !== undefined) {
        return after ? (
          <span className="font-medium">
            <PriorityValue label={option.label} pressure={pressure} />
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <PressureDot pressure={pressure} />
            {option.label}
          </span>
        )
      }
    }
    // Until the history knows the user's day, a due date reads as its plain date, the same on server and browser.
    if (field !== undefined && role === 'due' && moment !== null) {
      return (
        <DueLabel
          date={typeof value === 'string' ? value : null}
          today={moment}
          timeZone={field.type === 'datetime' ? (field.timeZone ?? timeZone) : undefined}
          display="date"
          className="align-[-1px] font-medium"
        />
      )
    }
    if (field !== undefined && role === 'context') {
      const mark = contextMarkOf(field, field.type === 'reference' ? value : findFieldOption(field, value))
      if (mark !== undefined) {
        return (
          <span className="font-medium text-foreground">
            <ContextValue mark={mark} />
          </span>
        )
      }
    }
    const text = formatValue(field, value)
    return (
      <span className="font-medium text-foreground break-words" title={text.full === text.text ? undefined : text.full}>
        {text.text}
      </span>
    )
  }

  const changeSentence = (change: RecordFieldChange): ReactNode[] => {
    const field = fieldsById.get(change.field)
    const nodes = {field: <span className="text-secondary-foreground">{field?.label ?? change.field}</span>}
    if (isMissingFieldValue(change.to)) return fillNodes(l.cleared, nodes)
    if (isMissingFieldValue(change.from)) return fillNodes(l.set, {...nodes, to: changeValue(field, change.to, true)})
    return fillNodes(l.changed, {...nodes, from: changeValue(field, change.from, false), to: changeValue(field, change.to, true)})
  }

  const renderEntry = (entry: RecordHistoryEntry) => {
    const time = Date.parse(entry.at)
    const timed = !Number.isNaN(time)
    const author = entry.author?.label ?? l.system
    const absolute = timed ? absoluteTimeText(time, locale, timeZone) : ''
    const register = (element: HTMLElement | null) => {
      if (element === null) articles.current.delete(entry.id)
      else articles.current.set(entry.id, element)
    }
    const timeNode = timed ? (
      <time dateTime={entry.at} title={absolute} className="caption whitespace-nowrap text-muted-foreground">
        {nowTime === null ? absolute : formatRelativeTime(time, {locale, now: new Date(nowTime)})}
      </time>
    ) : null
    // The article is named by its author; the marker beside the name says it again only to the eye.
    const marker = entry.author ? (
      <EventMarker person={entry.author} label={author} decorative className="relative" />
    ) : (
      <EventMarker icon={entry.icon ?? SYSTEM_ICON} label={author} decorative className="relative" />
    )
    const who = entry.author ? <span className="font-semibold text-foreground">{author}</span> : null
    const article = (content: ReactNode) => (
      <article
        ref={register}
        tabIndex={-1}
        aria-label={absolute === '' ? author : `${author}, ${absolute}`}
        data-kind={entry.kind}
        className="grid min-w-0 grid-cols-[1.5rem_minmax(0,1fr)] gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {marker}
        {content}
      </article>
    )

    if (entry.kind === 'message') {
      return article(
        <div className="flex min-w-0 flex-col gap-1">
          <p className="body-sm flex min-h-6 flex-wrap items-center gap-x-1.5">
            <span className="font-semibold text-foreground">{author}</span>
            {timeNode}
          </p>
          <div data-slot="history-note" className="max-w-[62ch] rounded-[2px_10px_10px_10px] bg-surface-2 px-3 py-2 text-foreground">
            <MarkdownRenderer value={entry.text ?? ''} typography="damped" />
          </div>
        </div>,
      )
    }

    const what =
      entry.kind === 'change'
        ? (entry.changes ?? []).map((change, index) => (
            <Fragment key={index}>
              {index > 0 && ', '}
              {changeSentence(change)}
            </Fragment>
          ))
        : entry.text
    return article(
      <p className="body-sm min-w-0 py-0.5 text-secondary-foreground">
        {who}
        {who !== null && ' '}
        {what}
        {timeNode && (
          <span className="caption whitespace-nowrap text-muted-foreground">
            {' · '}
            {timeNode}
          </span>
        )}
      </p>,
    )
  }

  const busy = loading && error === null
  const empty = entries.length === 0

  let body: ReactNode
  if (empty && error !== null) {
    body = (
      <div role="alert" className="flex flex-col items-center gap-3 px-4 py-6 text-center">
        <AlertTriangle aria-hidden className="size-6 text-destructive-text" />
        <div className="flex flex-col gap-1">
          <p className="body-sm font-medium text-foreground">{error.title ?? l.errorTitle}</p>
          {error.description && <p className="body-sm text-muted-foreground">{error.description}</p>}
        </div>
        {error.onRetry && (
          <Button variant="outline" size="sm" onClick={error.onRetry}>
            {l.retry}
          </Button>
        )}
      </div>
    )
  } else if (empty && loading) {
    body = (
      <div aria-busy="true" data-slot="record-history-loading" className="flex flex-col gap-4">
        {[0, 1, 2].map(index => (
          <div key={index} className="flex gap-3">
            <Skeleton className="size-6 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-40" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        ))}
      </div>
    )
  } else if (days.length === 0) {
    body = compact ? (
      <p className="body-sm text-muted-foreground">{empty ? l.empty : l.emptyFiltered}</p>
    ) : (
      <p className="px-4 py-6 text-center body-sm text-muted-foreground">{empty ? l.empty : l.emptyFiltered}</p>
    )
  } else if (compact) {
    body = (
      <ul aria-label={title === undefined ? l.title : undefined} aria-labelledby={title === undefined ? undefined : titleId} aria-busy={busy || undefined} className="flex flex-col gap-4">
        {days.flatMap(day => day.entries).map(entry => (
          <li key={entry.id}>{renderEntry(entry)}</li>
        ))}
      </ul>
    )
  } else {
    body = (
      // The hairline through the markers: at the centre of their 24 px column, behind them.
      <div data-slot="record-history-timeline" className="relative flex flex-col gap-3.5 before:absolute before:top-2 before:bottom-2 before:left-[11.5px] before:w-px before:bg-border">
        {days.map(day => {
          const headingId = `${titleId}-${day.day}`
          return (
            <div key={day.day} className="flex flex-col gap-3.5">
              {day.day !== '' && (
                <h3 id={headingId} className="caption flex items-center gap-2.5 pl-9 font-semibold text-secondary-foreground after:h-px after:flex-1 after:bg-border">
                  {dayHeading(day.day, today, l, locale)}
                </h3>
              )}
              <ul aria-labelledby={day.day === '' ? undefined : headingId} aria-busy={busy || undefined} className="flex flex-col gap-3.5">
                {day.entries.map(entry => (
                  <li key={entry.id}>{renderEntry(entry)}</li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    )
  }

  let more: ReactNode = null
  if (!empty && error !== null) {
    const retry = error.onRetry ?? (canLoadMore ? requestMore : undefined)
    more = (
      <div role="alert" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 body-sm text-destructive-text">
        <AlertTriangle aria-hidden className="size-4" />
        <span>{error.title ?? l.errorTitle}</span>
        {retry && (
          <Button variant="outline" size="sm" onClick={retry}>
            {l.retry}
          </Button>
        )}
      </div>
    )
  } else if (!empty && canLoadMore) {
    more = (
      <div className="flex justify-center">
        <Button variant="outline" size="sm" busy={loading} onClick={requestMore}>
          {loading ? l.loading : l.loadMore}
        </Button>
      </div>
    )
  } else if (!compact && !empty && onLoadMore !== undefined && !loading) {
    more = <p className="text-center caption text-muted-foreground">{l.end}</p>
  }

  const composer = compose ? <HistoryComposer compose={compose} labels={l} /> : null

  if (compact) {
    const compactClass = cn('flex min-w-0 flex-col gap-3', className)
    return title === undefined ? (
      <div ref={rootRef as RefObject<HTMLDivElement | null>} data-slot="record-history" data-variant="compact" className={compactClass}>
        {body}
        {more}
      </div>
    ) : (
      <section ref={rootRef} aria-labelledby={titleId} data-slot="record-history" data-variant="compact" className={compactClass}>
        <h3 id={titleId} className="caption font-medium text-muted-foreground">
          {title}
        </h3>
        {body}
        {more}
      </section>
    )
  }

  const Heading = headingLevel === 3 ? 'h3' : 'h2'
  return (
    <section
      ref={rootRef}
      aria-labelledby={titleId}
      data-slot="record-history"
      data-variant="full"
      className={cn(SECTION_CARD, 'flex min-w-0 flex-col', className)}
    >
      <div className={cn(SECTION_CARD_HEAD, 'items-center')}>
        <Heading id={titleId} className={SECTION_CARD_TITLE}>
          {title ?? l.title}
        </Heading>
        <SegmentedControl
          size="xs"
          aria-label={l.filter}
          value={filter}
          onChange={setFilter}
          options={[
            {value: 'all', label: l.all},
            {value: 'messages', label: l.messages},
            {value: 'changes', label: l.changes},
          ]}
        />
      </div>
      <div data-slot="record-history-body" className={cn(SECTION_CARD_BODY, 'flex min-w-0 flex-col gap-4.5')}>
        {order === 'newest' && composer}
        {order === 'oldest' && more}
        {body}
        {order === 'newest' && more}
        {order === 'oldest' && composer}
      </div>
      <p aria-live="polite" className="sr-only">
        {busy && !empty ? l.loading : ''}
      </p>
    </section>
  )
}

// --- Composer ----------------------------------------------------------------

function isBlank(text: string, richText: boolean): boolean {
  return (richText ? richTextPlainText(text) : text).trim() === ''
}

function failureMessage(result: NormalizedSaveResult, fallback: string): string | null {
  if (result.ok) return null
  const field = Object.values(result.errors.fieldErrors).flat()[0]
  return result.errors.formErrors[0] ?? field ?? fallback
}

function HistoryComposer({compose, labels: l}: {compose: RecordHistoryCompose; labels: RecordHistoryLabels}) {
  const richText = compose.richText ?? false
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const errorId = useId()
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const blank = isBlank(draft, richText)

  const send = async () => {
    if (blank || sending) return
    setSending(true)
    setFailure(null)
    let result: NormalizedSaveResult
    try {
      result = normalizeSaveResult(await compose.submit(draft))
    } catch (thrown) {
      result = normalizeSaveResult(saveFailure(thrown, l.sendFailed))
    }
    if (!mounted.current) return
    setSending(false)
    const message = failureMessage(result, l.sendFailed)
    if (message === null) setDraft('')
    else setFailure(message)
  }

  const onKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return
    // Captured before the editor's own Mod+Enter, which would insert a line break.
    event.preventDefault()
    event.stopPropagation()
    void send()
  }

  const placeholder = compose.placeholder ?? l.composePlaceholder
  const describedBy = failure === null ? undefined : errorId
  const author = compose.author
  const marker = author === undefined ? null : <EventMarker person={author} label={author.label} decorative className="mt-px" />

  const bar = (
    <div data-slot="record-history-compose-bar" className={cn('flex flex-wrap items-center gap-x-3 gap-y-2', richText ? (author === undefined ? '' : 'pl-8.5') : cn('pr-2 pb-2', author === undefined ? 'pl-3' : 'pl-11.5'))}>
      {failure !== null ? (
        <p id={errorId} role="alert" className="mr-auto body-sm text-destructive-text">
          {failure}
        </p>
      ) : (
        <span aria-hidden data-slot="record-history-send-hint" className="mr-auto caption text-muted-foreground">
          {fillLabel(l.sendHint, {shortcut: formatShortcut(SEND_SHORTCUT)})}
        </span>
      )}
      <Button
        size="sm"
        icon={Send}
        busy={sending}
        disabled={blank && !sending}
        aria-keyshortcuts="Meta+Enter Control+Enter"
        onClick={() => void send()}
      >
        {sending ? l.sending : l.send}
      </Button>
    </div>
  )

  if (richText) {
    // The editor is a framed input of its own; the marker stands beside it and the bar under it.
    return (
      <div data-slot="record-history-compose" className="flex flex-col gap-2" onKeyDownCapture={onKeyDownCapture}>
        <div className="flex gap-2.5">
          {marker}
          <div className="min-w-0 flex-1">
            <Suspense fallback={<Skeleton className="h-28 w-full rounded-md" />}>
              <RichTextField
                value={draft}
                onChange={setDraft}
                toolbar="basic"
                minRows={3}
                disabled={sending}
                invalid={failure !== null}
                placeholder={placeholder}
                aria-label={l.compose}
                aria-describedby={describedBy}
              />
            </Suspense>
          </div>
        </div>
        {bar}
      </div>
    )
  }

  return (
    <div
      data-slot="record-history-compose"
      data-invalid={failure !== null || undefined}
      className={cn(
        'flex flex-col rounded-card border line-strong bg-card transition-[border-color,box-shadow]',
        'focus-within:border-primary focus-within:ring-3 focus-within:ring-halo',
        'data-invalid:border-destructive data-invalid:focus-within:tint-destructive',
      )}
      onKeyDownCapture={onKeyDownCapture}
    >
      <div className="flex gap-2.5 px-3 pt-2.5 pb-1">
        {marker}
        <textarea
          rows={2}
          value={draft}
          onChange={event => setDraft(event.target.value)}
          readOnly={sending}
          placeholder={placeholder}
          aria-label={l.compose}
          aria-invalid={failure !== null || undefined}
          aria-describedby={describedBy}
          className="min-h-11 max-h-60 min-w-0 flex-1 resize-none border-0 bg-transparent p-0 text-[14px] leading-[22px] text-foreground outline-none [field-sizing:content] placeholder:text-muted-foreground"
        />
      </div>
      {bar}
    </div>
  )
}
