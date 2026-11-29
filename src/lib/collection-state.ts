// Resolving, comparing and changing the state of a collection: what a view
// resolves to, where a state deviates from it, whether a filter condition is
// well-formed, and the small edits a filter control makes.

import {DEFAULT_COLLECTION_STATE, filterOperators} from './collection'
import type {CollectionDefaults, CollectionSnapshot, CollectionSort, CollectionState, CollectionView, FilterCondition, FilterOperator} from './collection'
import {isDateRangePresetId} from './date-presets'
import type {FieldDefinition} from './fields'

const STATE_KEYS = ['filters', 'search', 'sort', 'grouping', 'columns', 'columnSizes', 'density', 'viewType', 'display'] as const

function withoutUndefined<T extends object>(value: T | undefined): Partial<T> {
  if (value === undefined) return {}
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as Partial<T>
}

export interface ResolveViewStateOptions {
  /**
   * The collection's fields. With them a condition on a field the collection does not have is left out, e.g. in a
   * stored view that names a field of an earlier version of the app.
   */
  fields?: readonly {id: string}[]
}

/** The parts of the state among `defaults`; the pinned filters beside them are no part of it. */
function stateDefaultsOf(defaults: CollectionDefaults | undefined): Partial<CollectionState> {
  if (defaults === undefined) return {}
  return Object.fromEntries(STATE_KEYS.filter(key => defaults[key] !== undefined).map(key => [key, defaults[key]])) as Partial<CollectionState>
}

/**
 * The full state of a view: `DEFAULT_COLLECTION_STATE`, overridden by `defaults`, overridden by the view's own
 * state. Whoever resolves the views of one collection in several places (the hook, the address, a server) passes
 * the same `fields` everywhere, so every place reads the same state.
 */
export function resolveViewState(
  view: CollectionView | null | undefined,
  defaults?: CollectionDefaults,
  options: ResolveViewStateOptions = {},
): CollectionState {
  const state: CollectionState = {...DEFAULT_COLLECTION_STATE, ...stateDefaultsOf(defaults), ...withoutUndefined(view?.state)}
  if (options.fields === undefined || state.filters.length === 0) return state
  const known = new Set(options.fields.map(field => field.id))
  if (state.filters.every(condition => known.has(condition.field))) return state
  return {...state, filters: state.filters.filter(condition => known.has(condition.field))}
}

/**
 * The field ids whose quick filters the toolbar shows under `view`: its own `pinnedFilters`, else
 * `defaults.pinnedFilters`, else none. A collection without views takes the defaults.
 */
export function pinnedFiltersOf(view: CollectionView | null | undefined, defaults?: CollectionDefaults): string[] {
  return [...(view?.pinnedFilters ?? defaults?.pinnedFilters ?? [])]
}

/** The id of the view a collection opens with: `defaultView` when it names one of `views`, else the first view, else `null`. */
export function defaultViewId(views: readonly CollectionView[], defaultView?: string | null): string | null {
  if (defaultView != null && views.some(view => view.id === defaultView)) return defaultView
  return views[0]?.id ?? null
}

/**
 * Every condition that holds for the rows of a snapshot: the `baseFilters` of its view, then the filters of its state.
 * What a server that answers a snapshot queries; the collection applies the same list in the client.
 */
export function appliedFilters(snapshot: Pick<CollectionSnapshot, 'view' | 'state'>, views: readonly CollectionView[]): FilterCondition[] {
  const base = views.find(view => view.id === snapshot.view)?.baseFilters ?? []
  return base.length === 0 ? [...snapshot.state.filters] : [...base, ...snapshot.state.filters]
}

/** The operators whose values are a set: their order does not matter. */
const SET_OPERATORS = new Set<FilterOperator>(['in', 'notIn', 'all'])

/** The values of `in`, `notIn` and `all` are a set; every other operator reads its values by position. */
function conditionKey(condition: FilterCondition): string {
  const values = SET_OPERATORS.has(condition.operator) ? [...condition.values].sort() : condition.values
  return JSON.stringify([condition.field, condition.operator, values])
}

