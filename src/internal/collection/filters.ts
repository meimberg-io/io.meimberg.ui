// What the filter zones share: which fields can be filtered, which are locked
// by a dependency (R-04), the operator in words, and the write that removes a
// dependent filter when the filter it depends on changes.

import {describeFilter, filterOperators, removeFilter, setFilter, toggleFilterValue} from '../../lib/collection'
import type {FilterCondition, FilterDescription, FilterOperator, FilterOperatorLabels} from '../../lib/collection'
import {filterOperatorGroup, isSameFilterSet, maxFilterValues} from '../../lib/collection-state'
import {dependencyIdsOf, getFieldReference, getFieldValue} from '../../lib/fields'
import type {FieldDefinition, FieldReference} from '../../lib/fields'
import type {DateRangePresetLabels} from '../../atoms/DateRangePicker'

export function filterableFields<Row>(fields: FieldDefinition<Row>[]): FieldDefinition<Row>[] {
  return fields.filter(field => filterOperators(field).length > 0)
}

/** The field a filter waits for: the first field `field.dependsOn` names that carries no condition. */
export function lockingField<Row>(
  field: FieldDefinition<Row>,
  fields: FieldDefinition<Row>[],
  filters: FilterCondition[],
): FieldDefinition<Row> | null {
  for (const id of dependencyIdsOf(field)) {
    const parent = fields.find(candidate => candidate.id === id)
    if (parent !== undefined && !filters.some(condition => condition.field === parent.id)) return parent
  }
  return null
}

function conditionsKey(filters: FilterCondition[], fieldId: string): string {
  return JSON.stringify(filters.filter(condition => condition.field === fieldId).map(condition => [condition.operator, condition.values]))
}

/**
 * `next` without the conditions of every field one of whose `dependsOn` fields
 * carries other conditions in `next` than in `previous`. Follows chains of dependencies.
 */
export function dropDependentFilters<Row>(
  fields: FieldDefinition<Row>[],
  previous: FilterCondition[],
  next: FilterCondition[],
): FilterCondition[] {
  let result = next
  for (;;) {
    const current = result
    const stale = new Set(
      fields
        .filter(
          field =>
            current.some(condition => condition.field === field.id) &&
            dependencyIdsOf(field).some(id => conditionsKey(previous, id) !== conditionsKey(current, id)),
        )
        .map(field => field.id),
    )
    if (stale.size === 0) return result
    result = result.filter(condition => !stale.has(condition.field))
  }
}

export interface FilterWriter {
  /**
   * Adds the value to the field's condition with this operator, or removes it. A field that takes one value
   * (`maxValues: 1`) takes it in place of the one it holds; one that has reached a higher limit stays as it is.
   */
  toggle: (fieldId: string, value: string, operator?: FilterOperator) => void
  /** Sets a condition. It takes the place of `replaces` when that condition is set, else of the field's condition in the same operator group. */
  put: (condition: FilterCondition, replaces?: FilterCondition) => void
  /** Sets the conditions of one field in place of those it carries, at the place of its first one; an empty list removes them. */
  setField: (fieldId: string, conditions: FilterCondition[]) => void
  remove: (condition: FilterCondition) => void
}

interface WritableCollection<Row> {
  fields: FieldDefinition<Row>[]
  state: {filters: FilterCondition[]}
  /** The state of the active view. With it, conditions that equal the view's are written in the view's own order. */
  baseState?: {filters: FilterCondition[]}
  setFilters: (filters: FilterCondition[]) => void
}

/** The edits a zone makes to one field's filter. Each removes the filters that depend on the edited field. */
export function filterWriter<Row>(collection: WritableCollection<Row>): FilterWriter {
  const write = (next: FilterCondition[]) => {
    const kept = dropDependentFilters(collection.fields, collection.state.filters, next)
    const base = collection.baseState?.filters
    // The view's conditions in another order are still the view's: written as the view lists them, the state does
    // not deviate from it anywhere, the address included.
    collection.setFilters(base !== undefined && isSameFilterSet(kept, base) ? base : kept)
  }
  return {
    toggle: (fieldId, value, operator = 'in') => {
      const {filters} = collection.state
      const field = collection.fields.find(candidate => candidate.id === fieldId)
      const max = field === undefined ? undefined : maxFilterValues(field)
      const current = filters.find(condition => condition.field === fieldId && condition.operator === operator)
      if (max !== undefined && current !== undefined && !current.values.includes(value)) {
        if (max === 1) {
          write(filters.map(condition => (condition === current ? {...condition, values: [value]} : condition)))
          return
        }
        if (current.values.length >= max) return
      }
      write(toggleFilterValue(filters, fieldId, value, operator))
    },
    put: (condition, replaces) => {
      const {filters} = collection.state
      const at = replaces === undefined ? -1 : filters.findIndex(entry => entry.field === replaces.field && entry.operator === replaces.operator)
      if (at < 0) {
        write(setFilter(filters, condition))
        return
      }
      const group = filterOperatorGroup(condition.operator)
      const sameGroup = (entry: FilterCondition) => entry.field === condition.field && filterOperatorGroup(entry.operator) === group
      write(filters.flatMap((entry, index) => (index === at ? [condition] : sameGroup(entry) ? [] : [entry])))
    },
    setField: (fieldId, conditions) => {
      const {filters} = collection.state
      const at = filters.findIndex(entry => entry.field === fieldId)
      const others = filters.filter(entry => entry.field !== fieldId)
      if (at < 0) {
        write([...others, ...conditions])
        return
      }
      // Every condition before `at` belongs to another field, so `at` is also the place among the others.
      write([...others.slice(0, at), ...conditions, ...others.slice(at)])
    },
    remove: condition => write(removeFilter(collection.state.filters, condition)),
  }
}

