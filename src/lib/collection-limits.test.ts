import {describe, expect, it} from 'vitest'
import {
  AGE_GROUP_KEYS,
  appliedFilters,
  applyFilters,
  defaultFilterOperatorLabels,
  describeFilter,
  filterOperators,
  groupRows,
  isFilterValid,
  parseCollection,
  sanitizeCollectionViews,
  serializeCollection,
  stringifyCollectionParams,
} from './collection'
import type {CollectionSnapshot, CollectionView, FilterCondition} from './collection'
import {resolveViewState} from './collection-state'
import {defineFields} from './fields'

interface Mail {
  id: string
  subject: string
  unread: boolean
  tags: string[]
  folder: string
  owner: {id: string; label: string} | null
  received: string
}

const fields = defineFields<Mail>([
  {id: 'subject', label: 'Subject', type: 'text'},
  {id: 'unread', label: 'Unread', type: 'boolean', filterValues: ['true']},
  {
    id: 'tags',
    label: 'Tags',
    type: 'multiSelect',
    options: [
      {value: 'offer', label: 'Offer'},
      {value: 'order', label: 'Order'},
      {value: 'urgent', label: 'Urgent'},
    ],
  },
  {
    id: 'folder',
    label: 'Folder',
    type: 'select',
    operators: ['in', 'empty'],
    maxValues: 1,
    filterValues: ['inbox', 'archive'],
    options: [
      {value: 'inbox', label: 'Inbox'},
      {value: 'archive', label: 'Archive'},
      {value: 'drafts', label: 'Drafts'},
    ],
  },
  {id: 'owner', label: 'Owner', type: 'person', filterValues: ['@me']},
  {id: 'received', label: 'Received', type: 'date', groupBy: 'age'},
])

const field = (id: string) => fields.find(entry => entry.id === id)!

const mails: Mail[] = [
  {id: 'm1', subject: 'Offer for the workshop', unread: true, tags: ['offer', 'urgent'], folder: 'inbox', owner: null, received: '2026-05-20'},
  {id: 'm2', subject: 'Order confirmation', unread: false, tags: ['order'], folder: 'inbox', owner: null, received: '2026-05-19'},
  {id: 'm3', subject: 'Second offer', unread: true, tags: ['offer'], folder: 'archive', owner: null, received: '2026-05-18'},
  {id: 'm4', subject: 'Old order', unread: false, tags: ['order', 'urgent', 'offer'], folder: 'archive', owner: null, received: '2026-05-08'},
  {id: 'm5', subject: 'No date', unread: false, tags: [], folder: 'drafts', owner: null, received: ''},
  {id: 'm6', subject: 'Monday mail', unread: false, tags: [], folder: 'inbox', owner: null, received: '2026-05-18T08:00'},
]

describe('the filter restrictions of a field', () => {
  it('offers the operators the field names, in its order and only those of its type', () => {
    expect(filterOperators(field('folder'))).toEqual(['in', 'empty'])
    const odd = defineFields<Mail>([{id: 'subject', label: 'Subject', type: 'text', operators: ['notEmpty', 'in', 'contains']}])[0]!
    expect(filterOperators(odd)).toEqual(['notEmpty', 'contains'])
    expect(filterOperators(field('tags'))).toEqual(['in', 'all', 'notIn', 'empty', 'notEmpty'])
  })

  it('rejects an operator, a value or a number of values the field does not take', () => {
    expect(isFilterValid({field: 'folder', operator: 'notIn', values: ['inbox']}, field('folder'))).toBe(false)
    expect(isFilterValid({field: 'folder', operator: 'in', values: ['drafts']}, field('folder'))).toBe(false)
    expect(isFilterValid({field: 'folder', operator: 'in', values: ['inbox', 'archive']}, field('folder'))).toBe(false)
    expect(isFilterValid({field: 'folder', operator: 'in', values: ['archive']}, field('folder'))).toBe(true)
    expect(isFilterValid({field: 'unread', operator: 'is', values: ['false']}, field('unread'))).toBe(false)
    expect(isFilterValid({field: 'unread', operator: 'is', values: ['true']}, field('unread'))).toBe(true)
    expect(isFilterValid({field: 'owner', operator: 'in', values: ['p-1']}, field('owner'))).toBe(false)
    expect(isFilterValid({field: 'owner', operator: 'in', values: ['@me']}, field('owner'))).toBe(true)
  })

  it('keeps an address from setting a condition the field rejects', () => {
    const snapshot = parseCollection(new URLSearchParams('f.unread=is:false&f.folder=notIn:inbox&f.tags=in:offer'), {fields, views: []})
    expect(snapshot.state.filters).toEqual([{field: 'tags', operator: 'in', values: ['offer']}])
  })

  it('ignores a condition the field rejects when filtering rows', () => {
    const ids = applyFilters(mails, fields, [{field: 'unread', operator: 'is', values: ['false']}]).map(mail => mail.id)
    expect(ids).toEqual(mails.map(mail => mail.id))
  })
})