function sameFilters(a: readonly FilterCondition[], b: readonly FilterCondition[]): boolean {
  if (a.length !== b.length) return false
  const left = a.map(conditionKey).sort()
  const right = b.map(conditionKey).sort()
  return left.every((key, index) => key === right[index])
}

/** Whether two conditions are the same: field, operator and values, the values of `in`, `notIn` and `all` in any order. */
export function isSameFilter(a: FilterCondition, b: FilterCondition): boolean {
  return conditionKey(a) === conditionKey(b)
}

/** Whether two lists hold the same conditions. Their order does not matter, nor does the order of the values of `in`, `notIn` and `all`. */
export function isSameFilterSet(a: readonly FilterCondition[], b: readonly FilterCondition[]): boolean {
  return sameFilters(a, b)
}

function sameSort(a: readonly CollectionSort[], b: readonly CollectionSort[]): boolean {
  return a.length === b.length && a.every((entry, index) => entry.field === b[index].field && entry.direction === b[index].direction)
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((entry, index) => entry === b[index])
}

function sameColumns(a: readonly string[] | null, b: readonly string[] | null, allColumns: readonly string[] | undefined): boolean {
  const left = a ?? allColumns ?? null
  const right = b ?? allColumns ?? null
  if (left === null || right === null) return left === right
  return sameList(left, right)
}

function sameRecord<T>(a: Record<string, T>, b: Record<string, T>): boolean {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every(key => Object.hasOwn(b, key) && a[key] === b[key])
}

export interface StateComparisonOptions {
  /**
   * The collection's fields in definition order. With them a column list
   * naming every field that may be a column (`column` is not `false`) in that
   * order equals `columns: null`; without them `null` only equals `null`. The
   * conditions on a field with `filterScope: 'page'` are compared on neither side.
   */
  fields?: readonly {id: string; column?: false; filterScope?: 'view' | 'page'}[]
}

/** The ids of the fields whose conditions belong to the page, not to the view (`filterScope: 'page'`). */
export function pageFilterFieldIds(fields: readonly {id: string; filterScope?: 'view' | 'page'}[] | undefined): ReadonlySet<string> {
  return new Set((fields ?? []).filter(field => field.filterScope === 'page').map(field => field.id))
}

/** `filters` without the conditions on the fields of `pageFields`. */
export function withoutPageFilters(filters: readonly FilterCondition[], pageFields: ReadonlySet<string>): FilterCondition[] {
  return pageFields.size === 0 ? [...filters] : filters.filter(condition => !pageFields.has(condition.field))
}

/**
 * The conditions of a view, `viewFilters`, with the conditions of the page from `current` in place of the view's on
 * those fields: what the filters are after going to a view while the page keeps what it is about.
 */
export function withPageFilters(viewFilters: readonly FilterCondition[], current: readonly FilterCondition[], pageFields: ReadonlySet<string>): FilterCondition[] {
  if (pageFields.size === 0) return [...viewFilters]
  return [...withoutPageFilters(viewFilters, pageFields), ...current.filter(condition => pageFields.has(condition.field))]
}

/**
 * The keys in which `state` differs from `base`, with the values of `state`.
 * The order of filters does not matter, the order of sort entries and columns does.
 */
export function diffState(
  state: CollectionState,
  base: CollectionState,
  options: StateComparisonOptions = {},
): Partial<CollectionState> {
  const allColumns = options.fields?.filter(field => field.column !== false).map(field => field.id)
  const pageFields = pageFilterFieldIds(options.fields)
  const same: Record<(typeof STATE_KEYS)[number], boolean> = {
    filters: sameFilters(withoutPageFilters(state.filters, pageFields), withoutPageFilters(base.filters, pageFields)),
    search: state.search === base.search,
    sort: sameSort(state.sort, base.sort),
    grouping: state.grouping === base.grouping,
    columns: sameColumns(state.columns, base.columns, allColumns),
    columnSizes: sameRecord(state.columnSizes, base.columnSizes),
    density: state.density === base.density,
    viewType: state.viewType === base.viewType,
    display: sameRecord(state.display, base.display),
  }
  return Object.fromEntries(STATE_KEYS.filter(key => !same[key]).map(key => [key, state[key]])) as Partial<CollectionState>
}

