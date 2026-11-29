// What a group key stands for: the value a row takes when it is moved into
// the group, the keys a field can group by without any row, and the order of
// a group that has no row to read its value from.

import {AGE_GROUP_KEYS, DUE_GROUP_KEYS, NO_GROUP_KEY, compareSortValues, getSortValue, type SortValue} from '../../lib/collection-rows'
import {dateGroupByOf, getFieldValue, type FieldDefinition} from '../../lib/fields'

/**
 * The value of the field a row of the group `key` holds, or `null` when the key is no single value of the field:
 * a week, a month or a `due` group of a date, a day of a `datetime`, a list of a `multiSelect`, rich text, files,
 * a range. The group without a value stands for an empty value. A reference or person is the record the field's
 * `options` or one of `rows` holds under that id.
 */
export function groupKeyValue<Row>(field: FieldDefinition<Row>, key: string, rows: readonly Row[] = []): {value: unknown} | null {
  if (key === NO_GROUP_KEY) return {value: null}
  switch (field.type) {
    case 'select':
      return field.options.some(option => option.value === key) ? {value: key} : null
    case 'boolean':
      return key === 'true' ? {value: true} : key === 'false' ? {value: false} : null
    case 'reference':
    case 'person': {
      const known = field.options?.find(option => option.id === key)
      if (known !== undefined) return {value: known}
      for (const row of rows) {
        const value = getFieldValue(field, row) as {id?: unknown} | null | undefined
        if (value != null && value.id === key) return {value}
      }
      return null
    }
    case 'text':
      return {value: key}
    case 'number':
    case 'currency':
    case 'percent':
    case 'duration': {
      const number = Number(key)
      return Number.isFinite(number) ? {value: number} : null
    }
    case 'date':
      return dateGroupByOf(field) === 'day' ? {value: key} : null
    case 'month':
    case 'time':
      return {value: key}
    default:
      return null
  }
}

/**
 * Every group key the field can form without looking at rows: the options of a `select`, `true` and `false`, the
 * `options` of a reference or person, the `due` and `age` groups of a date; empty for any other field.
 */
export function groupKeysOf<Row>(field: FieldDefinition<Row>): string[] {
  switch (field.type) {
    case 'select':
      return field.options.map(option => option.value)
    case 'boolean':
      return ['false', 'true']
    case 'reference':
    case 'person':
      return (field.options ?? []).map(option => option.id)
    case 'date':
    case 'datetime':
      switch (dateGroupByOf(field)) {
        case 'due':
          return [...DUE_GROUP_KEYS]
        case 'age':
          return [...AGE_GROUP_KEYS]
        default:
          return []
      }
    default:
      return []
  }
}

/**
 * Compares two groups of `field` as `groupRows` of `lib/collection-rows` orders them, so that a group without rows
 * takes the place it would have with rows: the group without a value where the field's `noValueGroup` puts it, the
 * `due` and `age` groups in the order of time, week, month and day keys as text, every other key by the sort value of its
 * value. `sortValueOf` reads that value of one group.
 */
export function compareGroupKeys<Row>(
  field: FieldDefinition<Row>,
  a: string,
  b: string,
  sortValueOf: (key: string) => SortValue,
  collator: Intl.Collator,
  direction: 'asc' | 'desc',
): number {
  const noValueSign = field.noValueGroup === 'first' ? -1 : 1
  if (a === NO_GROUP_KEY || b === NO_GROUP_KEY) return a === b ? 0 : a === NO_GROUP_KEY ? noValueSign : -noValueSign
  const sign = direction === 'desc' ? -1 : 1
  const groupBy = dateGroupByOf(field)
  if (groupBy === 'due') {
    const index = (key: string) => DUE_GROUP_KEYS.indexOf(key as (typeof DUE_GROUP_KEYS)[number])
    return sign * (index(a) - index(b))
  }
  if (groupBy === 'age') {
    const index = (key: string) => AGE_GROUP_KEYS.indexOf(key as (typeof AGE_GROUP_KEYS)[number])
    return sign * (index(a) - index(b))
  }
  if (groupBy === 'week' || groupBy === 'month' || field.type === 'datetime') return sign * (a < b ? -1 : a > b ? 1 : 0)
  return sign * compareSortValues(sortValueOf(a), sortValueOf(b), collator)
}

/** The sort value of the group `key` from its value, for a group that has no row. */
export function groupKeySortValue<Row>(field: FieldDefinition<Row>, key: string): SortValue {
  const known = groupKeyValue(field, key)
  return known === null ? undefined : getSortValue(field, known.value)
}
