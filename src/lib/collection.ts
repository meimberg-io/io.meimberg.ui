// The state of a collection: active view, filters, search, sorting, grouping,
// visible columns, column widths, density, view type and display options. Every zone of a
// list page reads and writes this one state, so a second place for a filter
// cannot exist (R-02).
//
// This module is data, types and pure functions, no React: an app reads the
// state from the address on the server with the same code the client uses.

import type {FieldDefinition, FieldType} from './fields'
import type {IconComponent} from './variants'

export type FilterOperator =
  | 'in'
  | 'notIn'
  | 'all'
  | 'contains'
  | 'notContains'
  | 'eq'
  | 'neq'
  | 'lt'
  | 'lte'
  | 'gt'
  | 'gte'
  | 'between'
  | 'is'
  | 'empty'
  | 'notEmpty'

/**
 * One condition: field, operator and values. Values are strings in the
 * notation of the field type (ISO date, `HH:mm`, `YYYY-MM`, a number as
 * `String(n)`, an option value, a reference id, `true`/`false`).
 *
 * A date value may be a preset token `@<id>` (e.g. `@thisWeek`): it is
 * resolved against today when the filter is applied, so a saved view stays
 * correct on the next day.
 *
 * A value of a `person` or `reference` field may be `ME_TOKEN` (`@me`): it
 * stands for the current user and is resolved when the filter is applied, so
 * a view "My open ones" carries no user id.
 *
 * `between` takes two values, `empty`/`notEmpty` none, `in`/`notIn`/`all` any number. `all` is a condition of a
 * `multiSelect` field: the value holds every one of the values.
 */
export interface FilterCondition {
  field: string
  operator: FilterOperator
  values: string[]
}

export interface CollectionSort {
  field: string
  direction: 'asc' | 'desc'
}

export type CollectionDensity = 'comfortable' | 'compact'

/** Everything a view stores and the address carries. */
export interface CollectionState {
  filters: FilterCondition[]
  search: string
  sort: CollectionSort[]
  /** Field id, or `null` for no grouping. */
  grouping: string | null
  /** Visible field ids in order, or `null` for all fields in definition order. */
  columns: string[] | null
  /** Column widths in px by field id; a field without an entry has the width of its definition. */
  columnSizes: Record<string, number>
  density: CollectionDensity
  /** Key of the view type, e.g. `table`, `list`, `cards`. */
  viewType: string
  /** Display options an app adds to the display menu, e.g. `{duration: 'decimal'}`. */
  display: Record<string, string>
}

/**
 * A saved state (R-07). Views an app ships are `readonly` (R-08); views a user
 * saves are not.
 */
export interface CollectionView {
  id: string
  label: string
  readonly?: boolean
  /** The mark of a view of the user in its tab; default a bookmark. Not stored with the view: the app gives it. */
  icon?: IconComponent
  /** The part of the state this view sets; the rest comes from the collection's defaults. */
  state: Partial<CollectionState>
  /**
   * Field ids whose quick filters are always shown in the toolbar (R-03). Without it the view takes
   * `defaults.pinnedFilters` of its collection; an empty list pins nothing.
   */
  pinnedFilters?: string[]
  /**
   * Conditions that always hold while the view is active, beside the filters of its state, e.g. "Done is No" under
   * every view of a task list. They are no part of the state: no chip shows them, removing every filter keeps them,
   * and they never make the view deviate. The filter menu lists them as part of the view. A server applies them
   * through `appliedFilters`.
   */
  baseFilters?: FilterCondition[]
}

/**
 * What every view of a collection has unless it sets its own: the parts of the state, and the pinned filters of a
 * view without `pinnedFilters`, a view a user saves included. The hook, the address and a server take the same
 * defaults; the pinned filters are no part of the state and the address does not carry them.
 */
export interface CollectionDefaults extends Partial<CollectionState> {
  /** Field ids whose quick filters the toolbar shows under every view without a list of its own. */
  pinnedFilters?: readonly string[]
  /**
   * Groups of quick filters by the question they answer, e.g. "When" for the due date and "Important" for the
   * priority: the toolbar stands the controls of a group close together, a hairline between groups, with no visible
   * caption; the `label` names the group for assistive technology, and in the menu of further filters it is the
   * heading. A pinned filter of no group stands as a group of its own once others are grouped.
   */
  quickFilterGroups?: readonly QuickFilterGroup[]
}

/** A group of quick filters in the toolbar: its name and the ids of its fields, in order. */
export interface QuickFilterGroup {
  label: string
  fields: readonly string[]
}

/** The resolved state of a collection at one moment. */
export interface CollectionSnapshot {
  /** Id of the active view, or `null` when the collection has no views. */
  view: string | null
  state: CollectionState
  /** 1-based page for server paging; 1 when paging is not used. */
  page: number
  /**
   * Cursor paging in server mode: the cursor the rows start after, as the server named it in `nextCursor`. Absent
   * for the rows from the start. A change of the state other than columns, widths, density, view type and display
   * options starts again from the start.
   */
  after?: string
}

