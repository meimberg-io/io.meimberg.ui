// The state of a collection in the address (R-29): the active view and what
// deviates from it, readable by a person.
//
//   ?view=open&q=printer&f.status=in:new,active&f.owner=empty&sort=-due,title
//    &group=status&cols=title,due&w.title=320&density=compact&as=cards&d.duration=decimal&page=2
//
// - `f.<fieldId>=<operator>:<v1>,<v2>` is one condition; a second condition on
//   the field repeats the parameter. `%` and `,` inside a value are
//   percent-escaped; a `:` needs no escape, the first one ends the operator.
// - The filter parameters replace the view's filters as a set. `f=` stands for
//   "no filters although the view has some". `sort`, `cols` and the display
//   options `d.<key>` replace as a whole in the same way (`sort=`, `cols=*`
//   for all columns, `d=`).
// - `w.<fieldId>=<px>` is the width of one column. The widths replace the
//   view's widths as a whole; `w=` stands for "no widths although the view
//   has some".
// - `group=-` is "no grouping although the view groups".
// - `prefix` puts every name behind `<prefix>.`, so two collections share one
//   address.

import type {CollectionSnapshot, CollectionSort, CollectionState, CollectionView, FilterCondition, FilterOperator} from './collection'
import {defaultViewId, diffState, isColumnSize, isFilterValid, resolveViewState} from './collection-state'
import type {FieldDefinition} from './fields'

export interface CollectionAddressOptions {
  views: CollectionView[]
  defaults?: Partial<CollectionState>
  /** Id of the view the address leaves out. Default: the first view. */
  defaultView?: string
  prefix?: string
}

export interface ParseCollectionOptions extends CollectionAddressOptions {
  /** The collection's fields, of any row type. */
  fields: FieldDefinition<never>[]
}

export type CollectionParamsInput = URLSearchParams | Record<string, string | string[] | undefined>

const SINGLE_NAMES = new Set(['view', 'q', 'f', 'sort', 'group', 'cols', 'w', 'density', 'as', 'd', 'page'])
const NO_GROUPING = '-'
const ALL_COLUMNS = '*'

function escapeToken(value: string): string {
  return value.replace(/[%,]/g, char => (char === '%' ? '%25' : '%2C'))
}

/** A field id in `sort` and `group`, where a leading `-` has a meaning of its own. */
function escapeFieldToken(value: string): string {
  const escaped = escapeToken(value)
  return escaped.startsWith('-') ? `%2D${escaped.slice(1)}` : escaped
}