describe('the operator all', () => {
  const all: FilterCondition = {field: 'tags', operator: 'all', values: ['offer', 'urgent']}

  it('keeps the rows whose values hold every value of the condition', () => {
    expect(applyFilters(mails, fields, [all]).map(mail => mail.id)).toEqual(['m1', 'm4'])
    expect(applyFilters(mails, fields, [{...all, operator: 'in'}]).map(mail => mail.id)).toEqual(['m1', 'm3', 'm4'])
  })

  it('is a condition of a multi-select field only', () => {
    expect(isFilterValid(all, field('tags'))).toBe(true)
    expect(isFilterValid({field: 'folder', operator: 'all', values: ['inbox']}, field('folder'))).toBe(false)
    expect(isFilterValid({...all, values: []}, field('tags'))).toBe(false)
  })

  it('reads as "has all of" and travels through the address', () => {
    const description = describeFilter(all, field('tags'), {locale: 'en', labels: defaultFilterOperatorLabels})
    expect(description).toEqual({field: 'Tags', operator: 'has all of', value: 'Offer, Urgent'})
    const params = serializeCollection({view: null, state: {...resolveViewState(null), filters: [all]}, page: 1}, {views: []})
    expect(stringifyCollectionParams(params)).toBe('f.tags=all:offer,urgent')
    expect(parseCollection(params, {fields, views: []}).state.filters).toEqual([all])
  })
})

describe('base filters of a view', () => {
  const done: FilterCondition = {field: 'unread', operator: 'is', values: ['true']}
  const views: CollectionView[] = [
    {id: 'unread', label: 'Unread', readonly: true, state: {}, baseFilters: [done]},
    {id: 'mine', label: 'Mine', state: {filters: [{field: 'tags', operator: 'in', values: ['offer']}]}, baseFilters: [done]},
  ]

  it('are applied before the filters of the state', () => {
    const snapshot: CollectionSnapshot = {view: 'unread', state: {...resolveViewState(views[0]), filters: [{field: 'tags', operator: 'in', values: ['offer']}]}, page: 1}
    expect(appliedFilters(snapshot, views)).toEqual([done, {field: 'tags', operator: 'in', values: ['offer']}])
    expect(appliedFilters({...snapshot, view: null}, views)).toEqual([{field: 'tags', operator: 'in', values: ['offer']}])
  })

  it('stay out of the address of a shipped view', () => {
    const params = serializeCollection({view: 'unread', state: resolveViewState(views[0]), page: 1}, {views})
    expect(params.toString()).toBe('')
    expect(parseCollection(params, {fields, views}).state.filters).toEqual([])
  })

  it('travel with the address of a user view and are its own again when read under it', () => {
    const state = resolveViewState(views[1])
    const params = serializeCollection({view: 'mine', state, page: 1}, {views})
    expect(params.getAll('f.unread')).toEqual(['is:true'])
    expect(parseCollection(params, {fields, views}).state.filters).toEqual([{field: 'tags', operator: 'in', values: ['offer']}])
    // Whoever does not have the view reads them as filters of the default view.
    const plain: CollectionView = {id: 'all', label: 'All', readonly: true, state: {}}
    expect(parseCollection(params, {fields, views: [plain]}).state.filters).toEqual([done, {field: 'tags', operator: 'in', values: ['offer']}])
  })

  it('are kept by a stored view that is read back', () => {
    const stored = JSON.parse(JSON.stringify(views)) as unknown
    expect(sanitizeCollectionViews(stored)[1]?.baseFilters).toEqual([done])
    expect(sanitizeCollectionViews([{id: 'x', label: 'X', state: {}, baseFilters: [{field: 1}]}])[0]).toEqual({id: 'x', label: 'X', state: {}})
  })
})

