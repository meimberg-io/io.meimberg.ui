// @vitest-environment node
import {describe, expect, it} from 'vitest'
import {
  aggregateRows,
  DUE_GROUP_KEYS,
  formatGroupLabel,
  getGroupKey,
  groupRows,
  NO_GROUP_KEY,
  orderRows,
  pageCountOf,
  pageRows,
  sortRows,
} from './collection'
import {defineFields, isGroupableField} from './fields'
import type {FieldReference} from './fields'

interface Task {
  id: string
  title: string
  status: string | null
  owner: FieldReference | null
  due: string | null
  planned: number
  booked: number
  urgent: boolean
}

const STATUS = [
  {value: 'new', label: 'New'},
  {value: 'active', label: 'In progress'},
  {value: 'done', label: 'Done'},
]

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text', primary: true},
  {id: 'status', label: 'Status', type: 'select', options: STATUS},
  {id: 'owner', label: 'Owner', type: 'person'},
  {id: 'due', label: 'Due', type: 'date'},
  {id: 'planned', label: 'Planned', type: 'duration', aggregate: 'sum'},
  {id: 'booked', label: 'Booked', type: 'duration', aggregate: 'sum'},
  {
    id: 'usage',
    label: 'Usage',
    type: 'percent',
    value: row => (row.planned === 0 ? null : row.booked / row.planned),
    aggregate: rows => {
      const planned = rows.reduce((total, row) => total + row.planned, 0)
      return planned === 0 ? null : rows.reduce((total, row) => total + row.booked, 0) / planned
    },
  },
  {id: 'urgent', label: 'Urgent', type: 'boolean'},
  {id: 'secret', label: 'Secret', type: 'text', sortable: false, value: row => row.id},
])

const ada: FieldReference = {id: 'u1', label: 'Ada Example'}
const ben: FieldReference = {id: 'u2', label: 'Ben Sample'}

const rows: Task[] = [
  {id: '1', title: 'Order paper', status: 'active', owner: ben, due: '2026-05-20', planned: 60, booked: 30, urgent: false},
  {id: '2', title: 'äther filter', status: 'new', owner: ada, due: '2026-05-12', planned: 120, booked: 0, urgent: true},
  {id: '3', title: 'Zinc coating', status: 'done', owner: ada, due: null, planned: 30, booked: 60, urgent: false},
  {id: '4', title: 'Board review', status: null, owner: null, due: '2026-06-03', planned: 90, booked: 90, urgent: false},
  {id: '5', title: 'Cable check', status: 'active', owner: ben, due: '2026-05-25', planned: 0, booked: 0, urgent: true},
]

const ids = (list: Task[]) => list.map(row => row.id)
const field = (id: string) => fields.find(entry => entry.id === id)!
const en = {locale: 'en-US'}

describe('orderRows', () => {
  const days = {today: new Date(2026, 4, 21), weekStartsOn: 1 as const}

  it('orders as a list shows: @me and date tokens, search, sort, groups in their direction, the empty group last', () => {
    const state = {
      filters: [
        {field: 'owner', operator: 'in' as const, values: ['@me', 'u2']},
        {field: 'due', operator: 'eq' as const, values: ['@thisMonth']},
      ],
      search: '',
      sort: [
        {field: 'status', direction: 'desc' as const},
        {field: 'due', direction: 'asc' as const},
      ],
      grouping: 'status',
    }
    expect(ids(orderRows(rows, fields, state, {...en, ...days, me: 'u1'}))).toEqual(['1', '5', '2'])
    // Without the current user `@me` names nobody.
    expect(ids(orderRows(rows, fields, state, {...en, ...days}))).toEqual(['1', '5'])
    const all = {filters: [], search: '', sort: [{field: 'status', direction: 'desc' as const}], grouping: 'status'}
    expect(ids(orderRows(rows, fields, all, {...en, ...days}))).toEqual(['3', '1', '5', '2', '4'])
    expect(ids(orderRows(rows, fields, {...all, search: 'filter'}, {...en, ...days}))).toEqual(['2'])
  })
})

