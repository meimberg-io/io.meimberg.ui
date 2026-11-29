// @vitest-environment node
// The field type `datetime` through every pure function that handles a type: format, filter, search, sort, group,
// describe, address and the `now` action. Every test names its zones, so none depends on the zone of the runner.
import {describe, expect, it} from 'vitest'
import {
  applyFilters,
  applySearch,
  defaultFilterOperatorLabels,
  describeFilter,
  FILTER_OPERATORS,
  formatFieldText,
  formatGroupLabel,
  getGroupKey,
  groupRows,
  isFilterValid,
  orderRows,
  parseCollection,
  resolveFilterTokens,
  serializeCollection,
  sortRows,
} from './collection'
import type {CollectionSnapshot, CollectionView, FilterCondition} from './collection'
import {DEFAULT_COLLECTION_STATE} from './collection'
import {dayStartInstant} from './datetime'
import {defineFields, getFieldTone, isGroupableField} from './fields'
import {fieldActionPresetValue, isFieldActionPresetAvailable} from './form'

interface Meeting {
  id: string
  title: string
  starts: string | null
  /** The same instant, shown in New York. */
  startsNy: string | null
}

const fields = defineFields<Meeting>([
  {id: 'title', label: 'Title', type: 'text', primary: true},
  {id: 'starts', label: 'Starts', type: 'datetime', tone: value => (value < '2026-05-20T12:00:00Z' ? 'warning' : undefined)},
  {id: 'startsNy', label: 'Starts (NY)', type: 'datetime', timeZone: 'America/New_York'},
  {id: 'week', label: 'Week', type: 'datetime', groupBy: 'week', value: row => row.starts},
  {id: 'month', label: 'Month', type: 'datetime', groupBy: 'month', value: row => row.starts},
])

const field = (id: string) => fields.find(candidate => candidate.id === id)!

function meeting(id: string, starts: string | null): Meeting {
  return {id, title: id, starts, startsNy: starts}
}

// 20 May 2026 in Berlin runs from 2026-05-19T22:00Z to 2026-05-20T22:00Z.
const rows = [
  meeting('late-19th', '2026-05-19T21:30:00Z'), // 23:30 on the 19th in Berlin, 17:30 on the 19th in New York
  meeting('early-20th', '2026-05-19T22:30:00Z'), // 00:30 on the 20th in Berlin, 18:30 on the 19th in New York
  meeting('noon-20th', '2026-05-20T12:00:00+02:00'), // 12:00 on the 20th in Berlin, written with an offset
  meeting('late-20th', '2026-05-20T21:59:00Z'), // 23:59 on the 20th in Berlin
  meeting('early-21st', '2026-05-20T22:00:00Z'), // 00:00 on the 21st in Berlin, 18:00 on the 20th in New York
  meeting('june', '2026-06-02T08:00:00Z'),
  meeting('none', null),
]

const ids = (list: readonly Meeting[]) => list.map(row => row.id)
const BERLIN = {timeZone: 'Europe/Berlin'}

describe('datetime: format', () => {
  it('shows date and time in the user zone, or in the zone of the field', () => {
    expect(formatFieldText(field('starts'), '2026-05-19T22:30:00Z', {locale: 'de-DE', timeZone: 'Europe/Berlin'})).toBe('20.05.2026, 00:30')
    expect(formatFieldText(field('starts'), '2026-05-19T22:30:00Z', {locale: 'de-DE', timeZone: 'UTC'})).toBe('19.05.2026, 22:30')
    expect(formatFieldText(field('startsNy'), '2026-05-19T22:30:00Z', {locale: 'en-US', timeZone: 'Europe/Berlin'})).toBe('05/19/2026, 06:30 PM')
  })

  it('shows a Date as its instant and text that is no instant as it is', () => {
    expect(formatFieldText(field('starts'), new Date(Date.UTC(2026, 4, 20, 8)), {locale: 'de-DE', timeZone: 'UTC'})).toBe('20.05.2026, 08:00')
    expect(formatFieldText(field('starts'), 'tomorrow', {locale: 'de-DE', timeZone: 'UTC'})).toBe('tomorrow')
    expect(formatFieldText(field('starts'), null, {locale: 'de-DE'})).toBe('–')
  })

  it('takes the tone of the field and is groupable by default', () => {
    expect(getFieldTone(field('starts'), '2026-05-19T22:30:00Z', undefined)).toBe('warning')
    expect(getFieldTone(field('starts'), '2026-05-21T08:00:00Z', undefined)).toBeUndefined()
    expect(isGroupableField(field('starts'))).toBe(true)
  })
})

