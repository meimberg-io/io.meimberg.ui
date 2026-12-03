// Record pages (ST-03) as data: the sections of the main area, the areas that
// group them and when these turn into tabs (R-16), paging through the list a record was opened from
// (R-15), the next entry after an action in the work-through variant of ST-02,
// and the entries of a record's history.
//
// Pure types and functions without runtime React, like `form.ts`.

import type {ReactNode} from 'react'
import type {Action} from './actions'
import type {FieldReference} from './fields'
import type {IconComponent, Tone} from './variants'
import {fieldPlacementOf, isWithin, type FieldEntry, type FieldPresentation} from './form'
import type {RecordHistoryProps} from './record-components'

// --- Key figures --------------------------------------------------------------

/** A computed key figure of a record, e.g. "5 of 12 todos done"; never editable. */
export interface RecordKpi {
  label: string
  /** The value as it reads, already formatted. */
  value: string | number
  /** The whole the value is a part of: "of 12" after the value. */
  of?: string | number
  /** The share from 0 to 1 as a bar under the value; values outside it are clamped. */
  progress?: number
  /** Colours the value, the bar, the trend and the change. Default `neutral`. */
  tone?: Tone
  /** One short line on what the figure counts, e.g. "done per day · 21 days"; after `of` where both are set. */
  hint?: string
  /** The course of the figure, oldest first, as a sparkline; fewer than two values show none. */
  trend?: readonly number[]
  /** The change against a reference period, as `KpiTile` shows it. */
  delta?: {value: number; direction: 'up' | 'down' | 'flat'; isPositive?: boolean}
  /** The reference period the change is measured against. Default: the `comparison` label of `KpiTile`. */
  comparison?: string
}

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

/** The width of a column of an area: `side` is the width of the property column, `fill` takes the rest. */
export type RecordAreaColumn = 'fill' | 'side'

/**
 * A group of sections under a heading without a card of its own: the title, an optional short description, and the
 * cards of the area below. The areas of a page stand one below the other, in the order of `areas`.
 */
export interface RecordArea {
  /** Stable key; a section names its area by it, and the tab uses it. */
  id: string
  title: string
  description?: string
  /**
   * Without it the sections of the area stand in rows on the grid of twelve columns (`width`), the cards of a row
   * equally high. With a number the area has that many equally wide columns, with a list the given kinds, e.g.
   * `['fill', 'side']`: each section names its `column` (1-based), the cards of a column stand one below the other,
   * and the last of each grows to the bottom of the area. Narrower than `lg` the cards stack in section order.
   */
  columns?: number | readonly RecordAreaColumn[]
  /**
   * The label of the tab this area belongs to once the page shows tabs (from `RECORD_TAB_THRESHOLD` areas on).
   * Areas with the same label share a tab; an area without one is a tab of its own, named by its title.
   */
  tab?: string
}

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
   * On a page with `areas` the tab label sits on the area and this one is ignored.
   */
  tab?: string
  /** Default `full`; with `placement: 'below'` the share of the page's width. In an area with `columns` it is ignored. */
  width?: RecordSectionWidth
  /** Default `main`. In tabs a `below` section shows under the property column while its tab is open. Ignored on a page with `areas`. */
  placement?: RecordSectionPlacement
  /** The `id` of the area the section stands in; required for every section of a page with `areas`, otherwise ignored. */
  area?: string
  /** The 1-based column of the section in an area with `columns`. Default 1. */
  column?: number
}

/** Fields from the form's definitions, optionally followed by content of the app. */
export interface RecordFieldsSection extends RecordSectionBase {
  /** The fields in order; `SEPARATOR` entries split the card into sub-groups by a hairline. */
  fields: readonly RecordSectionEntry[]
  /**
   * Fields that classify the content, e.g. files, references and tags: they stand in one row at the foot of the card,
   * below a hairline, on the surface of the card's head. Tag fields among `fields` move there on their own.
   */
  footer?: readonly FieldEntry[]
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
  history?: never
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
  history?: never
}

/** An action with input pinned as a section (R-18): its small form stands open on the page and saves on its own. */
export interface RecordActionSection extends RecordSectionBase {
  /** An action with `input`. */
  action: Action
  fields?: never
  content?: never
  history?: never
}

/**
 * The history of the record as a card among the others, e.g. `{id: 'history', area: 'log', title: 'Historie', history}`;
 * `title` is the card's heading.
 */
export interface RecordHistorySection extends RecordSectionBase {
  history: RecordHistoryProps<never>
  fields?: never
  content?: never
  action?: never
}

export type RecordSection = RecordFieldsSection | RecordContentSection | RecordActionSection | RecordHistorySection

/** A hairline among the `fields` of a section: it splits the card into sub-groups. */
export const SEPARATOR = Object.freeze({separator: true as const})

export type RecordSeparator = typeof SEPARATOR

