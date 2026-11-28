// The state of a collection: active view, filters, search, sorting, grouping,
// visible columns, column widths, density, view type and display options. Every zone of a
// list page reads and writes this one state, so a second place for a filter
// cannot exist (R-02).
//
// This module is data, types and pure functions, no React: an app reads the
// state from the address on the server with the same code the client uses.

import type {FieldDefinition, FieldType} from './fields'

export type FilterOperator =
  | 'in'
  | 'notIn'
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
 * `between` takes two values, `empty`/`notEmpty` none, `in`/`notIn` any number.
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
  /** The part of the state this view sets; the rest comes from the collection's defaults. */
  state: Partial<CollectionState>
  /** Field ids whose filter controls are always shown in the toolbar (R-03). */
  pinnedFilters?: string[]
}

/** The resolved state of a collection at one moment. */
export interface CollectionSnapshot {
  /** Id of the active view, or `null` when the collection has no views. */
  view: string | null
  state: CollectionState
  /** 1-based page for server paging; 1 when paging is not used. */
  page: number
}

/** The filter value that stands for the current user on `person` and `reference` fields. */
export const ME_TOKEN = '@me'

export const DEFAULT_COLLECTION_STATE: CollectionState = {
  filters: [],
  search: '',
  sort: [],
  grouping: null,
  columns: null,
  columnSizes: {},
  density: 'comfortable',
  viewType: 'table',
  display: {},
}

/** The operators a field type offers, in the order the filter menu shows them. The first is the default. */
export const FILTER_OPERATORS: Record<FieldType, readonly FilterOperator[]> = {
  text: ['contains', 'notContains', 'eq', 'empty', 'notEmpty'],
  number: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'notEmpty'],
  currency: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'notEmpty'],
  percent: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'notEmpty'],
  duration: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'notEmpty'],
  date: ['between', 'eq', 'lt', 'gt', 'empty', 'notEmpty'],
  month: ['eq', 'lt', 'gt', 'between', 'empty', 'notEmpty'],
  time: ['eq', 'lt', 'gt', 'between', 'empty', 'notEmpty'],
  dateRange: ['empty', 'notEmpty'],
  select: ['in', 'notIn', 'empty', 'notEmpty'],
  multiSelect: ['in', 'notIn', 'empty', 'notEmpty'],
  reference: ['in', 'notIn', 'empty', 'notEmpty'],
  person: ['in', 'notIn', 'empty', 'notEmpty'],
  boolean: ['is'],
}

/** The operators of one field; empty when the field is not filterable. */
export function filterOperators<Row>(field: FieldDefinition<Row>): readonly FilterOperator[] {
  return field.filterable === false ? [] : FILTER_OPERATORS[field.type]
}

// The functions on this contract. Their modules read the constants above
// inside functions only, never while a module is evaluated, so the mutual
// import holds in any load order.
export * from './collection-state'
export * from './collection-url'
export * from './collection-filter'
export * from './collection-describe'
export * from './collection-rows'
export * from './date-presets'
export * from './field-format'