describe('datetime: filter', () => {
  const where = (condition: Omit<FilterCondition, 'field'>, fieldId = 'starts', options = {...BERLIN, today: new Date(2026, 4, 20)}) =>
    ids(applyFilters(rows, fields, [{field: fieldId, ...condition}], options))

  it('offers the operators of a date', () => {
    expect(FILTER_OPERATORS.datetime).toEqual(FILTER_OPERATORS.date)
  })

  it('takes a day as the whole day in the display zone', () => {
    expect(where({operator: 'eq', values: ['2026-05-20']})).toEqual(['early-20th', 'noon-20th', 'late-20th'])
    expect(where({operator: 'eq', values: ['2026-05-20']}, 'startsNy')).toEqual(['noon-20th', 'late-20th', 'early-21st'])
  })

  it('includes the named day with lte and gte, and leaves it out with lt and gt', () => {
    expect(where({operator: 'lte', values: ['2026-05-20']})).toEqual(['late-19th', 'early-20th', 'noon-20th', 'late-20th'])
    expect(where({operator: 'lt', values: ['2026-05-20']})).toEqual(['late-19th'])
    expect(where({operator: 'gte', values: ['2026-05-21']})).toEqual(['early-21st', 'june'])
    expect(where({operator: 'gt', values: ['2026-05-20']})).toEqual(['early-21st', 'june'])
    expect(where({operator: 'between', values: ['2026-05-19', '2026-05-20']})).toEqual(['late-19th', 'early-20th', 'noon-20th', 'late-20th'])
  })

  it('resolves a preset to whole days in the display zone', () => {
    expect(where({operator: 'eq', values: ['@today']})).toEqual(['early-20th', 'noon-20th', 'late-20th'])
    expect(where({operator: 'lte', values: ['@today']})).toEqual(['late-19th', 'early-20th', 'noon-20th', 'late-20th'])
    expect(where({operator: 'eq', values: ['@thisMonth']})).toEqual(['late-19th', 'early-20th', 'noon-20th', 'late-20th', 'early-21st'])
  })

  it('takes the zone of the options for a field without its own, and that of the field before it', () => {
    const inUtc = {timeZone: 'UTC', today: new Date(2026, 4, 20)}
    expect(where({operator: 'eq', values: ['2026-05-20']}, 'starts', inUtc)).toEqual(['noon-20th', 'late-20th', 'early-21st'])
    expect(where({operator: 'eq', values: ['2026-05-20']}, 'startsNy', inUtc)).toEqual(['noon-20th', 'late-20th', 'early-21st'])
  })

  it('finds empty values and validates days and presets as a date does', () => {
    expect(where({operator: 'empty', values: []})).toEqual(['none'])
    expect(isFilterValid({field: 'starts', operator: 'eq', values: ['2026-05-20']}, field('starts'))).toBe(true)
    expect(isFilterValid({field: 'starts', operator: 'between', values: ['@thisWeek']}, field('starts'))).toBe(true)
    expect(isFilterValid({field: 'starts', operator: 'eq', values: ['2026-05-20T10:00:00Z']}, field('starts'))).toBe(false)
    expect(isFilterValid({field: 'starts', operator: 'eq', values: ['@someday']}, field('starts'))).toBe(false)
  })

  it('resolves preset tokens to days for a server, which turns them into instants of the zone', () => {
    const [resolved] = resolveFilterTokens([{field: 'starts', operator: 'eq', values: ['@today']}], {fields, today: new Date(2026, 4, 20)})
    expect(resolved).toEqual({field: 'starts', operator: 'eq', values: ['2026-05-20']})
    expect(dayStartInstant(resolved!.values[0]!, 'Europe/Berlin')).toBe('2026-05-19T22:00:00Z')
  })

  it('searches the value as written and as shown in the display zone', () => {
    const search = (term: string, timeZone = 'Europe/Berlin') => ids(applySearch(rows, fields, term, {locale: 'de-DE', timeZone}))
    expect(search('2026-05-19T22:30')).toEqual(['early-20th'])
    expect(search('20.05.2026, 00:30')).toEqual(['early-20th'])
    expect(search('20.05.2026, 00:30', 'UTC')).toEqual([])
  })
})

