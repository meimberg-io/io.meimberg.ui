// @vitest-environment node
import {describe, expect, it, vi} from 'vitest'
import {applyFilters, applySearch, isFilterValid, ME_TOKEN, resolveFilterTokens} from './collection'
import type {FilterCondition, FilterOperator} from './collection'
import {defineFields} from './fields'
import type {FieldDateRange, FieldReference} from './fields'

interface Task {
  id: string
  title: string | null
  status: string | null
  tags: string[]
  owner: FieldReference | null
  due: string | null
  month: string | null
  start: string | null
  period: FieldDateRange
  estimate: number | null
  billable: boolean | null
  note: string
}

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text', primary: true},
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    options: [
      {value: 'new', label: 'New'},
      {value: 'active', label: 'In progress'},
      {value: 'done', label: 'Done'},
    ],
  },
  {id: 'tags', label: 'Tags', type: 'multiSelect', options: [{value: 'hw', label: 'Hardware'}, {value: 'sw', label: 'Software'}]},
  {id: 'owner', label: 'Owner', type: 'person'},
  {id: 'due', label: 'Due', type: 'date'},
  {id: 'month', label: 'Month', type: 'month'},
  {id: 'start', label: 'Start', type: 'time'},
  {id: 'period', label: 'Period', type: 'dateRange'},
  {id: 'estimate', label: 'Estimate', type: 'duration'},
  {id: 'billable', label: 'Billable', type: 'boolean'},
  {id: 'note', label: 'Note', type: 'text', filterable: false},
  {id: 'shout', label: 'Shout', type: 'text', value: row => row.title?.toUpperCase() ?? null, filterable: false},
])

const ada: FieldReference = {id: 'u1', label: 'Ada Example'}
const ben: FieldReference = {id: 'u2', label: 'Ben Sample'}
const NO_PERIOD: FieldDateRange = {from: null, to: null}

const rows: Task[] = [
  {id: '1', title: 'Replace printer toner', status: 'new', tags: ['hw'], owner: ada, due: '2026-05-18', month: '2026-05', start: '08:00', period: {from: '2026-05-01', to: '2026-05-31'}, estimate: 30, billable: true, note: 'internal remark'},
  {id: '2', title: 'Update Router firmware', status: 'active', tags: ['hw', 'sw'], owner: ben, due: '2026-05-20', month: '2026-06', start: '09:30', period: {from: '2026-06-01', to: null}, estimate: 90, billable: false, note: ''},
  {id: '3', title: 'Renew licence', status: 'done', tags: ['sw'], owner: ada, due: '2026-04-30', month: '2026-04', start: '14:00', period: NO_PERIOD, estimate: 60, billable: null, note: ''},
  {id: '4', title: '', status: null, tags: [], owner: null, due: null, month: null, start: null, period: NO_PERIOD, estimate: null, billable: null, note: ''},
  {id: '5', title: null, status: 'active', tags: ['sw'], owner: ben, due: '2026-06-02T08:00:00Z', month: '2026-06', start: '09:30:15', period: NO_PERIOD, estimate: 0, billable: true, note: ''},
]

// Wednesday.
const today = new Date(2026, 4, 20)
const condition = (field: string, operator: FilterOperator, ...values: string[]): FilterCondition => ({field, operator, values})
const ids = (filters: FilterCondition[], options: Parameters<typeof applyFilters>[3] = {today}) =>
  applyFilters(rows, fields, filters, options).map(row => row.id)

