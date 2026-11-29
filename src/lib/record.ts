// Record pages (ST-03) as data: the sections of the main area and when they
// turn into tabs (R-16), paging through the list a record was opened from
// (R-15), the next entry after an action in the work-through variant of ST-02,
// and the entries of a record's history.
//
// Pure types and functions without runtime React, like `form.ts`.

import type {ReactNode} from 'react'
import type {Action} from './actions'
import type {FieldReference} from './fields'
import type {IconComponent} from './variants'
import {fieldPlacementOf, isWithin, type FieldEntry, type FieldPresentation} from './form'

// --- Sections (R-16) ---------------------------------------------------------

/**
 * The share of the main area's width a section takes from `lg` on, on a grid of twelve columns: `twoThirds` and
 * `third`, or `threeQuarters` and `quarter`, fill a row together. Narrower screens stack every section.
 */
export type RecordSectionWidth = 'full' | 'threeQuarters' | 'twoThirds' | 'half' | 'third' | 'quarter'

/**
 * Where a section stands. `main`: in the main area, beside the property column. `below`: under the main area and
 * the property column, across the whole width of the page, e.g. for a wide child table. Without a property column
 * both stand in the one column, `below` after `main`.
 */
export type RecordSectionPlacement = 'main' | 'below'

/**
 * How the fields of a section stand: label above (`stacked`), label beside (`inline`), as rows of a property column
 * (`property`: a narrow label column, values as text, a row shows on hover that it edits) or as a row of chips.
 */
export type RecordFieldsLayout = 'stacked' | 'inline' | 'property' | 'chips'

interface RecordSectionBase {
  /** Stable key; the tab, the anchor and the jump from the error overview use it. */
  id: string
  title: string
  description?: string
  /** Actions in the section header; up to two are buttons, the rest a menu. */
  actions?: Action[]
  /**
   * The label of the tab this section belongs to once the page shows tabs (from `RECORD_TAB_THRESHOLD` sections
   * on). Sections with the same label share a tab; a section without one is a tab of its own, named by its title.
   */
  tab?: string
  /** Default `full`; with `placement: 'below'` the share of the page's width. */
  width?: RecordSectionWidth
  /** Default `main`. In tabs a `below` section shows under the property column while its tab is open. */
  placement?: RecordSectionPlacement
}

/** Fields from the form's definitions, optionally followed by content of the app. */
export interface RecordFieldsSection extends RecordSectionBase {
  fields: readonly FieldEntry[]
  /** Grid columns of the fields from `md` on. Default 1. */
  columns?: 1 | 2 | 3 | 4
  /** Default `stacked`. */
  layout?: RecordFieldsLayout
  /**
   * How the editable fields of this section show themselves; a placement's own `presentation` wins. Default: `quiet`
   * when the record saves per field, `control` when it saves explicitly.
   */
  presentation?: FieldPresentation
  /** Domain content after the fields (R-30), e.g. a progress bar. */
  content?: ReactNode
  action?: never
}

/**
 * Content of the app or a component of the library, e.g. `RecordRows` with the positions of an order or a
 * `CollectionSection` with a child collection (R-20).
 */
export interface RecordContentSection extends RecordSectionBase {
  content: ReactNode
  /**
   * Default true: the page renders the section's heading and actions around the content. `false` for content that
   * is a section itself, such as a `CollectionSection`; `title` then still names its tab. A `CollectionSection` with
   * `framed` placed directly as `content` is its own frame without it; inside a component of the app it needs it.
   */
  framed?: boolean
  fields?: never
  action?: never
}

/** An action with input pinned as a section (R-18): its small form stands open on the page and saves on its own. */
export interface RecordActionSection extends RecordSectionBase {
  /** An action with `input`. */
  action: Action
  fields?: never
  content?: never
}

export type RecordSection = RecordFieldsSection | RecordContentSection | RecordActionSection

/** From this many sections on the main area groups them into tabs (R-16). */
export const RECORD_TAB_THRESHOLD = 8

export interface RecordTab {
  id: string
  label: string
  /** The sections of the tab in page order. */
  sectionIds: string[]
}

export type RecordSectionLayout = {kind: 'stack'} | {kind: 'tabs'; tabs: RecordTab[]}

/**
 * How the main area shows its sections: one below the other up to `threshold - 1` sections, from `threshold` on
 * in tabs. A tab is formed by the sections that share a `tab` label, in the order the first of them stands; its id
 * is the id of that first section. Duplicate section ids are a mistake of the page and throw.
 */
export function recordSectionLayout(sections: readonly RecordSection[], threshold = RECORD_TAB_THRESHOLD): RecordSectionLayout {
  const ids = new Set<string>()
  for (const section of sections) {
    if (ids.has(section.id)) throw new Error(`Duplicate section id "${section.id}"`)
    ids.add(section.id)
  }
  if (sections.length < threshold) return {kind: 'stack'}
  const tabs: RecordTab[] = []
  const byLabel = new Map<string, RecordTab>()
  for (const section of sections) {
    const shared = section.tab === undefined ? undefined : byLabel.get(section.tab)
    if (shared) {
      shared.sectionIds.push(section.id)
      continue
    }
    const tab = {id: section.id, label: section.tab ?? section.title, sectionIds: [section.id]}
    tabs.push(tab)
    if (section.tab !== undefined) byLabel.set(section.tab, tab)
  }
  return {kind: 'tabs', tabs}
}

/** The id of the section that places the field `name` or the field it lies inside; `null` when none does. */
export function sectionOfField(sections: readonly RecordSection[], name: string): string | null {
  for (const section of sections) {
    if (section.fields?.some(entry => isWithin(name, fieldPlacementOf(entry).field))) return section.id
  }
  return null
}