describe('datetime: sort and group', () => {
  it('sorts by the instant, whatever offset it is written with, the missing value last', () => {
    const mixed = [meeting('b', '2026-05-20T12:00:00+02:00'), meeting('a', '2026-05-20T09:59:00Z'), meeting('none', null), meeting('c', '2026-05-20T10:01:00Z')]
    expect(ids(sortRows(mixed, fields, [{field: 'starts', direction: 'asc'}], {locale: 'de-DE'}))).toEqual(['a', 'b', 'c', 'none'])
    expect(ids(sortRows(mixed, fields, [{field: 'starts', direction: 'desc'}], {locale: 'de-DE'}))).toEqual(['c', 'b', 'a', 'none'])
  })

  it('groups by the day in the display zone and labels the day', () => {
    const groups = groupRows(rows, fields, 'starts', {locale: 'de-DE', ...BERLIN})
    expect(groups.map(group => [group.key, group.label, ids(group.rows)])).toEqual([
      ['2026-05-19', '19.05.2026', ['late-19th']],
      ['2026-05-20', '20.05.2026', ['early-20th', 'noon-20th', 'late-20th']],
      ['2026-05-21', '21.05.2026', ['early-21st']],
      ['2026-06-02', '02.06.2026', ['june']],
      ['', 'No value', ['none']],
    ])
    expect(groupRows(rows, fields, 'starts', {locale: 'de-DE', ...BERLIN, direction: 'desc'}).map(group => group.key)).toEqual([
      '2026-06-02',
      '2026-05-21',
      '2026-05-20',
      '2026-05-19',
      '',
    ])
  })

  it('groups a field with its own zone by the days of that zone', () => {
    expect(getGroupKey(field('startsNy'), rows[4]!, BERLIN)).toBe('2026-05-20')
    expect(getGroupKey(field('starts'), rows[4]!, BERLIN)).toBe('2026-05-21')
  })

  it('groups by week and month of the day in the display zone', () => {
    // 2026-05-18 is a Monday; 00:30 on 25 May in Berlin is still 24 May in UTC.
    const edge = meeting('monday', '2026-05-24T22:30:00Z')
    expect(getGroupKey(field('week'), edge, {...BERLIN, weekStartsOn: 1})).toBe('2026-05-25')
    expect(getGroupKey(field('week'), edge, {timeZone: 'UTC', weekStartsOn: 1})).toBe('2026-05-18')
    expect(getGroupKey(field('month'), meeting('may', '2026-05-31T22:30:00Z'), BERLIN)).toBe('2026-06')
    expect(getGroupKey(field('month'), meeting('may', '2026-05-31T22:30:00Z'), {timeZone: 'UTC'})).toBe('2026-05')
    expect(formatGroupLabel(field('week'), '2026-05-25', [], {locale: 'de-DE'})).toBe('25.05.2026 – 31.05.2026')
    expect(formatGroupLabel(field('month'), '2026-06', [], {locale: 'de-DE'})).toBe('Juni 2026')
  })

  it('orders a list by a state with the zone of the options', () => {
    const state = {...DEFAULT_COLLECTION_STATE, filters: [{field: 'starts', operator: 'eq' as const, values: ['@today']}], sort: [{field: 'starts', direction: 'desc' as const}]}
    expect(ids(orderRows(rows, fields, state, {locale: 'de-DE', today: new Date(2026, 4, 20), ...BERLIN}))).toEqual(['late-20th', 'noon-20th', 'early-20th'])
  })
})

describe('datetime: describe and address', () => {
  const views: CollectionView[] = [{id: 'all', label: 'All', readonly: true, state: {}}]
  const options = {locale: 'de-DE', labels: defaultFilterOperatorLabels, presetLabels: {today: 'Heute'}}

  it('describes a condition by its days, like a date', () => {
    expect(describeFilter({field: 'starts', operator: 'lte', values: ['2026-05-20']}, field('starts'), options)).toEqual({field: 'Starts', operator: defaultFilterOperatorLabels.onOrBefore, value: '20.05.2026'})
    expect(describeFilter({field: 'starts', operator: 'eq', values: ['@today']}, field('starts'), options).value).toBe('Heute')
  })

  it('carries filter, sort and grouping of a datetime field through the address and back', () => {
    const snapshot: CollectionSnapshot = {
      view: 'all',
      page: 1,
      state: {
        ...DEFAULT_COLLECTION_STATE,
        filters: [
          {field: 'starts', operator: 'between', values: ['2026-05-01', '2026-05-31']},
          {field: 'startsNy', operator: 'lte', values: ['@today']},
        ],
        sort: [{field: 'starts', direction: 'desc'}],
        grouping: 'starts',
      },
    }
    const params = serializeCollection(snapshot, {fields, views})
    expect(params.getAll('f.starts')).toEqual(['between:2026-05-01,2026-05-31'])
    expect(params.getAll('f.startsNy')).toEqual(['lte:@today'])
    const parsed = parseCollection(params, {fields, views})
    expect(parsed.state.filters).toEqual(snapshot.state.filters)
    expect(parsed.state.sort).toEqual(snapshot.state.sort)
    expect(parsed.state.grouping).toBe('starts')
  })

  it('drops a condition with an instant instead of a day from the address', () => {
    const parsed = parseCollection(new URLSearchParams('f.starts=eq:2026-05-20T10:00:00Z'), {fields, views})
    expect(parsed.state.filters).toEqual([])
  })
})

describe('datetime: the action now', () => {
  it('sets the current instant to the minute', () => {
    expect(isFieldActionPresetAvailable('now', field('starts'))).toBe(true)
    expect(fieldActionPresetValue('now', field('starts'), new Date(Date.UTC(2026, 4, 20, 14, 30, 42, 500)))).toBe('2026-05-20T14:30:00Z')
    expect(fieldActionPresetValue('clear', field('starts'), new Date())).toBeNull()
  })
})
