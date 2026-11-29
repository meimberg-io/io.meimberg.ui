import {afterEach, describe, expect, it, vi} from 'vitest'
import {
  aggregateField,
  dateGroupByOf,
  defineFields,
  filterPresentationOf,
  getAggregateTone,
  getFieldReference,
  getFieldTone,
  getFieldValue,
  getThresholdTone,
  hasAggregate,
  isColumnField,
  isFieldEditable,
  isGroupableField,
  isNumericField,
  isSearchableField,
  optionsForContext,
  wrapLinesOf,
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
    expect(isGroupableField({id: 'notes', label: 'Notes', type: 'richText'})).toBe(false)
    expect(isGroupableField({id: 'notes', label: 'Notes', type: 'richText', groupable: true})).toBe(true)
    expect(isGroupableField({id: 'files', label: 'Files', type: 'files'})).toBe(false)
    expect(isGroupableField({id: 'files', label: 'Files', type: 'files', groupable: true})).toBe(false)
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
    const tone = (value: string, row: Order | undefined) => (value < '2026-05-20' && !row?.locked ? 'destructive' : undefined)
    const due: FieldDefinition<Order> = {id: 'due', label: 'Due', type: 'date', tone}
    expect(getFieldTone(due, '2026-05-01', rows[0])).toBe('destructive')
    expect(getFieldTone(due, '2026-05-01', rows[1])).toBeUndefined()
    expect(getFieldTone(due, '2026-06-01', rows[0])).toBeUndefined()
    expect(getFieldTone(due, null, rows[0])).toBeUndefined()
    expect(getFieldTone({id: 'due', label: 'Due', type: 'month', tone}, '2026-04', undefined)).toBe('destructive')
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

  it('reads the number of lines a text field wraps to', () => {
    expect(wrapLinesOf({id: 'title', label: 'Title', type: 'text'})).toBe(1)
    expect(wrapLinesOf({id: 'title', label: 'Title', type: 'text', wrap: false})).toBe(1)
    expect(wrapLinesOf({id: 'title', label: 'Title', type: 'text', wrap: true})).toBe(2)
    expect(wrapLinesOf({id: 'title', label: 'Title', type: 'text', wrap: 3})).toBe(3)
    expect(wrapLinesOf({id: 'title', label: 'Title', type: 'text', wrap: 2.9})).toBe(2)
    expect(wrapLinesOf({id: 'title', label: 'Title', type: 'text', wrap: 0})).toBe(1)
    expect(wrapLinesOf({id: 'title', label: 'Title', type: 'text', wrap: 99})).toBe(10)
    expect(wrapLinesOf({id: 'title', label: 'Title', type: 'text', wrap: Number.NaN})).toBe(1)
    expect(wrapLinesOf({id: 'due', label: 'Due', type: 'date'})).toBe(1)
    expect(wrapLinesOf({id: 'notes', label: 'Notes', type: 'richText'})).toBe(1)
    expect(wrapLinesOf({id: 'notes', label: 'Notes', type: 'richText', wrap: true})).toBe(2)
    expect(wrapLinesOf({id: 'notes', label: 'Notes', type: 'richText', wrap: 4})).toBe(4)
  })

  it('reads how a pinned filter of a field stands in the toolbar', () => {
    expect(filterPresentationOf({id: 'status', label: 'Status', type: 'select', options: []})).toBe('menu')
    expect(filterPresentationOf({id: 'status', label: 'Status', type: 'select', options: [], filterAs: 'chips'})).toBe('chips')
    expect(filterPresentationOf({id: 'owner', label: 'Owner', type: 'person', filterAs: 'chips'})).toBe('chips')
    expect(filterPresentationOf({id: 'done', label: 'Done', type: 'boolean', filterAs: 'chips'})).toBe('chips')
    // A yes/no field is one toggle unless it asks for a yes and a no chip.
    expect(filterPresentationOf({id: 'done', label: 'Done', type: 'boolean'})).toBe('toggle')
    expect(filterPresentationOf({id: 'done', label: 'Done', type: 'boolean', filterAs: 'toggle'})).toBe('toggle')
    expect(filterPresentationOf({id: 'due', label: 'Due', type: 'date', filterAs: 'chips'})).toBe('chips')
    // Only a `date` field has chips among the date types.
    expect(filterPresentationOf({id: 'month', label: 'Month', type: 'month', filterAs: 'chips'})).toBe('menu')
    expect(filterPresentationOf({id: 'title', label: 'Title', type: 'text'})).toBe('menu')
  })

  it('shows a priority and a due date as chips unless they declare otherwise', () => {
    expect(filterPresentationOf({id: 'priority', label: 'Priority', type: 'select', role: 'priority', options: []})).toBe('chips')
    expect(filterPresentationOf({id: 'priority', label: 'Priority', type: 'select', role: 'priority', options: [], filterAs: 'menu'})).toBe('menu')
    expect(filterPresentationOf({id: 'due', label: 'Due', type: 'date', role: 'due'})).toBe('chips')
    // A context is a choice of one in a menu.
    expect(filterPresentationOf({id: 'context', label: 'Context', type: 'select', role: 'context', options: []})).toBe('menu')
  })

  it('reads the one record of a reference value and nothing else', () => {
    const ada = {id: 'u1', label: 'Ada'}
    expect(getFieldReference(ada)).toBe(ada)
    expect(getFieldReference([ada])).toBeNull()
    expect(getFieldReference('u1')).toBeNull()
    expect(getFieldReference({label: 'No id'})).toBeNull()
    expect(getFieldReference(null)).toBeNull()
  })

  it('searches a field as it filters it unless the field says otherwise, and never a yes/no field', () => {
    expect(isSearchableField({id: 'a', label: 'A', type: 'text'})).toBe(true)
    expect(isSearchableField({id: 'a', label: 'A', type: 'text', filterable: false})).toBe(false)
    expect(isSearchableField({id: 'a', label: 'A', type: 'text', filterable: false, searchable: true})).toBe(true)
    expect(isSearchableField({id: 'a', label: 'A', type: 'text', searchable: false})).toBe(false)
    expect(isSearchableField({id: 'a', label: 'A', type: 'boolean', searchable: true})).toBe(false)
  })

  it('aggregates the rows of a list it may not change', () => {
    const frozen: readonly Order[] = Object.freeze([...rows])
    expect(aggregateField(fields[1] as Extract<FieldDefinition<Order>, {type: 'duration'}>, frozen)).toBe(120)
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

describe('optionsForContext', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })
  const options = [{value: 'a', label: 'A'}, {value: 'b', label: 'B'}]

  it('gives what `optionsFor` returns for the context, else the options', () => {
    const narrowed = {id: 'list', label: 'List', type: 'select', options, optionsFor: () => [options[1]!]} as const
    expect(optionsForContext(narrowed, {area: ['x']})).toEqual([options[1]])
    expect(optionsForContext({id: 'list', label: 'List', type: 'select', options}, {})).toEqual(options)
    expect(optionsForContext({id: 'title', label: 'Title', type: 'text'}, {})).toEqual([])
  })

  it('reports a value that is not among the options once, outside production', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const stray = {id: 'stray', label: 'Stray', type: 'select', options, optionsFor: () => [{value: 'z', label: 'Z'}]} as const
    optionsForContext(stray, {})
    optionsForContext(stray, {})
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]![0]).toContain('"stray"')
    expect(warn.mock.calls[0]![0]).toContain('"z"')
  })

  it('stays silent in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    optionsForContext({id: 'quiet', label: 'Quiet', type: 'multiSelect', options, optionsFor: () => [{value: 'z', label: 'Z'}]}, {})
    expect(warn).not.toHaveBeenCalled()
  })
})