describe('the user default view in the address', () => {
  const views: CollectionView[] = [
    {id: 'current', label: 'Current', readonly: true, state: {}},
    {id: 'today', label: 'Today', readonly: true, state: {filters: [{field: 'unread', operator: 'is', values: ['true']}]}},
  ]

  it('opens an address without parameters of the collection', () => {
    expect(parseCollection(new URLSearchParams(''), {fields, views, userDefaultView: 'today'}).view).toBe('today')
    expect(parseCollection(new URLSearchParams('other=1'), {fields, views, userDefaultView: 'today'}).view).toBe('today')
    expect(parseCollection(new URLSearchParams('q=offer'), {fields, views, userDefaultView: 'today'}).view).toBe('current')
    expect(parseCollection(new URLSearchParams(''), {fields, views, userDefaultView: 'gone'}).view).toBe('current')
  })

  it('names the app default view when it would leave the address empty', () => {
    const current: CollectionSnapshot = {view: 'current', state: resolveViewState(views[0]), page: 1}
    expect(serializeCollection(current, {views, userDefaultView: 'today'}).toString()).toBe('view=current')
    expect(serializeCollection(current, {views}).toString()).toBe('')
    const today: CollectionSnapshot = {view: 'today', state: resolveViewState(views[1]), page: 1}
    expect(serializeCollection(today, {views, userDefaultView: 'today'}).toString()).toBe('view=today')
    const params = serializeCollection(current, {views, userDefaultView: 'today'})
    expect(parseCollection(params, {fields, views, userDefaultView: 'today'}).view).toBe('current')
  })
})

describe('cursor paging in the address', () => {
  it('writes and reads the cursor as after', () => {
    const snapshot: CollectionSnapshot = {view: null, state: resolveViewState(null), page: 1, after: '2026-05-18T08:00|m6'}
    const params = serializeCollection(snapshot, {views: []})
    expect(params.get('after')).toBe('2026-05-18T08:00|m6')
    expect(parseCollection(params, {fields, views: []})).toEqual(snapshot)
    expect(parseCollection(new URLSearchParams('after='), {fields, views: []})).not.toHaveProperty('after')
    expect(parseCollection(new URLSearchParams('mails.after=x'), {fields, views: [], prefix: 'mails'}).after).toBe('x')
  })
})

describe('grouping a date by age', () => {
  const today = new Date(2026, 4, 20)

  it('groups into older, this week, yesterday and today in the order of time, the rows without a date last', () => {
    const groups = groupRows(mails, fields, 'received', {locale: 'en', today, weekStartsOn: 1})
    expect(groups.map(group => [group.key, group.label, group.rows.map(row => row.id)])).toEqual([
      ['older', 'Older', ['m4']],
      ['thisWeek', 'This week', ['m3', 'm6']],
      ['yesterday', 'Yesterday', ['m2']],
      ['today', 'Today', ['m1']],
      ['', 'No date', ['m5']],
    ])
    expect(AGE_GROUP_KEYS).toEqual(['older', 'thisWeek', 'yesterday', 'today'])
  })

  it('puts today first when the field is sorted descending, and reads the week start and the labels it is given', () => {
    const groups = groupRows(mails, fields, 'received', {locale: 'de', today, weekStartsOn: 2, direction: 'desc', labels: {ageOlder: 'Älter'}})
    expect(groups.map(group => group.key)).toEqual(['today', 'yesterday', 'older', ''])
    // Week from Tuesday, 19 May: the Monday is older.
    expect(groups.find(group => group.key === 'older')?.rows.map(row => row.id)).toEqual(['m3', 'm4', 'm6'])
    expect(groups.find(group => group.key === 'older')?.label).toBe('Älter')
  })

  it('counts the day before the start of the week as yesterday, and a date after today as today', () => {
    const tuesday = new Date(2026, 4, 19)
    const groups = groupRows(mails, fields, 'received', {locale: 'en', today: tuesday, weekStartsOn: 2})
    expect(groups.find(group => group.key === 'yesterday')?.rows.map(row => row.id)).toEqual(['m3', 'm6'])
    expect(groups.find(group => group.key === 'today')?.rows.map(row => row.id)).toEqual(['m1', 'm2'])
    expect(groups.find(group => group.key === 'thisWeek')).toBeUndefined()
  })
})
