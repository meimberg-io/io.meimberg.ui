// The quick filters of a toolbar: the form a pinned filter takes and the one
// it shares with every other. A quick filter never offers a choice of
// operator; it edits the values of one operator, the field's quick operator.
// A condition it cannot express stands as a pill that names it and opens the
// filter menu at its field, where the operators are.
//
//   choice   a choice field that takes one value: a menu with a check mark
//   options  a choice field that takes several: a list with a check box each
//   editor   any other field: the value editor of its first operator
//
// A field shown as chips (`filterAs: 'chips'`, the toggle of a yes/no field)
// is a row of toggles instead (`FilterChips`) and takes the pill of its form
// where it has no chips to show. Every quick filter takes the form of the chip
// families (`internal/chip-form.ts`).

import {filterOperators} from '../../lib/collection'
import type {FilterCondition, FilterOperator} from '../../lib/collection'
import {maxFilterValues} from '../../lib/collection-state'
import type {FieldDefinition} from '../../lib/fields'
import type {Pressure} from '../../lib/visual-language'

/** The mark of a chip of a level of the pressure scale: an icon in the level's colour. */
export const QUICK_FILTER_PRESSURE_ICON: Record<Pressure, string> = {
  1: 'text-pressure-1',
  2: 'text-pressure-2',
  3: 'text-pressure-3',
  4: 'text-pressure-4',
  5: 'text-pressure-5',
}

const SET_OPERATORS = new Set<FilterOperator>(['in', 'notIn', 'all'])
const NO_VALUE_OPERATORS = new Set<FilterOperator>(['empty', 'notEmpty'])

export type QuickFilterForm = 'choice' | 'options' | 'editor'

export interface QuickFilter {
  form: QuickFilterForm
  /**
   * The operator the quick filter edits: `in` for a choice field where the field offers it, else the field's first
   * operator. `undefined` for a field that offers only `empty` and `notEmpty`: its choice between them is the value.
   */
  operator: FilterOperator | undefined
}

/** The quick filter of a field; `null` for a field that cannot be filtered. */
export function quickFilterOf<Row>(field: FieldDefinition<Row>): QuickFilter | null {
  const operators = filterOperators(field)
  if (operators.length === 0) return null
  if (operators.every(operator => NO_VALUE_OPERATORS.has(operator))) return {form: 'editor', operator: undefined}
  const first = operators[0]!
  const choice = field.type === 'select' || field.type === 'multiSelect' || field.type === 'reference' || field.type === 'person'
  if (choice) {
    const operator = operators.includes('in') ? 'in' : operators.find(entry => SET_OPERATORS.has(entry))
    if (operator !== undefined) return {form: maxFilterValues(field) === 1 ? 'choice' : 'options', operator}
  }
  return {form: 'editor', operator: first}
}

/**
 * Whether the quick filter shows the conditions of its field: none, or one of its operator. A field that offers
 * only `empty` and `notEmpty` shows either of them.
 */
export function expressesConditions(quick: QuickFilter, conditions: readonly FilterCondition[]): boolean {
  if (conditions.length === 0) return true
  if (conditions.length > 1) return false
  const {operator} = conditions[0]!
  return quick.operator === undefined ? NO_VALUE_OPERATORS.has(operator) : operator === quick.operator
}
