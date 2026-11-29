// The state of a collection in the address (R-29): the active view and what
// deviates from it, readable by a person.
//
//   ?view=open&q=printer&f.status=in:new,active&f.owner=empty&sort=-due,title
//    &group=status&cols=title,due&w.title=320&density=compact&as=cards&d.duration=decimal&page=2
//
// Cursor paging writes `after=<cursor>` instead of `page`.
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
// - A shipped view (`readonly: true`) is written with what deviates from it. A
//   view of a user is written with its id and the whole state, since whoever
//   opens the link may not have that view: the address then resolves to the
//   default view in the same state. The base filters of such a view are
//   written among its filters for the same reason; read back under that view
//   they are its base filters again.
// - An address without any parameter of the collection opens the user's
//   default view (`userDefaultView`); any other address without `view` names
//   the app's (`defaultView`). The app's default view is therefore written
//   with its id when it would otherwise leave the address empty while the user
//   has another default.
// - `prefix` puts every name behind `<prefix>.`, so two collections share one
//   address. `f`, `d` and `w` are no prefixes: `f.<name>` already is a filter.

import type {CollectionDefaults, CollectionSnapshot, CollectionSort, CollectionState, CollectionView, FilterCondition, FilterOperator} from './collection'
import {defaultViewId, diffState, isColumnSize, isFilterValid, isSameFilter, resolveViewState} from './collection-state'
import {isGroupableField} from './fields'
import type {FieldDefinition} from './fields'

export interface CollectionAddressOptions {
  /**
   * Every view the address may name. A view the app ships carries `readonly: true` and is written as its id and
   * what deviates from it; a view without it is a view of a user and is written with the whole state.
   */
  views: readonly CollectionView[]
  /** The defaults of the collection, as passed to `useCollection`; their pinned filters do not reach the address. */
  defaults?: CollectionDefaults
  /** Id of the view the address leaves out. Default: the first view. */
  defaultView?: string
  /**
   * Id of the view the user chose as default: an address without any parameter of the collection opens it. An id
   * that `views` does not hold counts as none.
   */
  userDefaultView?: string | null
  /** Puts every name behind `<prefix>.`. Not `f`, `d` or `w`, nor a prefix that starts with one of them and a dot. */
  prefix?: string
  /**
   * The collection's fields, of any row type. With them the address compares like the collection hook does: a
   * column list of every column field in definition order is "all columns", and a condition of a view on a field
   * the collection does not have is left out.
   */
  fields?: readonly FieldDefinition<never>[]
}

export interface ParseCollectionOptions extends CollectionAddressOptions {
  /** The collection's fields, of any row type. */
  fields: readonly FieldDefinition<never>[]
  /** The view types the collection offers. With them `as=` takes one of these only; without them any key. */
  viewTypes?: readonly string[]
}

/** The parameters of an address: `URLSearchParams`, or the record a server page receives as `searchParams`. */
export type CollectionParamsInput = URLSearchParams | Readonly<Record<string, string | readonly string[] | undefined>>

const SINGLE_NAMES = new Set(['view', 'q', 'f', 'sort', 'group', 'cols', 'w', 'density', 'as', 'd', 'page', 'after'])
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

const RESERVED_PREFIX = /^[fdw](?:\.|$)/

/** A prefix that reads as a filter, a display option or a column width would claim the parameters of another collection. */
function checkPrefix(prefix: string | undefined): void {
  if (prefix !== undefined && RESERVED_PREFIX.test(prefix)) {
    throw new Error(`The prefix "${prefix}" of a collection address is reserved: "f.", "d." and "w." start the names of filters, display options and column widths. Choose another prefix.`)
  }
}

/**
 * Writes a snapshot as query parameters. A shipped view (`readonly: true`) is
 * written as its id (left out when it is the default view) and every part of
 * the state that deviates from it. A view of a user, and a view id that
 * `views` does not hold, is written with its id and the whole state, so the
 * address reads the same whichever view it resolves to.
 */