describe('applyFilters', () => {
  it('returns the rows as given without conditions', () => {
    expect(applyFilters(rows, fields, [])).toBe(rows)
  })

  it('needs every condition to hold', () => {
    expect(ids([condition('status', 'in', 'new', 'active'), condition('tags', 'in', 'sw')])).toEqual(['2', '5'])
  })

  describe('text', () => {
    it.each<[FilterOperator, string, string[]]>([
      ['contains', 'ROUTER', ['2']],
      ['contains', 're', ['1', '2', '3']],
      ['notContains', 're', ['4', '5']],
      ['eq', 'renew LICENCE', ['3']],
      ['eq', 'renew', []],
      ['contains', '', ['1', '2', '3', '4', '5']],
    ])('%s %j', (operator, value, expected) => {
      expect(ids([condition('title', operator, value)])).toEqual(expected)
    })
  })

  describe('numbers', () => {
    it.each<[FilterOperator, string[], string[]]>([
      ['eq', ['60'], ['3']],
      ['neq', ['60'], ['1', '2', '4', '5']],
      ['gt', ['30'], ['2', '3']],
      ['gte', ['30'], ['1', '2', '3']],
      ['lt', ['30'], ['5']],
      ['lte', ['30'], ['1', '5']],
      ['between', ['30', '60'], ['1', '3']],
      ['between', ['60', '30'], []],
    ])('%s %j', (operator, values, expected) => {
      expect(ids([condition('estimate', operator, ...values)])).toEqual(expected)
    })
  })

  describe('dates', () => {
    it.each<[FilterOperator, string[], string[]]>([
      ['eq', ['2026-05-20'], ['2']],
      ['lt', ['2026-05-20'], ['1', '3']],
      ['gt', ['2026-05-20'], ['5']],
      ['between', ['2026-05-18', '2026-05-20'], ['1', '2']],
      ['between', ['2026-04-30', '2026-06-02'], ['1', '2', '3', '5']],
      ['eq', ['@thisWeek'], ['1', '2']],
      ['eq', ['@today'], ['2']],
      ['between', ['@lastMonth'], ['3']],
      ['lt', ['@thisWeek'], ['3']],
      ['gt', ['@thisWeek'], ['5']],
      ['between', ['@lastMonth', '@today'], ['1', '2', '3']],
      ['between', ['2026-05-19', '@thisWeek'], ['2']],
      // `lte` and `gte` include the day they name; a preset counts up to its last and from its first day.
      ['lte', ['2026-05-20'], ['1', '2', '3']],
      ['gte', ['2026-05-20'], ['2', '5']],
      ['lte', ['@today'], ['1', '2', '3']],
      ['lte', ['@lastMonth'], ['3']],
      ['lte', ['@thisWeek'], ['1', '2', '3']],
      ['gte', ['@thisWeek'], ['1', '2', '5']],
      ['eq', ['@nextWeek'], []],
      ['lte', ['@nextWeek'], ['1', '2', '3']],
      ['gt', ['@nextWeek'], ['5']],
    ])('%s %j', (operator, values, expected) => {
      expect(ids([condition('due', operator, ...values)])).toEqual(expected)
    })

    it('resolves a week preset with the given week start', () => {
      const sunday = new Date(2026, 4, 17)
      expect(ids([condition('due', 'eq', '@thisWeek')], {today: sunday, weekStartsOn: 1})).toEqual([])
      expect(ids([condition('due', 'eq', '@thisWeek')], {today: sunday, weekStartsOn: 0})).toEqual(['1', '2'])
    })

    it('ignores a condition with an unknown preset', () => {
      expect(ids([condition('due', 'eq', '@nextDecade'), condition('status', 'in', 'done')])).toEqual(['3'])
    })

    it('resolves a preset against now without a reference day', () => {
      vi.useFakeTimers()
      try {
        vi.setSystemTime(new Date(2026, 4, 18, 9))
        expect(applyFilters(rows, fields, [condition('due', 'eq', '@today')]).map(row => row.id)).toEqual(['1'])
        vi.setSystemTime(new Date(2026, 4, 20, 23, 59))
        expect(applyFilters(rows, fields, [condition('due', 'eq', '@today')]).map(row => row.id)).toEqual(['2'])
      } finally {
        vi.useRealTimers()
      }
    })

    it.each<[string, FilterOperator, string[], string[]]>([
      ['month', 'eq', ['2026-06'], ['2', '5']],
      ['month', 'lt', ['2026-05'], ['3']],
      ['month', 'gt', ['2026-05'], ['2', '5']],
      ['month', 'between', ['2026-04', '2026-05'], ['1', '3']],
      ['start', 'eq', ['09:30'], ['2', '5']],
      ['start', 'lt', ['09:30'], ['1']],
      ['start', 'gt', ['09:30'], ['3']],
      ['start', 'between', ['08:00', '09:30'], ['1', '2', '5']],
      ['month', 'lte', ['2026-05'], ['1', '3']],
      ['month', 'gte', ['2026-06'], ['2', '5']],
      ['start', 'lte', ['09:30'], ['1', '2', '5']],
      ['start', 'gte', ['09:30'], ['2', '3', '5']],
    ])('%s %s %j', (field, operator, values, expected) => {
      expect(ids([condition(field, operator, ...values)])).toEqual(expected)
    })
  })

  describe('choices', () => {
    it.each<[string, FilterOperator, string[], string[]]>([
      ['status', 'in', ['new', 'done'], ['1', '3']],
      ['status', 'notIn', ['new', 'done'], ['2', '4', '5']],
      ['status', 'in', ['retired'], []],
      ['tags', 'in', ['hw'], ['1', '2']],
      ['tags', 'in', ['hw', 'sw'], ['1', '2', '3', '5']],
      ['tags', 'notIn', ['hw'], ['3', '4', '5']],
      ['owner', 'in', ['u1'], ['1', '3']],
      ['owner', 'notIn', ['u1'], ['2', '4', '5']],
      ['owner', 'in', ['Ada Example'], []],
    ])('%s %s %j', (field, operator, values, expected) => {
      expect(ids([condition(field, operator, ...values)])).toEqual(expected)
    })

    it('reads one record per value: a list of records is no value of a reference field', () => {
      const teams = defineFields<{id: string; members: FieldReference[]}>([{id: 'members', label: 'Members', type: 'person'}])
      const data = [{id: 'a', members: [ada, ben]}, {id: 'b', members: [ben]}, {id: 'c', members: []}]
      expect(applyFilters(data, teams, [condition('members', 'in', 'u1')]).map(row => row.id)).toEqual([])
      expect(applySearch(data, teams, 'ada', {locale: 'en-US'})).toEqual([])
    })
  })

  describe('the current user', () => {
    it('resolves the token on a person field to the id in `me`', () => {
      expect(ids([condition('owner', 'in', ME_TOKEN)], {today, me: 'u1'})).toEqual(['1', '3'])
      expect(ids([condition('owner', 'notIn', ME_TOKEN)], {today, me: 'u1'})).toEqual(['2', '4', '5'])
      expect(ids([condition('owner', 'in', ME_TOKEN, 'u2')], {today, me: 'u1'})).toEqual(['1', '2', '3', '5'])
    })

    it('names nobody without a current user', () => {
      expect(ids([condition('owner', 'in', ME_TOKEN)])).toEqual([])
      expect(ids([condition('owner', 'notIn', ME_TOKEN)])).toEqual(['1', '2', '3', '4', '5'])
      expect(ids([condition('owner', 'in', ME_TOKEN, 'u2')])).toEqual(['2', '5'])
    })

    it('is a plain value on a field that holds no reference', () => {
      expect(ids([condition('status', 'in', ME_TOKEN)], {today, me: 'new'})).toEqual([])
    })

    it('is a valid value of a person condition', () => {
      const owner = fields.find(field => field.id === 'owner')!
      expect(isFilterValid(condition('owner', 'in', ME_TOKEN), owner)).toBe(true)
      expect(isFilterValid(condition('owner', 'notIn', ME_TOKEN, 'u2'), owner)).toBe(true)
    })
  })

  it('compares a boolean and counts a missing value as false', () => {
    expect(ids([condition('billable', 'is', 'true')])).toEqual(['1', '5'])
    expect(ids([condition('billable', 'is', 'false')])).toEqual(['2', '3', '4'])
  })

  describe('empty', () => {
    it.each<[string, string[]]>([
      ['title', ['4', '5']],
      ['status', ['4']],
      ['tags', ['4']],
      ['owner', ['4']],
      ['due', ['4']],
      ['estimate', ['4']],
      ['period', ['3', '4', '5']],
    ])('%s', (field, expected) => {
      expect(ids([condition(field, 'empty')])).toEqual(expected)
      expect(ids([condition(field, 'notEmpty')])).toEqual(rows.map(row => row.id).filter(id => !expected.includes(id)))
    })
  })

  it('reads the value through the accessor of the field', () => {
    const upper = defineFields<Task>([{id: 'shout', label: 'Shout', type: 'text', value: row => row.title?.toUpperCase() ?? null}])
    expect(applyFilters(rows, upper, [condition('shout', 'eq', 'RENEW LICENCE')]).map(row => row.id)).toEqual(['3'])
  })

  it.each<[string, FilterCondition]>([
    ['an unknown field', condition('gone', 'in', 'x')],
    ['a field that is not filterable', condition('note', 'contains', 'internal')],
    ['an operator the type does not offer', condition('status', 'contains', 'new')],
    ['a comparison on a date range', condition('period', 'eq', '2026-05-01')],
    ['malformed values', condition('estimate', 'gt', 'much')],
    ['a set without values', condition('status', 'in')],
  ])('ignores a condition with %s', (_, ignored) => {
    expect(ids([ignored])).toEqual(rows.map(row => row.id))
    expect(ids([ignored, condition('status', 'in', 'done')])).toEqual(['3'])
  })
})