/** What a section's `fields` hold: a field at its place, or `SEPARATOR`. */
export type RecordSectionEntry = FieldEntry | RecordSeparator

export function isSeparator(entry: unknown): entry is RecordSeparator {
  return typeof entry === 'object' && entry !== null && 'separator' in entry
}

/** The fields of a section without its separators. */
export function fieldEntriesOf(entries: readonly RecordSectionEntry[] | undefined): FieldEntry[] {
  return (entries ?? []).filter((entry): entry is FieldEntry => !isSeparator(entry))
}

/** From this many sections on the main area groups them into tabs (R-16). */
export const RECORD_TAB_THRESHOLD = 8

export interface RecordTab {
  /** The id of the first section of the tab; on a page with areas the id of its first area. */
  id: string
  label: string
  /** The sections of the tab in page order. */
  sectionIds: string[]
  /** On a page with areas: the areas of the tab in page order. */
  areaIds?: string[]
}

export type RecordSectionLayout = {kind: 'stack'} | {kind: 'tabs'; tabs: RecordTab[]}

/** The number of columns of an area; `undefined` for an area that stands in rows. */
export function areaColumnCount(area: RecordArea): number | undefined {
  if (area.columns === undefined) return undefined
  const count = typeof area.columns === 'number' ? area.columns : area.columns.length
  if (!Number.isInteger(count) || count < 1) throw new Error(`Area "${area.id}" needs at least one column`)
  return count
}

/** The sections of an area in section order. */
export function sectionsOfArea(sections: readonly RecordSection[], areaId: string): RecordSection[] {
  return sections.filter(section => section.area === areaId)
}

function checkAreas(sections: readonly RecordSection[], areas: readonly RecordArea[]) {
  const areaById = new Map<string, RecordArea>()
  for (const area of areas) {
    if (areaById.has(area.id)) throw new Error(`Duplicate area id "${area.id}"`)
    areaById.set(area.id, area)
  }
  for (const section of sections) {
    const area = section.area === undefined ? undefined : areaById.get(section.area)
    if (area === undefined) throw new Error(`Section "${section.id}" names no area of the page`)
    const count = areaColumnCount(area)
    if (section.column !== undefined && (!Number.isInteger(section.column) || section.column < 1 || (count !== undefined && section.column > count))) {
      throw new Error(`Section "${section.id}" names column ${section.column}, but area "${area.id}" has ${count ?? 'no'} columns`)
    }
  }
}

/**
 * How the main area shows its sections: one below the other up to `threshold - 1` sections, from `threshold` on
 * in tabs. A tab is formed by the sections that share a `tab` label, in the order the first of them stands; its id
 * is the id of that first section. Duplicate section ids are a mistake of the page and throw.
 *
 * With `areas` the areas count instead of the sections, and the tab label sits on the area: a tab is formed by the
 * areas that share a `tab` label, its id is the id of the first of them, and it holds all their sections. A section
 * that names no area of the page, a duplicate area id and a column beyond the area's columns throw.
 */
export function recordSectionLayout(
  sections: readonly RecordSection[],
  threshold = RECORD_TAB_THRESHOLD,
  areas?: readonly RecordArea[],
): RecordSectionLayout {
  const ids = new Set<string>()
  for (const section of sections) {
    if (ids.has(section.id)) throw new Error(`Duplicate section id "${section.id}"`)
    ids.add(section.id)
  }
  if (areas !== undefined) {
    checkAreas(sections, areas)
    if (areas.length < threshold) return {kind: 'stack'}
    const tabs: RecordTab[] = []
    const byLabel = new Map<string, RecordTab>()
    for (const area of areas) {
      const own = sectionsOfArea(sections, area.id).map(section => section.id)
      const shared = area.tab === undefined ? undefined : byLabel.get(area.tab)
      if (shared) {
        shared.sectionIds.push(...own)
        shared.areaIds?.push(area.id)
        continue
      }
      const tab = {id: area.id, label: area.tab ?? area.title, sectionIds: own, areaIds: [area.id]}
      tabs.push(tab)
      if (area.tab !== undefined) byLabel.set(area.tab, tab)
    }
    return {kind: 'tabs', tabs}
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

/** The fields a section places: its `fields` without separators, then its `footer`. */
function placedEntriesOf(section: RecordSection): FieldEntry[] {
  return section.fields === undefined ? [] : [...fieldEntriesOf(section.fields), ...(section.footer ?? [])]
}

/** The id of the section that places the field `name` or the field it lies inside; `null` when none does. */
export function sectionOfField(sections: readonly RecordSection[], name: string): string | null {
  for (const section of sections) {
    if (placedEntriesOf(section).some(entry => isWithin(name, fieldPlacementOf(entry).field))) return section.id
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
  return sections.flatMap(section => placedEntriesOf(section).map(entry => fieldPlacementOf(entry).field))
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