describe('sortRows', () => {
  it('orders by option order, numbers and dates, with missing values last in both directions', () => {
    expect(ids(sortRows(rows, fields, [{field: 'status', direction: 'asc'}], en))).toEqual(['2', '1', '5', '3', '4'])
    expect(ids(sortRows(rows, fields, [{field: 'status', direction: 'desc'}], en))).toEqual(['3', '1', '5', '2', '4'])
    expect(ids(sortRows(rows, fields, [{field: 'due', direction: 'desc'}], en))).toEqual(['4', '5', '1', '2', '3'])
    expect(ids(sortRows(rows, fields, [{field: 'planned', direction: 'asc'}], en))).toEqual(['5', '3', '1', '4', '2'])
  })

  it('collates text in the locale', () => {
    expect(ids(sortRows(rows, fields, [{field: 'title', direction: 'asc'}], {locale: 'de-DE'}))).toEqual(['2', '4', '5', '1', '3'])
  })

  it('applies a second entry within equal values and is stable', () => {
    expect(ids(sortRows(rows, fields, [{field: 'owner', direction: 'asc'}, {field: 'planned', direction: 'desc'}], en))).toEqual(['2', '3', '1', '5', '4'])
    expect(ids(sortRows(rows, fields, [{field: 'urgent', direction: 'asc'}], en))).toEqual(['1', '3', '4', '2', '5'])
  })

  it('skips unknown and unsortable fields and does not change its input', () => {
    const before = ids(rows)
    const sorted = sortRows(rows, fields, [{field: 'gone', direction: 'asc'}, {field: 'secret', direction: 'desc'}], en)
    expect(ids(sorted)).toEqual(before)
    expect(sorted).not.toBe(rows)
    sortRows(rows, fields, [{field: 'planned', direction: 'asc'}], en)
    expect(ids(rows)).toEqual(before)
  })
})

describe('aggregateRows', () => {
  it('aggregates every field that has an aggregate, a function included', () => {
    expect(aggregateRows(rows, fields)).toEqual({planned: 300, booked: 180, usage: 0.6})
    expect(aggregateRows([], fields)).toEqual({planned: null, booked: null, usage: null})
  })
})

