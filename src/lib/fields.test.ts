import {describe, expect, it} from 'vitest'
import {aggregateField, defineFields, getFieldValue, getThresholdTone, isFieldEditable, isGroupableField, isNumericField} from './fields'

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

  it('picks the first matching threshold', () => {
    const thresholds = [{to: 0.8, tone: 'destructive' as const}, {from: 0.8, to: 1, tone: 'warning' as const}, {from: 1, tone: 'success' as const}]
    expect(getThresholdTone(thresholds, 0.5)).toBe('destructive')
    expect(getThresholdTone(thresholds, 0.8)).toBe('warning')
    expect(getThresholdTone(thresholds, 1.2)).toBe('success')
    expect(getThresholdTone(thresholds, null)).toBeUndefined()
    expect(getThresholdTone(undefined, 1)).toBeUndefined()
  })
})