/** The filter value that stands for the current user on `person` and `reference` fields. */
export const ME_TOKEN = '@me'

/**
 * The state of a collection without a view and without defaults. Frozen, with its lists and records: a state is
 * changed by building a new one, never in place.
 */
export const DEFAULT_COLLECTION_STATE: CollectionState = Object.freeze({
  filters: Object.freeze([]) as unknown as FilterCondition[],
  search: '',
  sort: Object.freeze([]) as unknown as CollectionSort[],
  grouping: null,
  columns: null,
  columnSizes: Object.freeze({}),
  density: 'comfortable',
  viewType: 'table',
  display: Object.freeze({}),
})

/** The operators a field type offers, in the order the filter menu shows them. The first is the default. */
export const FILTER_OPERATORS: Record<FieldType, readonly FilterOperator[]> = {
  text: ['contains', 'notContains', 'eq', 'empty', 'notEmpty'],
  richText: ['contains', 'notContains', 'empty', 'notEmpty'],
  number: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'notEmpty'],
  currency: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'notEmpty'],
  percent: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'notEmpty'],
  duration: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'notEmpty'],
  date: ['between', 'eq', 'lt', 'lte', 'gt', 'gte', 'empty', 'notEmpty'],
  datetime: ['between', 'eq', 'lt', 'lte', 'gt', 'gte', 'empty', 'notEmpty'],
  month: ['eq', 'lt', 'lte', 'gt', 'gte', 'between', 'empty', 'notEmpty'],
  time: ['eq', 'lt', 'lte', 'gt', 'gte', 'between', 'empty', 'notEmpty'],
  dateRange: ['empty', 'notEmpty'],
  select: ['in', 'notIn', 'empty', 'notEmpty'],
  multiSelect: ['in', 'all', 'notIn', 'empty', 'notEmpty'],
  reference: ['in', 'notIn', 'empty', 'notEmpty'],
  person: ['in', 'notIn', 'empty', 'notEmpty'],
  boolean: ['is'],
  files: ['empty', 'notEmpty'],
  color: ['empty', 'notEmpty'],
}

/**
 * The operators of one field; empty when the field is not filterable. With `operators` at the field, those of them
 * the field type offers, in the field's order: the first is the default.
 */
export function filterOperators<Row>(field: FieldDefinition<Row>): readonly FilterOperator[] {
  if (field.filterable === false) return []
  const offered = FILTER_OPERATORS[field.type]
  if (field.operators === undefined) return offered
  return [...new Set(field.operators)].filter(operator => offered.includes(operator))
}

// The functions on this contract, by name: what this list holds is public, every other export of the modules below
// is a helper of the library. The modules read the constants above inside functions only, never while a module is
// evaluated, so the mutual import holds in any load order.
export {
  appliedFilters,
  defaultViewId,
  diffState,
  isFilterValid,
  isStateDirty,
  filterValues,
  pinnedFiltersOf,
  removeFilter,
  resolveViewState,
  sanitizeCollectionState,
  sanitizeCollectionViews,
  setFilter,
  toggleFilterValue,
} from './collection-state'
export type {ResolveViewStateOptions, StateComparisonOptions} from './collection-state'
export {mergeCollectionParams, parseCollection, serializeCollection, stringifyCollectionParams} from './collection-url'
export type {CollectionAddressOptions, CollectionParamsInput, ParseCollectionOptions} from './collection-url'
export {applyFilters, applySearch, resolveFilterTokens} from './collection-filter'
export type {ApplyFiltersOptions, ApplySearchOptions, ResolveFilterTokensOptions} from './collection-filter'
export {defaultFilterOperatorLabels, describeFilter} from './collection-describe'
export type {DescribeFilterOptions, FilterDescription, FilterOperatorLabels} from './collection-describe'
export {
  AGE_GROUP_KEYS,
  DUE_GROUP_KEYS,
  NO_GROUP_KEY,
  aggregateRows,
  defaultGroupRowsLabels,
  formatGroupLabel,
  getGroupKey,
  groupRows,
  orderRows,
  pageCountOf,
  pageRows,
  sortRows,
} from './collection-rows'
export type {
  AgeGroupKey,
  DueGroupKey,
  GroupKeyOptions,
  GroupLabelOptions,
  GroupRowsLabels,
  GroupRowsOptions,
  OrderRowsOptions,
  RowGroup,
  SortRowsOptions,
} from './collection-rows'
export {DATE_RANGE_PRESET_IDS, dateRangePresetRanges, resolveDateRangePreset, weekStartOf} from './date-presets'
export type {DateRangePresetId, DateRangePresetRange, WeekStart} from './date-presets'
export {defaultFieldFormatLabels, findFieldOption, formatFieldAggregate, formatFieldText} from './field-format'
export type {FieldFormatLabels, FieldFormatOptions} from './field-format'