describe('groupRows', () => {
  it('returns key, label, rows, count and aggregates in the order of the options, without a value last', () => {
    const groups = groupRows(rows, fields, 'status', en)
    expect(groups.map(group => [group.key, group.label, group.count, ids(group.rows)])).toEqual([
      ['new', 'New', 1, ['2']],
      ['active', 'In progress', 2, ['1', '5']],
      ['done', 'Done', 1, ['3']],
      [NO_GROUP_KEY, 'No value', 1, ['4']],
    ])
    expect(groups[1]!.aggregates).toEqual({planned: 60, booked: 30, usage: 0.5})
  })

  it('reverses the groups for a descending direction and keeps rows without a value last', () => {
    expect(groupRows(rows, fields, 'status', {...en, direction: 'desc'}).map(group => group.key)).toEqual(['done', 'active', 'new', NO_GROUP_KEY])
  })

  it('puts the group without a value first in both directions with noValueGroup first (gap 50)', () => {
    const first = fields.map(field => (field.id === 'status' ? {...field, noValueGroup: 'first' as const} : field))
    expect(groupRows(rows, first, 'status', en).map(group => group.key)).toEqual([NO_GROUP_KEY, 'new', 'active', 'done'])
    expect(groupRows(rows, first, 'status', {...en, direction: 'desc'}).map(group => group.key)).toEqual([NO_GROUP_KEY, 'done', 'active', 'new'])
    const sorted = {filters: [], search: '', sort: [{field: 'status', direction: 'asc' as const}], grouping: 'status'}
    expect(ids(orderRows(rows, first, sorted, en))).toEqual(['4', '2', '1', '5', '3'])
    const last = fields.map(field => (field.id === 'status' ? {...field, noValueGroup: 'last' as const} : field))
    expect(groupRows(rows, last, 'status', en).at(-1)!.key).toBe(NO_GROUP_KEY)
  })

  it('groups references by id and labels them by their label', () => {
    expect(groupRows(rows, fields, 'owner', en).map(group => [group.key, group.label])).toEqual([
      ['u1', 'Ada Example'],
      ['u2', 'Ben Sample'],
      [NO_GROUP_KEY, 'No value'],
    ])
  })

  it('reads one record per value: a list of records sorts and groups as no value', () => {
    interface Team {
      id: string
      lead: unknown
    }
    const teamFields = defineFields<Team>([{id: 'lead', label: 'Lead', type: 'person'}])
    const teams: Team[] = [
      {id: 'a', lead: [{id: 'u1', label: 'Ada Example'}]},
      {id: 'b', lead: {id: 'u2', label: 'Ben Sample'}},
      {id: 'c', lead: 'u3'},
    ]
    expect(groupRows(teams, teamFields, 'lead', en).map(group => [group.key, group.label, group.rows.map(row => row.id)])).toEqual([
      ['u2', 'Ben Sample', ['b']],
      [NO_GROUP_KEY, 'No value', ['a', 'c']],
    ])
    expect(sortRows(teams, teamFields, [{field: 'lead', direction: 'asc'}], {locale: 'en-US'}).map(row => row.id)).toEqual(['b', 'a', 'c'])
  })

  it('takes the labels it is given', () => {
    const groups = groupRows(rows, fields, 'urgent', {locale: 'de-DE', labels: {yes: 'Ja', no: 'Nein'}})
    expect(groups.map(group => [group.key, group.label])).toEqual([
      ['false', 'Nein'],
      ['true', 'Ja'],
    ])
    expect(groupRows(rows, fields, 'status', {...en, labels: {noValue: 'Kein Wert'}}).at(-1)!.label).toBe('Kein Wert')
  })

  it('gives no groups without a grouping or for an unknown field', () => {
    expect(groupRows(rows, fields, null, en)).toEqual([])
    expect(groupRows(rows, fields, 'gone', en)).toEqual([])
  })

  describe('a date field', () => {
    const today = new Date(2026, 4, 20)
    const dueBy = (groupBy: 'day' | 'week' | 'month' | 'due') => fields.map(entry => (entry.type === 'date' ? {...entry, groupBy} : entry))
    const keyed = (groupBy: 'day' | 'week' | 'month' | 'due', options: Partial<Parameters<typeof groupRows>[3]> = {}) =>
      groupRows(rows, dueBy(groupBy), 'due', {locale: 'en-US', today, weekStartsOn: 1, ...options}).map(group => [group.key, group.label, ids(group.rows)])

    it('groups by day unless told otherwise', () => {
      expect(groupRows(rows, fields, 'due', en).map(group => group.key)).toEqual(['2026-05-12', '2026-05-20', '2026-05-25', '2026-06-03', NO_GROUP_KEY])
      expect(keyed('day')[0]).toEqual(['2026-05-12', '05/12/2026', ['2']])
    })

    it('groups a date with a time part by its day, as the filter reads it', () => {
      const timed = [
        {...rows[0], id: 'morning', due: '2026-05-20T08:00:00Z'},
        {...rows[0], id: 'evening', due: '2026-05-20T17:30:00Z'},
        {...rows[0], id: 'plain', due: '2026-05-20'},
        {...rows[0], id: 'later', due: '2026-05-21T00:15:00'},
      ]
      expect(groupRows(timed, fields, 'due', en).map(group => [group.key, group.label, ids(group.rows)])).toEqual([
        ['2026-05-20', '05/20/2026', ['morning', 'evening', 'plain']],
        ['2026-05-21', '05/21/2026', ['later']],
      ])
      expect(getGroupKey(fields.find(entry => entry.id === 'due')!, timed[0])).toBe('2026-05-20')
    })

    it('groups by week from the first day of the week', () => {
      expect(keyed('week')).toEqual([
        ['2026-05-11', '05/11/2026 – 05/17/2026', ['2']],
        ['2026-05-18', '05/18/2026 – 05/24/2026', ['1']],
        ['2026-05-25', '05/25/2026 – 05/31/2026', ['5']],
        ['2026-06-01', '06/01/2026 – 06/07/2026', ['4']],
        [NO_GROUP_KEY, 'No value', ['3']],
      ])
      expect(keyed('week', {weekStartsOn: 0}).map(group => group[0])).toEqual(['2026-05-10', '2026-05-17', '2026-05-24', '2026-05-31', NO_GROUP_KEY])
    })

    it('groups by month', () => {
      expect(keyed('month')).toEqual([
        ['2026-05', 'May 2026', ['1', '2', '5']],
        ['2026-06', 'Jun 2026', ['4']],
        [NO_GROUP_KEY, 'No value', ['3']],
      ])
      expect(keyed('month', {direction: 'desc'}).map(group => group[0])).toEqual(['2026-06', '2026-05', NO_GROUP_KEY])
    })

    it('groups by how far the date is from today, in the order of time', () => {
      expect(keyed('due')).toEqual([
        ['overdue', 'Overdue', ['2']],
        ['today', 'Today', ['1']],
        ['nextWeek', 'Next week', ['5']],
        ['later', 'Later', ['4']],
        [NO_GROUP_KEY, 'No date', ['3']],
      ])
      const sameWeek = [{...rows[0]!, id: '6', due: '2026-05-22'}, {...rows[0]!, id: '7', due: '2026-05-24'}]
      expect(groupRows(sameWeek, dueBy('due'), 'due', {locale: 'en-US', today, weekStartsOn: 1}).map(group => [group.key, ids(group.rows)])).toEqual([['thisWeek', ['6', '7']]])
      // With Sunday as the first day the week of the 20th ends on Saturday the 23rd.
      expect(groupRows(sameWeek, dueBy('due'), 'due', {locale: 'en-US', today, weekStartsOn: 0}).map(group => group.key)).toEqual(['thisWeek', 'nextWeek'])
    })

    it('reverses the due groups for a descending direction and takes their labels', () => {
      const labels = {dueOverdue: 'Überfällig', dueToday: 'Heute', dueNextWeek: 'Nächste Woche', dueLater: 'Später', dueNone: 'Ohne Datum'}
      expect(keyed('due', {direction: 'desc', labels, locale: 'de-DE'}).map(group => group[1])).toEqual(['Später', 'Nächste Woche', 'Heute', 'Überfällig', 'Ohne Datum'])
    })

    it('reads the same keys through getGroupKey and names every due key', () => {
      const due = dueBy('due').find(entry => entry.id === 'due')!
      expect(rows.map(row => getGroupKey(due, row, {today, weekStartsOn: 1}))).toEqual(['today', 'overdue', NO_GROUP_KEY, 'later', 'nextWeek'])
      expect(DUE_GROUP_KEYS.map(key => formatGroupLabel(due, key, [], en))).toEqual(['Overdue', 'Today', 'This week', 'Next week', 'Later'])
      expect(getGroupKey(field('due'), rows[0]!)).toBe('2026-05-20')
    })
  })
})