/** The operator as the operator choice names it, independent of the number of values. */
export function operatorChoiceLabel<Row>(field: FieldDefinition<Row>, operator: FilterOperator, labels: FilterOperatorLabels): string {
  const temporal = field.type === 'date' || field.type === 'datetime' || field.type === 'month' || field.type === 'time'
  switch (operator) {
    case 'in':
      return field.type === 'multiSelect' ? labels.hasAny : labels.inMany
    case 'notIn':
      return field.type === 'multiSelect' ? labels.hasNone : labels.notInMany
    case 'lt':
      return temporal ? labels.before : labels.lt
    case 'gt':
      return temporal ? labels.after : labels.gt
    case 'lte':
      return temporal ? labels.onOrBefore : labels.lte
    case 'gte':
      return temporal ? labels.onOrAfter : labels.gte
    default:
      return labels[operator]
  }
}

// Labels of references a filter editor has shown, by collection, field and id:
// a chip names a chosen person although no loaded row carries it.
const seenReferences = new Map<string, string>()

function referenceKey(collectionId: string, fieldId: string, id: string): string {
  return JSON.stringify([collectionId, fieldId, id])
}

export function rememberReferences(collectionId: string, fieldId: string, references: readonly FieldReference[]): void {
  for (const reference of references) seenReferences.set(referenceKey(collectionId, fieldId, reference.id), reference.label)
}

/** The distinct references the rows carry in one field, in order of first appearance. */
export function referencesInRows<Row>(field: FieldDefinition<Row>, rows: readonly Row[]): FieldReference[] {
  const found = new Map<string, FieldReference>()
  for (const row of rows) {
    const reference = getFieldReference(getFieldValue(field, row))
    if (reference !== null && !found.has(reference.id)) found.set(reference.id, reference)
  }
  return [...found.values()]
}

export interface DescribeContext<Row> {
  collectionId: string
  fields: FieldDefinition<Row>[]
  rows: Row[]
  locale: string
  labels: FilterOperatorLabels
  presetLabels: DateRangePresetLabels
  /** The collection's own lookup of a reference label by field id and reference id; asked first. */
  referenceLabel?: (fieldId: string, id: string) => string | undefined
}

/** A describer for the conditions of one collection; `null` for a condition on an unknown field. */
export function filterDescriber<Row>(context: DescribeContext<Row>): (condition: FilterCondition) => FilterDescription | null {
  const inRows = new Map<string, Map<string, string>>()
  const labelsInRows = (field: FieldDefinition<Row>) => {
    let labels = inRows.get(field.id)
    if (labels === undefined) {
      labels = new Map(referencesInRows(field, context.rows).map(reference => [reference.id, reference.label]))
      inRows.set(field.id, labels)
    }
    return labels
  }
  return condition => {
    const field = context.fields.find(candidate => candidate.id === condition.field)
    if (field === undefined) return null
    const isReference = field.type === 'reference' || field.type === 'person'
    return describeFilter(condition, field, {
      locale: context.locale,
      labels: context.labels,
      presetLabels: {...context.presetLabels},
      valueLabel: isReference
        ? value =>
            context.referenceLabel?.(field.id, value) ??
            labelsInRows(field).get(value) ??
            seenReferences.get(referenceKey(context.collectionId, field.id, value))
        : undefined,
    })
  }
}

/** A description as one sentence, e.g. "Status is one of Open, In progress". */
export function descriptionText(description: FilterDescription): string {
  return [description.field, description.operator, description.value].filter(part => part !== '').join(' ')
}
