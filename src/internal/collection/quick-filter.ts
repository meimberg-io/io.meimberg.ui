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
// where it has no chips to show.

import {filterOperators} from '../../lib/collection'
import type {FilterCondition, FilterOperator} from '../../lib/collection'
import {maxFilterValues} from '../../lib/collection-state'
import type {FieldDefinition} from '../../lib/fields'
import type {Pressure} from '../../lib/visual-language'

/** Height, radius, padding and type of every quick filter of a toolbar: pill, chip and toggle alike. */
export const QUICK_FILTER_FORM =
  'inline-flex h-6.5 shrink-0 items-center gap-1.5 rounded-md border px-2.5 caption font-medium whitespace-nowrap pointer-coarse:min-h-tap'

/** A quick filter that carries no condition. */
export const QUICK_FILTER_IDLE = 'border-border bg-card text-muted-foreground state-hover hover:text-foreground'

/** A quick filter that carries a condition: the tint of a pressed chip. */
export const QUICK_FILTER_ACTIVE = 'state-tinted tint-primary'

/** The colour of a level of the pressure scale for a pressed chip, which draws its tint with `state-tinted`; the variant lets it win over the chip's own tone. */
export const QUICK_FILTER_PRESSED: Record<Pressure, string> = {
  1: 'aria-pressed:tint-pressure-1',
  2: 'aria-pressed:tint-pressure-2',
  3: 'aria-pressed:tint-pressure-3',
  4: 'aria-pressed:tint-pressure-4',
}

/** The mark of a chip of a level of the pressure scale: an icon in the level's colour. */
export const QUICK_FILTER_PRESSURE_ICON: Record<Pressure, string> = {
  1: 'text-pressure-1',
  2: 'text-pressure-2',
  3: 'text-pressure-3',
  4: 'text-pressure-4',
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