describe('pageRows', () => {
  const list = [1, 2, 3, 4, 5, 6, 7]

  it('cuts the 1-based page', () => {
    expect(pageRows(list, 1, 3)).toEqual([1, 2, 3])
    expect(pageRows(list, 3, 3)).toEqual([7])
  })

  it('gives the last page beyond the end and the first before the start', () => {
    expect(pageRows(list, 9, 3)).toEqual([7])
    expect(pageRows(list, 0, 3)).toEqual([1, 2, 3])
    expect(pageRows(list, Number.NaN, 3)).toEqual([1, 2, 3])
    expect(pageRows([], 2, 3)).toEqual([])
  })

  it('gives all rows without a page size of at least 1', () => {
    expect(pageRows(list, 2, undefined)).toEqual(list)
    expect(pageRows(list, 2, 0)).toEqual(list)
    expect(pageRows(list, 2, 0.5)).toEqual(list)
  })

  it('counts the pages', () => {
    expect(pageCountOf(7, 3)).toBe(3)
    expect(pageCountOf(6, 3)).toBe(2)
    expect(pageCountOf(0, 3)).toBe(1)
    expect(pageCountOf(7, undefined)).toBe(1)
    expect(pageCountOf(7, 0)).toBe(1)
  })
})

describe('the types of S-04', () => {
  interface Report {
    id: string
    notes: string | null
    files: {id: string; name: string}[] | null
    tags: string[]
  }
  const file = (name: string) => ({id: name, name})
  const reportFields = defineFields<Report>([
    {id: 'notes', label: 'Notes', type: 'richText', groupable: true},
    {id: 'files', label: 'Files', type: 'files', groupable: true},
    {
      id: 'tags',
      label: 'Tags',
      type: 'multiSelect',
      options: [{value: 'b', label: 'Beta'}, {value: 'a', label: 'Alpha'}],
      create: label => ({value: label, label}),
      groupable: true,
    },
  ])
  const [notes, files, tags] = reportFields as [(typeof reportFields)[0], (typeof reportFields)[1], (typeof reportFields)[2]]
  const reports: Report[] = [
    {id: '1', notes: '**Zebra** crossing', files: [file('a.pdf'), file('b.pdf')], tags: ['a']},
    {id: '2', notes: '# Apple', files: [], tags: ['new tag', 'b']},
    {id: '3', notes: null, files: [file('c.pdf')], tags: ['a']},
    {id: '4', notes: '*Apple*', files: [file('d.pdf'), file('e.pdf'), file('f.pdf')], tags: []},
  ]
  const order = (field: string, direction: 'asc' | 'desc' = 'asc') =>
    sortRows(reports, reportFields, [{field, direction}], {locale: 'en-US'}).map(row => row.id)

  it('sorts rich text by its plain text and a missing text last', () => {
    expect(order('notes')).toEqual(['2', '4', '1', '3'])
    expect(order('notes', 'desc')).toEqual(['1', '2', '4', '3'])
  })

  it('sorts files by their number, a list without a file last', () => {
    expect(order('files')).toEqual(['3', '1', '4', '2'])
    expect(order('files', 'desc')).toEqual(['4', '1', '3', '2'])
  })

  it('groups rich text by its plain text, under the plain text', () => {
    const groups = groupRows(reports, reportFields, 'notes', {locale: 'en-US'})
    expect(groups.map(group => [group.label, group.rows.map(row => row.id)])).toEqual([
      ['Apple', ['2', '4']],
      ['Zebra crossing', ['1']],
      ['No value', ['3']],
    ])
    expect(getGroupKey(notes, reports[1]!)).toBe('Apple')
  })

  it('never groups by files, even when the field says it may', () => {
    expect(isGroupableField(files)).toBe(false)
    expect(isGroupableField(notes)).toBe(true)
  })

  it('groups a multi-select with `create` as one without it', () => {
    const plain = {...tags, create: undefined}
    expect(getGroupKey(tags, reports[1]!)).toBe(getGroupKey(plain, reports[1]!))
    expect(formatGroupLabel(tags, getGroupKey(tags, reports[1]!), [reports[1]!], {locale: 'en-US'})).toBe('new tag, Beta')
  })
})