export function isStateDirty(state: CollectionState, base: CollectionState, options?: StateComparisonOptions): boolean {
  return Object.keys(diffState(state, base, options)).length > 0
}

const NUMBER = /^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i
const ISO_DATE = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/
const ISO_MONTH = /^\d{4}-(?:0[1-9]|1[0-2])$/
const CLOCK_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const PRESET_TOKEN = /^@[A-Za-z][A-Za-z0-9]*$/

/** The preset id of a date value `@<id>`, or `null` for any other value. */
export function datePresetId(value: string): string | null {
  return PRESET_TOKEN.test(value) ? value.slice(1) : null
}

function valuePattern(field: FieldDefinition<never>): RegExp | null {
  switch (field.type) {
    case 'number':
    case 'currency':
    case 'percent':
    case 'duration':
      return NUMBER
    case 'month':
      return ISO_MONTH
    case 'time':
      return CLOCK_TIME
    default:
      return null
  }
}

const VALUE_LIST_TYPES = new Set<FieldDefinition<never>['type']>(['select', 'multiSelect', 'reference', 'person', 'boolean'])

/**
 * The values a condition on the field may name, from its `filterValues`; `null` when the field names none, which
 * leaves every value open. Only choice, reference, person and yes/no fields restrict their values.
 */
export function allowedFilterValues<Row>(field: FieldDefinition<Row>): ReadonlySet<string> | null {
  return field.filterValues !== undefined && VALUE_LIST_TYPES.has(field.type) ? new Set(field.filterValues) : null
}

/** The most values one condition on the field names, from its `maxValues`; `undefined` for no limit. */
export function maxFilterValues<Row>(field: FieldDefinition<Row>): number | undefined {
  const {maxValues} = field
  return maxValues !== undefined && Number.isFinite(maxValues) && maxValues >= 1 ? Math.floor(maxValues) : undefined
}

/**
 * Whether the field offers the condition's operator and the values have the
 * number and notation that operator needs for the field's type. Option values
 * and reference ids are not looked up: a value nothing carries matches no row.
 * `ME_TOKEN` is a value like any other id of a `person` or `reference` field.
 * A date value `@<id>` is valid only for one of `DATE_RANGE_PRESET_IDS`. A `datetime` field takes the values of a
 * `date` field: days (`YYYY-MM-DD`) and presets, each the whole day in the field's display zone.
 *
 * The restrictions of the field hold as well: an operator outside its `operators`, a value outside its
 * `filterValues` and more values than its `maxValues` make the condition invalid.
 */
export function isFilterValid<Row>(condition: FilterCondition, field: FieldDefinition<Row>): boolean {
  const plain = field as unknown as FieldDefinition<never>
  if (condition.field !== plain.id || !filterOperators(plain).includes(condition.operator)) return false
  const {operator, values} = condition
  const allowed = allowedFilterValues(plain)
  if (allowed !== null && !values.every(value => allowed.has(value))) return false
  switch (operator) {
    case 'empty':
    case 'notEmpty':
      return values.length === 0
    case 'in':
    case 'notIn':
    case 'all':
      return values.length > 0 && values.length <= (maxFilterValues(plain) ?? Infinity)
    case 'is':
      return values.length === 1 && (values[0] === 'true' || values[0] === 'false')
    case 'contains':
    case 'notContains':
      return values.length === 1
    default:
      break
  }
  if (plain.type === 'date' || plain.type === 'datetime') {
    const preset = (value: string) => PRESET_TOKEN.test(value) && isDateRangePresetId(value.slice(1))
    const dateOrPreset = (value: string) => ISO_DATE.test(value) || preset(value)
    if (operator === 'between') {
      return (values.length === 1 && preset(values[0])) || (values.length === 2 && values.every(dateOrPreset))
    }
    return values.length === 1 && dateOrPreset(values[0])
  }
  if (values.length !== (operator === 'between' ? 2 : 1)) return false
  const pattern = valuePattern(plain)
  return pattern === null || values.every(value => pattern.test(value))
}