describe('resolveFilterTokens', () => {
  const options = {me: 'u1', today, weekStartsOn: 1 as const}

  it('replaces the user token by the id', () => {
    expect(resolveFilterTokens([condition('owner', 'in', ME_TOKEN)], options)).toEqual([condition('owner', 'in', 'u1')])
    expect(resolveFilterTokens([condition('owner', 'notIn', 'u1', ME_TOKEN, 'u2')], options)).toEqual([condition('owner', 'notIn', 'u1', 'u2')])
  })

  it('replaces a preset by its days with the meaning the filter has', () => {
    expect(resolveFilterTokens([condition('due', 'eq', '@thisWeek')], options)).toEqual([condition('due', 'between', '2026-05-18', '2026-05-24')])
    expect(resolveFilterTokens([condition('due', 'between', '@thisWeek')], options)).toEqual([condition('due', 'between', '2026-05-18', '2026-05-24')])
    expect(resolveFilterTokens([condition('due', 'eq', '@today')], options)).toEqual([condition('due', 'eq', '2026-05-20')])
    expect(resolveFilterTokens([condition('due', 'lt', '@thisWeek')], options)).toEqual([condition('due', 'lt', '2026-05-18')])
    expect(resolveFilterTokens([condition('due', 'gt', '@thisWeek')], options)).toEqual([condition('due', 'gt', '2026-05-24')])
    expect(resolveFilterTokens([condition('due', 'lte', '@thisWeek')], options)).toEqual([condition('due', 'lte', '2026-05-24')])
    expect(resolveFilterTokens([condition('due', 'gte', '@thisWeek')], options)).toEqual([condition('due', 'gte', '2026-05-18')])
    expect(resolveFilterTokens([condition('due', 'lte', '@today')], options)).toEqual([condition('due', 'lte', '2026-05-20')])
    expect(resolveFilterTokens([condition('due', 'between', '2026-05-01', '@today')], options)).toEqual([condition('due', 'between', '2026-05-01', '2026-05-20')])
    expect(resolveFilterTokens([condition('due', 'eq', '@thisWeek')], {...options, weekStartsOn: 0})).toEqual([condition('due', 'between', '2026-05-17', '2026-05-23')])
  })

  it('selects the same rows as the filter with its tokens', () => {
    const cases = [
      [condition('owner', 'in', ME_TOKEN)],
      [condition('owner', 'notIn', ME_TOKEN)],
      [condition('due', 'eq', '@thisWeek')],
      [condition('due', 'lt', '@thisWeek'), condition('owner', 'in', ME_TOKEN, 'u2')],
      [condition('due', 'gt', '@lastMonth')],
      [condition('due', 'lte', '@today')],
      [condition('due', 'gte', '@nextWeek')],
      [condition('due', 'between', '@lastMonth', '@today')],
    ]
    for (const filters of cases) {
      const resolved = resolveFilterTokens(filters, {...options, fields})
      expect(JSON.stringify(resolved), JSON.stringify(filters)).not.toContain('@')
      expect(applyFilters(rows, fields, resolved).map(row => row.id), JSON.stringify(filters)).toEqual(ids(filters, options))
    }
  })

  it('returns a condition as it is without a token, without a user or for an unknown preset', () => {
    const plain = [condition('status', 'in', 'new'), condition('due', 'eq', '2026-05-20'), condition('estimate', 'gt', '30'), condition('owner', 'empty')]
    const resolved = resolveFilterTokens(plain, options)
    expect(resolved).toEqual(plain)
    expect(resolved[0]).toBe(plain[0])
    expect(resolveFilterTokens([condition('owner', 'in', ME_TOKEN)], {today})).toEqual([condition('owner', 'in', ME_TOKEN)])
    expect(resolveFilterTokens([condition('due', 'eq', '@someday')], options)).toEqual([condition('due', 'eq', '@someday')])
  })

  it('reads the tokens by field type when it knows the fields', () => {
    const filters = [condition('status', 'in', ME_TOKEN), condition('title', 'eq', '@today')]
    expect(resolveFilterTokens(filters, {...options, fields})).toEqual(filters)
    expect(resolveFilterTokens(filters, options)).toEqual([condition('status', 'in', 'u1'), condition('title', 'eq', '2026-05-20')])
  })
})