function unescapeToken(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function splitList(value: string): string[] {
  return value === '' ? [] : value.split(',')
}

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/**
 * Writes a snapshot as query parameters: the view (left out when it is the
 * default view) and every part of the state that deviates from it. A view id
 * that `views` does not hold is written with the whole state, so the address
 * reads the same whichever view it resolves to.
 */
export function serializeCollection(snapshot: CollectionSnapshot, options: CollectionAddressOptions): URLSearchParams {
  const {views, defaults, defaultView, prefix} = options
  const name = (local: string) => (prefix ? `${prefix}.${local}` : local)
  const params = new URLSearchParams()
  const {state} = snapshot

  const fallbackId = defaultViewId(views, defaultView)
  const viewId = snapshot.view ?? fallbackId
  const view = views.find(entry => entry.id === viewId)
  const unknownView = viewId !== null && view === undefined
  const base = resolveViewState(view, defaults)
  const changed: Partial<CollectionState> = unknownView ? state : diffState(state, base)
  // A link restores the conditions in the order they were set, although that order does not make a view dirty.
  const filtersChanged = unknownView || !sameJson(state.filters, base.filters)

  if (viewId !== null && viewId !== fallbackId) params.set(name('view'), viewId)
  if (changed.search !== undefined) params.set(name('q'), state.search)
  if (filtersChanged) {
    if (state.filters.length === 0) params.set(name('f'), '')
    for (const condition of state.filters) {
      const values = condition.values.length > 0 ? `:${condition.values.map(escapeToken).join(',')}` : ''
      params.append(name(`f.${condition.field}`), `${condition.operator}${values}`)
    }
  }
  if (changed.sort !== undefined) {
    params.set(name('sort'), state.sort.map(entry => `${entry.direction === 'desc' ? '-' : ''}${escapeFieldToken(entry.field)}`).join(','))
  }
  if (changed.grouping !== undefined) {
    params.set(name('group'), state.grouping === null ? NO_GROUPING : escapeFieldToken(state.grouping))
  }
  if (changed.columns !== undefined) {
    const columns = state.columns
    params.set(
      name('cols'),
      columns === null ? ALL_COLUMNS : columns.map(id => (id === ALL_COLUMNS ? '%2A' : escapeToken(id))).join(','),
    )
  }
  if (changed.columnSizes !== undefined) {
    const ids = Object.keys(state.columnSizes)
    if (ids.length === 0) params.set(name('w'), '')
    for (const id of ids) params.set(name(`w.${id}`), String(state.columnSizes[id]))
  }
  if (changed.density !== undefined) params.set(name('density'), state.density)
  if (changed.viewType !== undefined) params.set(name('as'), state.viewType)
  if (changed.display !== undefined) {
    const keys = Object.keys(state.display)
    if (keys.length === 0) params.set(name('d'), '')
    for (const key of keys) params.set(name(`d.${key}`), state.display[key])
  }
  if (snapshot.page > 1) params.set(name('page'), String(snapshot.page))
  return params
}

/** The parameter's name without the prefix when it belongs to the collection, else `null`. */
function localName(key: string, prefix: string | undefined): string | null {
  let local = key
  if (prefix) {
    if (!key.startsWith(`${prefix}.`)) return null
    local = key.slice(prefix.length + 1)
  }
  return SINGLE_NAMES.has(local) || local.startsWith('f.') || local.startsWith('d.') || local.startsWith('w.') ? local : null
}

function entriesOf(params: CollectionParamsInput): [string, string][] {
  if (params instanceof URLSearchParams) return [...params.entries()]
  const entries: [string, string][] = []
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string') entries.push([key, value])
    else if (Array.isArray(value)) for (const entry of value) if (typeof entry === 'string') entries.push([key, entry])
  }
  return entries
}

function parseCondition(fieldId: string, raw: string, fields: Map<string, FieldDefinition<never>>): FilterCondition | null {
  const field = fields.get(fieldId)
  if (field === undefined) return null
  const colon = raw.indexOf(':')
  const operator = (colon < 0 ? raw : raw.slice(0, colon)) as FilterOperator
  const values = colon < 0 ? [] : raw.slice(colon + 1).split(',').map(unescapeToken)
  const condition: FilterCondition = {field: fieldId, operator, values}
  return isFilterValid(condition, field) ? condition : null
}

function parseSort(raw: string, fields: Map<string, FieldDefinition<never>>): CollectionSort[] {
  const sort: CollectionSort[] = []
  for (const token of splitList(raw)) {
    const descending = token.startsWith('-')
    const field = unescapeToken(descending ? token.slice(1) : token)
    if (!fields.has(field) || sort.some(entry => entry.field === field)) continue
    sort.push({field, direction: descending ? 'desc' : 'asc'})
  }
  return sort
}

function parseColumns(raw: string, fields: Map<string, FieldDefinition<never>>): string[] {
  const columns: string[] = []
  for (const token of splitList(raw)) {
    const id = unescapeToken(token)
    if (fields.has(id) && !columns.includes(id)) columns.push(id)
  }
  return columns
}

/**
 * Reads a snapshot from query parameters. Tolerant and never throws: an
 * unknown view resolves to the default view; a condition on an unknown field,
 * with an operator the field does not offer or with malformed values is
 * dropped, as is an unknown field in `sort`, `group`, `cols` and `w.<fieldId>`
 * and a width that is no whole number of px. A part of which nothing valid
 * remains leaves the view's own value in place.
 */