/** The operators whose values a condition selects; only they narrow a field that depends on the field (R-04). */
const SELECTING_OPERATORS = new Set<FilterOperator>(['in', 'all', 'eq', 'is'])

/**
 * What the fields `dependsOn` names select in the filters, each by its id: the values of its `in`, `all`, `eq` and
 * `is` conditions, as `optionsFor` and `loadOptions` of the dependent field receive it (R-04). A field that selects
 * nothing, e.g. with only `notIn`, `empty` or `notEmpty`, or carries no condition, is left out; `null` when none
 * selects anything: every option stays possible.
 */
export function filterDependencyContext(dependsOn: string | readonly string[] | undefined, filters: readonly FilterCondition[]): Record<string, string[]> | null {
  if (dependsOn === undefined) return null
  const context: Record<string, string[]> = {}
  for (const id of typeof dependsOn === 'string' ? [dependsOn] : dependsOn) {
    const selected = filters.filter(condition => condition.field === id && SELECTING_OPERATORS.has(condition.operator))
    if (selected.length > 0) context[id] = [...new Set(selected.flatMap(condition => condition.values))]
  }
  return Object.keys(context).length === 0 ? null : context
}

/**
 * The operators of one field that replace each other: a field carries at most
 * one condition per group. A lower and an upper bound are separate groups, so
 * `gt` and `lt` on one field stand side by side.
 */
export type FilterOperatorGroup = 'set' | 'text' | 'value' | 'lower' | 'upper' | 'presence'

const OPERATOR_GROUPS: Record<FilterOperator, FilterOperatorGroup> = {
  in: 'set',
  notIn: 'set',
  all: 'set',
  contains: 'text',
  notContains: 'text',
  eq: 'value',
  neq: 'value',
  between: 'value',
  is: 'value',
  gt: 'lower',
  gte: 'lower',
  lt: 'upper',
  lte: 'upper',
  empty: 'presence',
  notEmpty: 'presence',
}

export function filterOperatorGroup(operator: FilterOperator): FilterOperatorGroup {
  return OPERATOR_GROUPS[operator]
}

/** The values of the field's condition with this operator; empty when there is none. */
export function filterValues(filters: readonly FilterCondition[], fieldId: string, operator: FilterOperator = 'in'): string[] {
  return filters.find(condition => condition.field === fieldId && condition.operator === operator)?.values ?? []
}

/**
 * Adds `value` to the field's condition with this operator, or removes it when
 * it is there. The condition is created with the first value and removed with
 * the last.
 */
export function toggleFilterValue(
  filters: readonly FilterCondition[],
  fieldId: string,
  value: string,
  operator: FilterOperator = 'in',
): FilterCondition[] {
  const index = filters.findIndex(condition => condition.field === fieldId && condition.operator === operator)
  if (index < 0) return [...filters, {field: fieldId, operator, values: [value]}]
  const current = filters[index]
  const values = current.values.includes(value) ? current.values.filter(entry => entry !== value) : [...current.values, value]
  if (values.length === 0) return filters.filter((_, position) => position !== index)
  return filters.map((condition, position) => (position === index ? {...condition, values} : condition))
}

/**
 * Sets a condition: it takes the place of the field's condition in the same
 * operator group (`filterOperatorGroup`), or is appended when there is none.
 */
export function setFilter(filters: readonly FilterCondition[], condition: FilterCondition): FilterCondition[] {
  const group = filterOperatorGroup(condition.operator)
  const replaces = (entry: FilterCondition) => entry.field === condition.field && filterOperatorGroup(entry.operator) === group
  const index = filters.findIndex(replaces)
  if (index < 0) return [...filters, condition]
  return filters.flatMap((entry, position) => (position === index ? [condition] : replaces(entry) ? [] : [entry]))
}