describe('applySearch', () => {
  const found = (search: string, locale = 'en-US') => applySearch(rows, fields, search, {locale}).map(row => row.id)

  it('returns the rows as given for an empty search', () => {
    expect(applySearch(rows, fields, '', {locale: 'en-US'})).toBe(rows)
    expect(applySearch(rows, fields, '  \n ', {locale: 'en-US'})).toBe(rows)
  })

  it('finds text without regard to case', () => {
    expect(found('PRINTER')).toEqual(['1'])
    expect(found('re')).toEqual(['1', '2', '3', '5'])
  })

  it('needs every term, each in any field', () => {
    expect(found('router ben')).toEqual(['2'])
    expect(found('  ada   licence ')).toEqual(['3'])
    expect(found('router ada')).toEqual([])
  })

  it('looks at option labels, not option values', () => {
    expect(found('progress')).toEqual(['2', '5'])
    expect(found('hardware')).toEqual(['1', '2'])
    expect(found('hw')).toEqual([])
  })

  it('looks at the labels of references', () => {
    expect(found('sample')).toEqual(['2', '5'])
    expect(found('u1')).toEqual([])
  })

  it('looks at numbers and dates in their value form', () => {
    expect(found('90')).toEqual(['2'])
    expect(found('2026-04')).toEqual(['3'])
    expect(found('14:00')).toEqual(['3'])
    expect(found('2026-05-31')).toEqual(['1'])
  })

  it('looks at numbers and dates as the table shows them in the locale', () => {
    expect(found('18.05.2026', 'de-DE')).toEqual(['1'])
    expect(found('05/18/2026', 'en-US')).toEqual(['1'])
    expect(found('18.05.2026', 'en-US')).toEqual([])
    // The duration of 90 minutes reads 1:30, the end of the period 31.05.2026.
    expect(found('1:30', 'de-DE')).toEqual(['2'])
    expect(found('31.05.2026', 'de-DE')).toEqual(['1'])
    const priced = defineFields<{id: string; cost: number}>([{id: 'cost', label: 'Cost', type: 'currency', currency: 'EUR'}])
    const data = [{id: 'a', cost: 1234.5}, {id: 'b', cost: 80}]
    const byCost = (search: string) => applySearch(data, priced, search, {locale: 'de-DE'}).map(row => row.id)
    expect(byCost('1.234,50')).toEqual(['a'])
    expect(byCost('1234.5')).toEqual(['a'])
    expect(byCost('80,00 €')).toEqual(['b'])
  })

  it('does not match a term across two fields', () => {
    expect(found('tonernew')).toEqual([])
    expect(found('toner\nnew')).toEqual(['1'])
  })

  it('skips fields that are not filterable and booleans', () => {
    expect(found('internal')).toEqual([])
    expect(found('true')).toEqual([])
  })

  it('follows `searchable` where a field sets it, whatever `filterable` says', () => {
    const notes = defineFields<{id: string; title: string; remark: string; code: string}>([
      {id: 'title', label: 'Title', type: 'text'},
      {id: 'remark', label: 'Remark', type: 'text', filterable: false, searchable: true},
      {id: 'code', label: 'Code', type: 'text', searchable: false},
    ])
    const data = [{id: 'a', title: 'Toner', remark: 'internal', code: 'X-17'}]
    const hits = (search: string) => applySearch(data, notes, search, {locale: 'en-US'}).length
    expect(hits('toner')).toBe(1)
    expect(hits('internal')).toBe(1)
    expect(hits('x-17')).toBe(0)
    // The field stays filterable although the search leaves it out.
    expect(applyFilters(data, notes, [condition('code', 'contains', 'x-17')])).toHaveLength(1)
  })

  it('folds case in the given locale', () => {
    const names = defineFields<{id: string; name: string}>([{id: 'name', label: 'Name', type: 'text'}])
    const data = [{id: 'a', name: 'ISTANBUL'}]
    expect(applySearch(data, names, 'istanbul', {locale: 'en-US'})).toHaveLength(1)
    expect(applySearch(data, names, 'ıstanbul', {locale: 'tr-TR'})).toHaveLength(1)
  })
})