export function parseCollection(params: CollectionParamsInput, options: ParseCollectionOptions): CollectionSnapshot {
  const {views, defaults, defaultView, prefix} = options
  const fields = new Map(options.fields.map(field => [field.id, field]))
  const entries: [string, string][] = []
  for (const [key, value] of entriesOf(params)) {
    const local = localName(key, prefix)
    if (local !== null) entries.push([local, value])
  }
  const first = (local: string): string | undefined => entries.find(entry => entry[0] === local)?.[1]

  const requested = first('view')
  const viewId = requested !== undefined && views.some(view => view.id === requested) ? requested : defaultViewId(views, defaultView)
  const state = resolveViewState(views.find(view => view.id === viewId), defaults)

  const search = first('q')
  if (search !== undefined) state.search = search

  const filterEntries = entries.filter(entry => entry[0].startsWith('f.'))
  if (filterEntries.length > 0) {
    const filters = filterEntries.flatMap(([local, raw]) => parseCondition(local.slice(2), raw, fields) ?? [])
    if (filters.length > 0) state.filters = filters
  } else if (first('f') !== undefined) {
    state.filters = []
  }

  const sort = first('sort')
  if (sort !== undefined) {
    const parsed = parseSort(sort, fields)
    if (parsed.length > 0 || sort === '') state.sort = parsed
  }

  const group = first('group')
  if (group === NO_GROUPING) state.grouping = null
  else if (group !== undefined && fields.has(unescapeToken(group))) state.grouping = unescapeToken(group)

  const columns = first('cols')
  if (columns === ALL_COLUMNS) state.columns = null
  else if (columns !== undefined) {
    const parsed = parseColumns(columns, fields)
    if (parsed.length > 0 || columns === '') state.columns = parsed
  }

  const sizeEntries = entries.filter(entry => entry[0].startsWith('w.'))
  if (sizeEntries.length > 0) {
    const sizes: Record<string, number> = {}
    for (const [local, value] of sizeEntries) {
      const id = local.slice(2)
      const size = /^\d{1,4}$/.test(value) ? Number(value) : Number.NaN
      if (fields.has(id) && isColumnSize(size) && !Object.hasOwn(sizes, id)) sizes[id] = size
    }
    if (Object.keys(sizes).length > 0) state.columnSizes = sizes
  } else if (first('w') !== undefined) {
    state.columnSizes = {}
  }

  const density = first('density')
  if (density === 'comfortable' || density === 'compact') state.density = density

  const viewType = first('as')
  if (viewType !== undefined && viewType !== '') state.viewType = viewType

  const displayEntries = entries.filter(entry => entry[0].startsWith('d.') && entry[0].length > 2)
  if (displayEntries.length > 0) {
    const display: Record<string, string> = {}
    for (const [local, value] of displayEntries) {
      const key = local.slice(2)
      if (!Object.hasOwn(display, key)) display[key] = value
    }
    state.display = display
  } else if (first('d') !== undefined) {
    state.display = {}
  }

  const page = first('page')
  const pageNumber = page !== undefined && /^\d{1,15}$/.test(page) ? Number(page) : 1

  return {view: viewId, state, page: Math.max(1, pageNumber)}
}

/**
 * Replaces the collection's parameters in `current` with `next` and keeps
 * every other parameter. `next` is what `serializeCollection` returned for the
 * same `prefix`.
 */
export function mergeCollectionParams(current: URLSearchParams, next: URLSearchParams, prefix?: string): URLSearchParams {
  const merged = new URLSearchParams()
  for (const [key, value] of current.entries()) {
    if (localName(key, prefix) === null) merged.append(key, value)
  }
  for (const [key, value] of next.entries()) merged.append(key, value)
  return merged
}

/**
 * A query string without the leading `?` that keeps `:`, `,` and `@` readable.
 * `URLSearchParams.toString()` escapes them although an address may carry them
 * as they are; reading the result back gives the same parameters.
 */
export function stringifyCollectionParams(params: URLSearchParams): string {
  return params.toString().replace(/%3A/gi, ':').replace(/%2C/gi, ',').replace(/%40/gi, '@')
}