/** Removes the condition at `target`, or the first condition equal to it; returns the list as given when there is none. */
export function removeFilter(filters: readonly FilterCondition[], target: number | FilterCondition): FilterCondition[] {
  const index =
    typeof target === 'number'
      ? target
      : filters.findIndex(
          entry => entry.field === target.field && entry.operator === target.operator && sameList(entry.values, target.values),
        )
  // The list as given when nothing matches, so a caller sees that nothing changed.
  if (!Number.isInteger(index) || index < 0 || index >= filters.length) return filters as FilterCondition[]
  return filters.filter((_, position) => position !== index)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(entry => typeof entry === 'string')
}

const OPERATORS = new Set<string>(Object.keys(OPERATOR_GROUPS))

const COLUMN_SIZE_LIMIT = 5000

/** Whether `value` is a column width a state may carry: a whole number of px from 1 to 5000. */
export function isColumnSize(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= COLUMN_SIZE_LIMIT
}

/**
 * Reads a stored state of unknown shape, e.g. from a browser storage or a
 * database column: keeps every key that has the type the contract names and
 * drops the rest. Never throws.
 */
function sanitizeFilters(value: unknown[]): FilterCondition[] {
  return value.flatMap((entry: unknown): FilterCondition[] =>
    isRecord(entry) && typeof entry.field === 'string' && typeof entry.operator === 'string' && OPERATORS.has(entry.operator) && isStringList(entry.values)
      ? [{field: entry.field, operator: entry.operator as FilterOperator, values: [...entry.values]}]
      : [],
  )
}

export function sanitizeCollectionState(value: unknown): Partial<CollectionState> {
  if (!isRecord(value)) return {}
  const state: Partial<CollectionState> = {}
  if (Array.isArray(value.filters)) state.filters = sanitizeFilters(value.filters)
  if (typeof value.search === 'string') state.search = value.search
  if (Array.isArray(value.sort)) {
    state.sort = value.sort.flatMap((entry: unknown): CollectionSort[] =>
      isRecord(entry) && typeof entry.field === 'string' && (entry.direction === 'asc' || entry.direction === 'desc')
        ? [{field: entry.field, direction: entry.direction}]
        : [],
    )
  }
  if (value.grouping === null || typeof value.grouping === 'string') state.grouping = value.grouping
  if (value.columns === null) state.columns = null
  else if (isStringList(value.columns)) state.columns = [...value.columns]
  if (isRecord(value.columnSizes)) {
    state.columnSizes = Object.fromEntries(Object.entries(value.columnSizes).filter((entry): entry is [string, number] => isColumnSize(entry[1])))
  }
  if (value.density === 'comfortable' || value.density === 'compact') state.density = value.density
  if (typeof value.viewType === 'string' && value.viewType !== '') state.viewType = value.viewType
  if (isRecord(value.display)) {
    state.display = Object.fromEntries(
      Object.entries(value.display).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
    )
  }
  return state
}

/** Reads a stored list of views of unknown shape and keeps the well-formed ones. Never throws. */
export function sanitizeCollectionViews(value: unknown): CollectionView[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  return value.flatMap((entry: unknown): CollectionView[] => {
    if (!isRecord(entry) || typeof entry.id !== 'string' || entry.id === '' || typeof entry.label !== 'string') return []
    if (seen.has(entry.id)) return []
    seen.add(entry.id)
    const view: CollectionView = {id: entry.id, label: entry.label, state: sanitizeCollectionState(entry.state)}
    if (entry.readonly === true) view.readonly = true
    if (isStringList(entry.pinnedFilters)) view.pinnedFilters = [...entry.pinnedFilters]
    if (Array.isArray(entry.baseFilters)) {
      const baseFilters = sanitizeFilters(entry.baseFilters)
      if (baseFilters.length > 0) view.baseFilters = baseFilters
    }
    return [view]
  })
}
