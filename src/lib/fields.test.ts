import {describe, expect, it} from 'vitest'
import {
  aggregateField,
  dateGroupByOf,
  defineFields,
  getAggregateTone,
  getFieldTone,
  getFieldValue,
  getThresholdTone,
  hasAggregate,
  isColumnField,
  isFieldEditable,
  isGroupableField,
  isNumericField,
} from './fields'
import type {FieldDefinition} from './fields'

interface Order {
  id: string
  title: string
  hours: number | null
  status: string
  locked: boolean
}

const fields = defineFields<Order>([
  {id: 'title', label: 'Title', type: 'text', primary: true},
  {id: 'hours', label: 'Hours', type: 'duration', aggregate: 'sum', editable: row => !row.locked},
  {id: 'status', label: 'Status', type: 'select', options: [{value: 'open', label: 'Open'}]},
  {id: 'upper', label: 'Upper', type: 'text', value: row => row.title.toUpperCase()},
])

const rows: Order[] = [
  {id: '1', title: 'a', hours: 30, status: 'open', locked: false},
  {id: '2', title: 'b', hours: null, status: 'open', locked: true},
  {id: '3', title: 'c', hours: 90, status: 'open', locked: false},
]

describe('fields', () => {
  it('rejects duplicate ids', () => {
    expect(() => defineFields<Order>([{id: 'a', label: 'A', type: 'text'}, {id: 'a', label: 'B', type: 'text'}])).toThrow('Duplicate field id "a"')
  })

  it('reads a value by id or through the accessor', () => {
    expect(getFieldValue(fields[0], rows[0])).toBe('a')
    expect(getFieldValue(fields[3], rows[0])).toBe('A')
  })

  it('knows numeric and groupable types', () => {
    expect(isNumericField(fields[1])).toBe(true)
    expect(isNumericField(fields[0])).toBe(false)
    expect(isGroupableField(fields[2])).toBe(true)
    expect(isGroupableField(fields[0])).toBe(false)
    expect(isGroupableField({id: 'x', label: 'X', type: 'text', groupable: true})).toBe(true)
  })

  it('resolves editable per row', () => {
    expect(isFieldEditable(fields[1], rows[0])).toBe(true)
    expect(isFieldEditable(fields[1], rows[1])).toBe(false)
    expect(isFieldEditable(fields[0], rows[0])).toBe(false)
  })

  it('aggregates and skips missing values', () => {
    const hours = fields[1]
    if (!isNumericField(hours)) throw new Error('expected a numeric field')
    expect(aggregateField(hours, rows)).toBe(120)
    expect(aggregateField({...hours, aggregate: 'average'}, rows)).toBe(60)
    expect(aggregateField({...hours, aggregate: 'max'}, rows)).toBe(90)
    expect(aggregateField({...hours, aggregate: 'count'}, rows)).toBe(3)
    expect(aggregateField({...hours, aggregate: 'sum'}, [rows[1]])).toBeNull()
    expect(aggregateField({...hours, aggregate: undefined}, rows)).toBeNull()
  })

  it('aggregates with a function of the rows', () => {
    const share: FieldDefinition<Order> = {
      id: 'share',
      label: 'Share',
      type: 'percent',
      aggregate: list => (list.length === 0 ? null : list.filter(row => row.locked).length / list.length),
    }
    if (!isNumericField(share)) throw new Error('expected a numeric field')
    expect(hasAggregate(share)).toBe(true)
    expect(aggregateField(share, rows)).toBeCloseTo(1 / 3)
    expect(aggregateField(share, [])).toBeNull()
    expect(aggregateField({...share, aggregate: () => Number.NaN}, rows)).toBeNull()
    expect(hasAggregate(fields[0])).toBe(false)
    expect(hasAggregate({id: 'plain', label: 'Plain', type: 'number'})).toBe(false)
  })

  it('tones a number by the function of the field before its thresholds', () => {
    const thresholds = [{from: 100, tone: 'destructive' as const}]
    const hours: FieldDefinition<Order> = {
      id: 'hours',
      label: 'Hours',
      type: 'duration',
      aggregate: 'sum',
      thresholds,
      tone: (value, row) => (row === undefined ? (value > 200 ? 'warning' : undefined) : row.locked ? 'info' : undefined),
    }
    expect(getFieldTone(hours, 30, rows[1])).toBe('info')
    expect(getFieldTone(hours, 30, rows[0])).toBeUndefined()
    expect(getFieldTone(hours, 120, rows[0])).toBe('destructive')
    expect(getFieldTone(hours, null, rows[0])).toBeUndefined()
    expect(getFieldTone(hours, Number.NaN, rows[0])).toBeUndefined()
    // An aggregate has no row.
    expect(getAggregateTone(hours, 250)).toBe('warning')
    expect(getAggregateTone(hours, 150)).toBe('destructive')
    expect(getAggregateTone(hours, 50)).toBeUndefined()
    expect(getAggregateTone(hours, null)).toBeUndefined()
    // A count is not in the unit of the field.
    expect(getAggregateTone({...hours, aggregate: 'count'}, 250)).toBeUndefined()
    expect(getAggregateTone(fields[0], 250)).toBeUndefined()
  })

  it('tones a date and a month by the function of the field', () => {
    const due: FieldDefinition<Order> = {id: 'due', label: 'Due', type: 'date', tone: (value, row) => (value < '2026-05-20' && !row?.locked ? 'destructive' : undefined)}
    expect(getFieldTone(due, '2026-05-01', rows[0])).toBe('destructive')
    expect(getFieldTone(due, '2026-05-01', rows[1])).toBeUndefined()
    expect(getFieldTone(due, '2026-06-01', rows[0])).toBeUndefined()
    expect(getFieldTone(due, null, rows[0])).toBeUndefined()
    expect(getFieldTone({...due, type: 'month'}, '2026-04', undefined)).toBe('destructive')
    expect(getFieldTone({id: 'plain', label: 'Plain', type: 'date'}, '2026-05-01', rows[0])).toBeUndefined()
    expect(getFieldTone(fields[0], 'a', rows[0])).toBeUndefined()
  })

  it('knows the fields that never become a column and what a date field groups by', () => {
    expect(isColumnField(fields[0])).toBe(true)
    expect(isColumnField({id: 'bucket', label: 'Bucket', type: 'date', column: false})).toBe(false)
    expect(dateGroupByOf({id: 'due', label: 'Due', type: 'date'})).toBe('day')
    expect(dateGroupByOf({id: 'due', label: 'Due', type: 'date', groupBy: 'due'})).toBe('due')
    expect(dateGroupByOf({id: 'month', label: 'Month', type: 'month'})).toBeNull()
    expect(dateGroupByOf(fields[0])).toBeNull()
  })

  it('picks the first matching threshold', () => {
    const thresholds = [{to: 0.8, tone: 'destructive' as const}, {from: 0.8, to: 1, tone: 'warning' as const}, {from: 1, tone: 'success' as const}]
    expect(getThresholdTone(thresholds, 0.5)).toBe('destructive')
    expect(getThresholdTone(thresholds, 0.8)).toBe('warning')
    expect(getThresholdTone(thresholds, 1.2)).toBe('success')
    expect(getThresholdTone(thresholds, null)).toBeUndefined()
    expect(getThresholdTone(undefined, 1)).toBeUndefined()
  })
})