describe('the types of S-04', () => {
  interface Report {
    id: string
    notes: string | null
    files: unknown
    tags: string[]
  }
  const reportFields = defineFields<Report>([
    {id: 'notes', label: 'Notes', type: 'richText'},
    {id: 'files', label: 'Files', type: 'files'},
    {
      id: 'tags',
      label: 'Tags',
      type: 'multiSelect',
      options: [{value: 'urgent', label: 'Urgent'}],
      create: label => ({value: label, label}),
      input: 'tags',
    },
  ])
  const offer = {id: 'f1', name: 'Offer-2026.pdf'}
  const photo = {id: 'f2', name: 'Pump photo.jpg'}
  const reports: Report[] = [
    {id: 'a', notes: 'The **pump** leaks at [the valve](https://example.com/valve).', files: [offer, photo], tags: ['urgent', 'night shift']},
    {id: 'b', notes: '# Checked\n\nNothing *found*', files: [], tags: ['night shift']},
    {id: 'c', notes: '---', files: null, tags: []},
    {id: 'd', notes: null, files: [{id: 'x'}], tags: ['urgent']},
  ]
  const matching = (...filters: FilterCondition[]) => applyFilters(reports, reportFields, filters).map(row => row.id)
  const found = (search: string) => applySearch(reports, reportFields, search, {locale: 'en-US'}).map(row => row.id)

  it('filters rich text by its plain text, not by its Markdown', () => {
    expect(matching(condition('notes', 'contains', 'pump leaks'))).toEqual(['a'])
    expect(matching(condition('notes', 'contains', 'the valve'))).toEqual(['a'])
    expect(matching(condition('notes', 'contains', '**'))).toEqual([])
    expect(matching(condition('notes', 'contains', 'example.com'))).toEqual([])
    expect(matching(condition('notes', 'notContains', 'nothing'))).toEqual(['a', 'c', 'd'])
  })

  it('counts rich text without plain text as empty', () => {
    expect(matching(condition('notes', 'empty'))).toEqual(['c', 'd'])
    expect(matching(condition('notes', 'notEmpty'))).toEqual(['a', 'b'])
  })

  it('filters files by whether there are any, and only so', () => {
    expect(matching(condition('files', 'empty'))).toEqual(['b', 'c', 'd'])
    expect(matching(condition('files', 'notEmpty'))).toEqual(['a'])
    expect(isFilterValid(condition('files', 'contains', 'offer'), reportFields[1]!)).toBe(false)
    expect(isFilterValid(condition('files', 'in', 'f1'), reportFields[1]!)).toBe(false)
  })

  it('filters a multi-select with `create` by its values, also by one that is no option', () => {
    expect(matching(condition('tags', 'in', 'night shift'))).toEqual(['a', 'b'])
    expect(matching(condition('tags', 'notIn', 'urgent'))).toEqual(['b', 'c'])
  })

  it('searches the plain text of rich text and the names of files', () => {
    expect(found('pump valve')).toEqual(['a'])
    expect(found('checked')).toEqual(['b'])
    expect(found('**')).toEqual([])
    expect(found('https')).toEqual([])
    expect(found('offer-2026')).toEqual(['a'])
    expect(found('photo.jpg')).toEqual(['a'])
    expect(found('night')).toEqual(['a', 'b'])
  })
})