export function serializeCollection(snapshot: CollectionSnapshot, options: CollectionAddressOptions): URLSearchParams {
  const {views, defaults, defaultView, userDefaultView, prefix, fields} = options
  checkPrefix(prefix)
  const name = (local: string) => (prefix ? `${prefix}.${local}` : local)
  const params = new URLSearchParams()
  const {state} = snapshot

  const fallbackId = defaultViewId(views, defaultView)
  const viewId = snapshot.view ?? fallbackId
  const view = views.find(entry => entry.id === viewId)
  const wholeState = viewId !== null && view?.readonly !== true
  const base = resolveViewState(view, defaults, {fields})
  const changed: Partial<CollectionState> = wholeState ? state : diffState(state, base, {fields})
  // A link restores the conditions in the order they were set, although that order does not make a view dirty.
  const filtersChanged = wholeState || !sameJson(state.filters, base.filters)

  if (viewId !== null && (wholeState || viewId !== fallbackId)) params.set(name('view'), viewId)
  if (changed.search !== undefined) params.set(name('q'), state.search)
  if (filtersChanged) {
    // Whoever opens the link may not have the view, so its base filters travel with its filters.
    const written = wholeState && view?.baseFilters !== undefined ? [...view.baseFilters, ...state.filters] : state.filters
    if (written.length === 0) params.set(name('f'), '')
    for (const condition of written) {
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
  if (snapshot.after !== undefined && snapshot.after !== '') params.set(name('after'), snapshot.after)
  // An empty address opens the user's default view: the app's default view then needs its id.
  const userDefault = userDefaultView != null && views.some(entry => entry.id === userDefaultView) ? userDefaultView : null
  if (viewId !== null && params.toString() === '' && userDefault !== null && userDefault !== viewId) params.set(name('view'), viewId)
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
    const definition = fields.get(field)
    if (definition === undefined || definition.sortable === false || sort.some(entry => entry.field === field)) continue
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
 * Reads a snapshot from query parameters. Tolerant of whatever the address
 * holds and never throws on it: an unknown view resolves to the default view;
 * a condition on an unknown field, with an operator the field does not offer
 * or with malformed values is dropped, as is an unknown field in `sort`,
 * `group`, `cols` and `w.<fieldId>`, a field in `sort` that is not sortable,
 * a field in `group` that is not groupable, a view type the collection does
 * not offer (with `viewTypes`) and a width that is no whole number of px. A
 * part of which nothing valid remains leaves the view's own value in place.
 * `isFilterValid` decides on a condition, so the `operators`, `filterValues`
 * and `maxValues` of a field hold for the address as well. Without any
 * parameter of the collection the snapshot is the user's default view.
 */
export function parseCollection(params: CollectionParamsInput, options: ParseCollectionOptions): CollectionSnapshot {
  const {views, defaults, defaultView, userDefaultView, prefix, viewTypes} = options
  checkPrefix(prefix)
  const fields = new Map(options.fields.map(field => [field.id, field]))
  const entries: [string, string][] = []
  for (const [key, value] of entriesOf(params)) {
    const local = localName(key, prefix)
    if (local !== null) entries.push([local, value])
  }
  const first = (local: string): string | undefined => entries.find(entry => entry[0] === local)?.[1]

  const requested = first('view')
  const known = (id: string | null | undefined): id is string => id != null && views.some(view => view.id === id)
  const viewId = known(requested) ? requested : entries.length === 0 && known(userDefaultView) ? userDefaultView : defaultViewId(views, defaultView)
  const view = views.find(entry => entry.id === viewId)
  const state = resolveViewState(view, defaults, {fields: options.fields})

  const search = first('q')
  if (search !== undefined) state.search = search

  const filterEntries = entries.filter(entry => entry[0].startsWith('f.'))
  if (filterEntries.length > 0) {
    const parsed = filterEntries.flatMap(([local, raw]) => parseCondition(local.slice(2), raw, fields) ?? [])
    // The base filters a link of a user's view carries among its filters are that view's own again.
    const base = view?.baseFilters ?? []
    if (parsed.length > 0) state.filters = parsed.filter(condition => !base.some(entry => isSameFilter(entry, condition)))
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
  else if (group !== undefined) {
    const field = fields.get(unescapeToken(group))
    if (field !== undefined && isGroupableField(field)) state.grouping = field.id
  }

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
  if (viewType !== undefined && viewType !== '' && (viewTypes === undefined || viewTypes.includes(viewType))) state.viewType = viewType

  // `__proto__` is no key of a display option: assigned to a record it would set the prototype instead of an entry.
  const displayEntries = entries.filter(entry => entry[0].startsWith('d.') && entry[0].length > 2 && entry[0] !== 'd.__proto__')
  if (displayEntries.length > 0) {
    const display = new Map<string, string>()
    for (const [local, value] of displayEntries) {
      const key = local.slice(2)
      if (!display.has(key)) display.set(key, value)
    }
    state.display = Object.fromEntries(display)
  } else if (first('d') !== undefined) {
    state.display = {}
  }

  const page = first('page')
  const pageNumber = page !== undefined && /^\d{1,15}$/.test(page) ? Number(page) : 1
  const after = first('after')

  const snapshot: CollectionSnapshot = {view: viewId, state, page: Math.max(1, pageNumber)}
  if (after !== undefined && after !== '') snapshot.after = after
  return snapshot
}

/**
 * Replaces the collection's parameters in `current` with `next` and keeps
 * every other parameter. `next` is what `serializeCollection` returned for the
 * same `prefix`.
 */
export function mergeCollectionParams(current: URLSearchParams, next: URLSearchParams, prefix?: string): URLSearchParams {
  checkPrefix(prefix)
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