/** The id of the tab that holds a section; `null` without tabs or for an unknown section. */
export function tabOfSection(layout: RecordSectionLayout, sectionId: string): string | null {
  if (layout.kind === 'stack') return null
  return layout.tabs.find(tab => tab.sectionIds.includes(sectionId))?.id ?? null
}

/** The names of the fields the sections place, in page order: the order of the error overview. */
export function fieldOrderOfSections(sections: readonly RecordSection[]): string[] {
  return sections.flatMap(section => (section.fields ?? []).map(entry => fieldPlacementOf(entry).field))
}

// --- Paging in the list context (R-15) ---------------------------------------

/** A neighbour of the record in its list. */
export interface RecordPagingTarget {
  id: string
  /** Where the neighbour opens; without it the page calls `onNavigate`. */
  href?: string
}

/** Where the record stands in the list it was opened from, e.g. "6 / 49". */
export interface RecordPaging {
  /** 1-based. */
  position: number
  total: number
  previous: RecordPagingTarget | null
  next: RecordPagingTarget | null
  /** Called with the neighbour's id for a target without `href`. */
  onNavigate?: (id: string) => void
}

export interface RecordPagingOptions {
  /** Where a record opens; the targets carry no `href` without it. */
  href?: (id: string) => string
  /** For ids that are one page of a longer list: the 0-based position of `ids[0]` in the whole list. Default 0. */
  offset?: number
  /** The length of the whole list. Default `offset + ids.length`. */
  total?: number
}

/**
 * The paging of the record `current` in the list whose ids, in display order, are `ids`; `null` when the list does
 * not hold it. A list page passes its order on (e.g. the ids of `collection.filteredRows`), or a server reads it with
 * the list's address.
 */
export function recordPaging(ids: readonly string[], current: string, options: RecordPagingOptions = {}): RecordPaging | null {
  const index = ids.indexOf(current)
  if (index < 0) return null
  const offset = options.offset ?? 0
  const target = (id: string | undefined): RecordPagingTarget | null =>
    id === undefined ? null : options.href ? {id, href: options.href(id)} : {id}
  return {
    position: offset + index + 1,
    total: Math.max(options.total ?? offset + ids.length, offset + ids.length),
    previous: target(ids[index - 1]),
    next: target(ids[index + 1]),
  }
}

/** How a record page leads back to its list, with the list's state unchanged. */
export interface RecordBack {
  /** Default: the label of the page type, e.g. "Back". */
  label?: string
  /** The list's address with its state, e.g. the address the list had when the record was opened. */
  href?: string
  onClick?: () => void
}

// --- Work-through (ST-02) ----------------------------------------------------

/**
 * The entry to open after an action on `current`: the next one in `ids`, the order the list had before the action,
 * else the previous one, else none. `remaining` are the ids the list holds after the action; an entry that left the
 * list is skipped.
 */
export function idAfter(ids: readonly string[], current: string, remaining: readonly string[] = ids): string | null {
  const left = new Set(remaining)
  const index = ids.indexOf(current)
  if (index < 0) return remaining.find(id => id !== current) ?? null
  for (let next = index + 1; next < ids.length; next++) if (ids[next] !== current && left.has(ids[next])) return ids[next]
  for (let previous = index - 1; previous >= 0; previous--) if (left.has(ids[previous])) return ids[previous]
  return null
}

// --- History -----------------------------------------------------------------

/** `message`: something a person wrote; `change`: values of fields changed; `event`: a step such as "created". */
export type RecordHistoryKind = 'message' | 'change' | 'event'

/** One changed field: its id in the record's definitions, the value before and after in the type of the field. */
export interface RecordFieldChange {
  field: string
  from: unknown
  to: unknown
}

export interface RecordHistoryEntry {
  id: string
  kind: RecordHistoryKind
  /** ISO date-time with offset, e.g. `2026-11-29T09:30:00+01:00`. */
  at: string
  author?: FieldReference
  /** `message`: Markdown. `event`: one plain sentence. */
  text?: string
  /** `change`: the fields that changed. */
  changes?: readonly RecordFieldChange[]
  /** Without `author`: the glyph of where the entry comes from, e.g. the mail a record was created from. */
  icon?: IconComponent
}

export interface RecordHistoryDay {
  /** ISO date of the day in `timeZone`. */
  day: string
  entries: RecordHistoryEntry[]
}

export interface HistoryDaysOptions {
  /** Default `newest`: the latest day and the latest entry first. */
  order?: 'newest' | 'oldest'
  /** IANA time zone the days are formed in. Default: the runtime's. */
  timeZone?: string
}

/** The entries by day, sorted by `at`. Entries with the same moment keep their given order. */
export function historyDays(entries: readonly RecordHistoryEntry[], options: HistoryDaysOptions = {}): RecordHistoryDay[] {
  const direction = options.order === 'oldest' ? 1 : -1
  const dayOf = dayFormatter(options.timeZone)
  const sorted = entries
    .map((entry, index) => ({entry, index, time: Date.parse(entry.at)}))
    .sort((a, b) => (a.time - b.time) * direction || a.index - b.index)
  const days: RecordHistoryDay[] = []
  for (const {entry, time} of sorted) {
    const day = Number.isNaN(time) ? '' : dayOf(new Date(time))
    const last = days.at(-1)
    if (last?.day === day) last.entries.push(entry)
    else days.push({day, entries: [entry]})
  }
  return days
}

function dayFormatter(timeZone: string | undefined): (date: Date) => string {
  const format = new Intl.DateTimeFormat('en-CA', {timeZone, year: 'numeric', month: '2-digit', day: '2-digit'})
  return date => {
    const parts = Object.fromEntries(format.formatToParts(date).map(part => [part.type, part.value]))
    return `${parts.year}-${parts.month}-${parts.day}`
  }
}
