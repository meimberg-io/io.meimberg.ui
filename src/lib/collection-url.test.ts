// @vitest-environment node
import {describe, expect, it} from 'vitest'
import {
  DEFAULT_COLLECTION_STATE,
  FILTER_OPERATORS,
  mergeCollectionParams,
  parseCollection,
  serializeCollection,
  stringifyCollectionParams,
} from './collection'
import type {CollectionSnapshot, CollectionState, CollectionView, FilterCondition, FilterOperator} from './collection'
import {defineFields, isGroupableField} from './fields'
import type {FieldDefinition} from './fields'

interface Task {
  id: string
}

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text', primary: true},
  {id: 'note', label: 'Note', type: 'text', filterable: false},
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
  {id: 'tags', label: 'Tags', type: 'multiSelect', options: [{value: 'a,b', label: 'A and B'}, {value: '50%', label: 'Half'}]},
  {id: 'owner', label: 'Owner', type: 'person'},
  {id: 'project', label: 'Project', type: 'reference'},
  {id: 'due', label: 'Due', type: 'date'},
  {id: 'month', label: 'Month', type: 'month'},
  {id: 'start', label: 'Start', type: 'time'},
  {id: 'period', label: 'Period', type: 'dateRange'},
  {id: 'estimate', label: 'Estimate', type: 'duration'},
  {id: 'amount', label: 'Amount', type: 'currency', currency: 'EUR'},
  {id: 'share', label: 'Share', type: 'percent'},
  {id: 'count', label: 'Count', type: 'number'},
  {id: 'billable', label: 'Billable', type: 'boolean'},
  {id: 'notes', label: 'Notes', type: 'richText'},
  {id: 'files', label: 'Files', type: 'files'},
  {id: 'labels', label: 'Labels', type: 'multiSelect', options: [{value: 'urgent', label: 'Urgent'}], create: label => ({value: label, label}), input: 'tags'},
  {id: '-odd,id', label: 'Odd', type: 'text'},
  {id: '*', label: 'Star', type: 'text'},
  {id: '-', label: 'Dash', type: 'text'},
])

const openFilter: FilterCondition = {field: 'status', operator: 'in', values: ['new', 'active']}

const views: CollectionView[] = [
  {id: 'all', label: 'All', readonly: true, state: {}},
  {
    id: 'open',
    label: 'Open',
    readonly: true,
    state: {filters: [openFilter], sort: [{field: 'due', direction: 'asc'}], grouping: 'status', columns: ['title', 'due'], display: {duration: 'decimal'}},
  },
  {id: 'mine', label: 'Mine', readonly: true, state: {search: 'printer', density: 'compact', viewType: 'cards'}},
  {id: 'wide', label: 'Wide', readonly: true, state: {columnSizes: {title: 320, due: 96}}},
]

// A view a user saved: it carries no `readonly`.
const saved: CollectionView = {id: 'view-1a2b3c4d', label: 'Urgent toner', state: {filters: [openFilter], search: 'toner', density: 'compact'}}
const withSaved = [...views, saved]

const options = {fields, views}
const state = (partial: Partial<CollectionState> = {}): CollectionState => ({...DEFAULT_COLLECTION_STATE, ...partial})
const snapshot = (view: string | null, partial: Partial<CollectionState> = {}, page = 1): CollectionSnapshot => ({view, state: state(partial), page})
const openState = state(views[1].state)
const query = (value: CollectionSnapshot, extra: {prefix?: string; defaultView?: string} = {}) =>
  stringifyCollectionParams(serializeCollection(value, {views, ...extra}))
const parse = (text: string, extra: {prefix?: string; defaultView?: string; defaults?: Partial<CollectionState>} = {}) =>
  parseCollection(new URLSearchParams(text), {...options, ...extra})

describe('serializeCollection', () => {
  it('writes nothing for the default view in its own state', () => {
    expect(query(snapshot('all'))).toBe('')
    expect(query({view: 'open', state: openState, page: 1}, {defaultView: 'open'})).toBe('')
  })

  it('names a view that is not the default', () => {
    expect(query({view: 'open', state: openState, page: 1})).toBe('view=open')
    expect(query(snapshot('all'), {defaultView: 'open'})).toBe('view=all')
  })

  it('writes what deviates from the view in a readable form', () => {
    expect(
      query({
        view: 'open',
        state: {
          ...openState,
          search: 'printer',
          filters: [openFilter, {field: 'owner', operator: 'empty', values: []}],
          sort: [{field: 'due', direction: 'desc'}, {field: 'title', direction: 'asc'}],
        },
        page: 1,
      }),
    ).toBe('view=open&q=printer&f.status=in:new,active&f.owner=empty&sort=-due,title')
  })

  it('writes every other part of the state', () => {
    expect(
      query(snapshot('all', {grouping: 'status', columns: ['title', 'due'], density: 'compact', viewType: 'cards', display: {duration: 'decimal'}}, 3)),
    ).toBe('group=status&cols=title,due&density=compact&as=cards&d.duration=decimal&page=3')
  })

  it('marks a part the state empties although the view sets it', () => {
    expect(query({view: 'open', state: {...openState, filters: [], sort: [], grouping: null, columns: null, display: {}}, page: 1})).toBe(
      'view=open&f=&sort=&group=-&cols=*&d=',
    )
    expect(query(snapshot('mine', {density: 'compact', viewType: 'cards'}))).toBe('view=mine&q=')
  })

  it('repeats the parameter for several conditions on one field', () => {
    const params = serializeCollection(
      snapshot('all', {filters: [{field: 'estimate', operator: 'gt', values: ['30']}, {field: 'estimate', operator: 'lte', values: ['90']}]}),
      {views},
    )
    expect(params.getAll('f.estimate')).toEqual(['gt:30', 'lte:90'])
  })

  it('escapes a comma and a percent sign inside a value and keeps a colon', () => {
    const params = serializeCollection(
      snapshot('all', {filters: [{field: 'tags', operator: 'in', values: ['a,b', '50%']}, {field: 'start', operator: 'gt', values: ['09:30']}]}),
      {views},
    )
    expect(params.get('f.tags')).toBe('in:a%2Cb,50%25')
    expect(params.get('f.start')).toBe('gt:09:30')
    expect(stringifyCollectionParams(params)).toBe('f.tags=in:a%252Cb,50%2525&f.start=gt:09:30')
  })

  it('keeps a preset token readable', () => {
    expect(query(snapshot('all', {filters: [{field: 'due', operator: 'between', values: ['@thisWeek']}]}))).toBe('f.due=between:@thisWeek')
  })

  it('writes and reads a date comparison that includes its day, with a date or a preset', () => {
    const untilToday: FilterCondition = {field: 'due', operator: 'lte', values: ['@today']}
    expect(query(snapshot('all', {filters: [untilToday]}))).toBe('f.due=lte:@today')
    expect(parse('f.due=lte:@today').state.filters).toEqual([untilToday])
    expect(parse('f.due=gte:2026-05-19').state.filters).toEqual([{field: 'due', operator: 'gte', values: ['2026-05-19']}])
    expect(parse('f.due=between:@nextWeek').state.filters).toEqual([{field: 'due', operator: 'between', values: ['@nextWeek']}])
  })

  it('writes and reads the token for the current user', () => {
    const mine: FilterCondition = {field: 'owner', operator: 'in', values: ['@me']}
    expect(query(snapshot('all', {filters: [mine]}))).toBe('f.owner=in:@me')
    expect(parse('f.owner=in:@me').state.filters).toEqual([mine])
    expect(parse('f.project=notIn:@me,p1').state.filters).toEqual([{field: 'project', operator: 'notIn', values: ['@me', 'p1']}])
  })

  it('writes and reads conditions on rich text, files and tags', () => {
    const filters: FilterCondition[] = [
      {field: 'notes', operator: 'contains', values: ['pump, valve']},
      {field: 'files', operator: 'notEmpty', values: []},
      {field: 'labels', operator: 'in', values: ['urgent', 'night shift']},
    ]
    const text = query(snapshot('all', {filters}))
    expect(parse(text).state.filters).toEqual(filters)
    expect(parse('f.files=empty').state.filters).toEqual([{field: 'files', operator: 'empty', values: []}])
    expect(parse('f.files=contains:offer').state.filters).toEqual([])
    expect(parse('f.notes=eq:pump').state.filters).toEqual([])
  })

  it('puts every name behind the prefix', () => {
    expect(query(snapshot('open', {...openState, search: 'x', filters: [], display: {a: '1'}}, 2), {prefix: 't'})).toBe(
      't.view=open&t.q=x&t.f=&t.d.a=1&t.page=2',
    )
  })

  it('reads a snapshot without a view as the default view', () => {
    expect(query(snapshot(null, {search: 'x'}))).toBe('q=x')
    expect(stringifyCollectionParams(serializeCollection(snapshot(null, {search: 'x'}), {views: []}))).toBe('q=x')
  })

  it('writes the whole state for a view it does not know', () => {
    expect(query(snapshot('fresh', {grouping: 'status'}))).toBe('view=fresh&q=&f=&sort=&group=status&cols=*&w=&density=comfortable&as=table&d=')
  })

  it('writes a view of a user with its whole state, so the link does not depend on who has the view', () => {
    const own = {view: saved.id, state: state(saved.state), page: 1}
    const text = stringifyCollectionParams(serializeCollection(own, {views: withSaved}))
    expect(text).toBe('view=view-1a2b3c4d&q=toner&f.status=in:new,active&sort=&group=-&cols=*&w=&density=compact&as=table&d=')
    // Whoever has the view reads the view in its own state.
    expect(parseCollection(new URLSearchParams(text), {fields, views: withSaved})).toEqual(own)
    // Whoever does not have it reads the default view in the same state.
    expect(parseCollection(new URLSearchParams(text), {fields, views})).toEqual({...own, view: 'all'})
  })

  it('names a view of a user even when it is the default view', () => {
    const own = {view: saved.id, state: state(saved.state), page: 1}
    expect(serializeCollection(own, {views: [saved]}).get('view')).toBe(saved.id)
    expect(serializeCollection(own, {views: withSaved, defaultView: saved.id}).get('view')).toBe(saved.id)
  })

  it('agrees with the collection on the column list when it knows the fields', () => {
    const everyColumn = fields.map(field => field.id)
    expect(query(snapshot('all', {columns: everyColumn}))).toContain('cols=')
    expect(stringifyCollectionParams(serializeCollection(snapshot('all', {columns: everyColumn}), {views, fields}))).toBe('')
    expect(stringifyCollectionParams(serializeCollection(snapshot('all', {columns: ['title']}), {views, fields}))).toBe('cols=title')
  })

  it('leaves a condition of a view on a field the collection does not have out of the comparison', () => {
    const stale: CollectionView = {id: 'stale', label: 'Stale', readonly: true, state: {filters: [openFilter, {field: 'gone', operator: 'in', values: ['x']}]}}
    const resolved = {view: 'stale', state: state({filters: [openFilter]}), page: 1}
    expect(stringifyCollectionParams(serializeCollection(resolved, {views: [...views, stale], fields}))).toBe('view=stale')
    expect(parseCollection(new URLSearchParams('view=stale'), {views: [...views, stale], fields})).toEqual(resolved)
  })

  it.each(['f', 'd', 'w', 'f.tasks'])('rejects the prefix %j, which reads as a filter, a display option or a width', prefix => {
    expect(() => serializeCollection(snapshot('all'), {views, prefix})).toThrow(/prefix.*reserved/)
    expect(() => parseCollection(new URLSearchParams(''), {...options, prefix})).toThrow(/prefix.*reserved/)
    expect(() => mergeCollectionParams(new URLSearchParams(''), new URLSearchParams(''), prefix)).toThrow(/prefix.*reserved/)
  })

  it('takes a prefix that only starts with one of the reserved letters', () => {
    expect(query(snapshot('all', {search: 'x'}), {prefix: 'files'})).toBe('files.q=x')
  })

  it('writes the column widths as a whole when they deviate from the view', () => {
    expect(query(snapshot('all', {columnSizes: {title: 320, due: 96}}))).toBe('w.title=320&w.due=96')
    expect(query(snapshot('wide', {columnSizes: {title: 320, due: 96}}))).toBe('view=wide')
    expect(query(snapshot('wide', {columnSizes: {title: 400, due: 96}}))).toBe('view=wide&w.title=400&w.due=96')
    expect(query(snapshot('wide', {columnSizes: {}}))).toBe('view=wide&w=')
    expect(query(snapshot('all', {columnSizes: {title: 320}}), {prefix: 't'})).toBe('t.w.title=320')
  })

  it('applies the collection defaults before comparing', () => {
    const params = serializeCollection(snapshot('all', {viewType: 'list'}), {views, defaults: {viewType: 'list'}})
    expect(params.toString()).toBe('')
  })
})

describe('the pinned filters of the defaults', () => {
  it('neither reach the address nor the state read from it', () => {
    const defaults = {density: 'compact' as const, pinnedFilters: ['status', 'due']}
    const value = snapshot('open', {...views[1].state, density: 'compact', search: 'printer'})
    const text = stringifyCollectionParams(serializeCollection(value, {views, defaults, fields}))
    expect(text).toBe('view=open&q=printer')
    const read = parseCollection(new URLSearchParams(text), {fields, views, defaults})
    expect(read).toEqual(value)
    expect(Object.keys(read.state)).not.toContain('pinnedFilters')
  })
})

describe('parseCollection', () => {
  it('reads an empty address as the default view', () => {
    expect(parse('')).toEqual(snapshot('all'))
    expect(parse('', {defaultView: 'open'})).toEqual({view: 'open', state: openState, page: 1})
    expect(parseCollection(new URLSearchParams(), {fields, views: []})).toEqual(snapshot(null))
  })

  it('reads the example of the concept', () => {
    expect(parse('view=open&f.status=in:new,active&q=printer&sort=-due')).toEqual({
      view: 'open',
      state: {...openState, search: 'printer', sort: [{field: 'due', direction: 'desc'}]},
      page: 1,
    })
  })

  it('replaces the filters of the view as a set', () => {
    expect(parse('view=open&f.owner=empty').state.filters).toEqual([{field: 'owner', operator: 'empty', values: []}])
    expect(parse('view=open&f=').state.filters).toEqual([])
    expect(parse('view=open').state.filters).toEqual([openFilter])
  })

  it('reads the markers for an emptied part', () => {
    expect(parse('view=open&f=&sort=&group=-&cols=*&d=').state).toEqual(state())
    expect(parse('view=mine&q=').state.search).toBe('')
  })

  it('resolves an unknown view to the default view', () => {
    expect(parse('view=gone&q=x')).toEqual(snapshot('all', {search: 'x'}))
    expect(parse('view=gone', {defaultView: 'mine'}).view).toBe('mine')
    expect(parse('view=gone', {defaultView: 'gone-too'}).view).toBe('all')
  })

  it('layers the collection defaults under the view', () => {
    expect(parse('', {defaults: {viewType: 'list', density: 'compact'}}).state).toEqual(state({viewType: 'list', density: 'compact'}))
    expect(parse('view=mine', {defaults: {viewType: 'list'}}).state.viewType).toBe('cards')
  })

  it.each([
    ['an unknown field', 'f.gone=in:a'],
    ['a field that is not filterable', 'f.note=contains:a'],
    ['an operator the type does not offer', 'f.title=in:a'],
    ['an unknown operator', 'f.status=like:a'],
    ['a number that is none', 'f.estimate=gt:soon'],
    ['a range with one bound', 'f.estimate=between:30'],
    ['a date in another notation', 'f.due=eq:19.05.2026'],
    ['values on an operator without any', 'f.owner=empty:x'],
    ['a boolean that is none', 'f.billable=is:maybe'],
    ['no operator', 'f.status='],
  ])('drops a condition with %s and keeps the others', (_, part) => {
    expect(parse(`${part}&f.status=in:done`).state.filters).toEqual([{field: 'status', operator: 'in', values: ['done']}])
  })

  it('leaves the filters of the view in place when no condition is valid', () => {
    expect(parse('view=open&f.gone=in:a').state.filters).toEqual([openFilter])
  })

  it('drops unknown and repeated fields from the sort', () => {
    expect(parse('sort=-gone,title,-title,due').state.sort).toEqual([{field: 'title', direction: 'asc'}, {field: 'due', direction: 'asc'}])
    expect(parse('view=open&sort=gone').state.sort).toEqual(openState.sort)
  })

  it('drops a field from the sort that is not sortable', () => {
    const unsortable = [...fields, {id: 'body', label: 'Body', type: 'text' as const, sortable: false}]
    expect(parseCollection(new URLSearchParams('sort=body,-title'), {views, fields: unsortable}).state.sort).toEqual([{field: 'title', direction: 'desc'}])
  })

  it('drops an unknown grouping', () => {
    expect(parse('view=open&group=gone').state.grouping).toBe('status')
    expect(parse('group=owner').state.grouping).toBe('owner')
  })

  it('drops a grouping by a field that is not groupable', () => {
    expect(parse('view=open&group=title').state.grouping).toBe('status')
    expect(parse('group=files').state.grouping).toBeNull()
    expect(parseCollection(new URLSearchParams('group=files'), {views, fields: fields.map(field => ({...field, groupable: true}))}).state.grouping).toBeNull()
    expect(parse('group=estimate').state.grouping).toBeNull()
    const grouped = [...fields, {id: 'code', label: 'Code', type: 'text' as const, groupable: true}]
    expect(parseCollection(new URLSearchParams('group=code'), {views, fields: grouped}).state.grouping).toBe('code')
  })

  it('takes a view type only from the ones the collection offers, when it knows them', () => {
    expect(parse('as=anything').state.viewType).toBe('anything')
    const offered = {...options, viewTypes: ['table', 'cards']}
    expect(parseCollection(new URLSearchParams('as=cards'), offered).state.viewType).toBe('cards')
    expect(parseCollection(new URLSearchParams('as=anything'), offered).state.viewType).toBe('table')
    expect(parseCollection(new URLSearchParams('view=mine&as=anything'), offered).state.viewType).toBe('cards')
  })

  it('takes no display option named like the prototype of a record', () => {
    expect(parse('view=open&d.__proto__=x').state.display).toEqual({duration: 'decimal'})
    const read = parse('d.__proto__=x&d.rows=5').state.display
    expect(read).toEqual({rows: '5'})
    expect(Object.getPrototypeOf(read)).toBe(Object.prototype)
  })

  it('drops unknown and repeated columns', () => {
    expect(parse('cols=title,gone,due,title').state.columns).toEqual(['title', 'due'])
    expect(parse('view=open&cols=gone').state.columns).toEqual(['title', 'due'])
    expect(parse('cols=').state.columns).toEqual([])
  })

  it('drops an unknown density, an empty view type and a malformed page', () => {
    expect(parse('density=tiny&as=&page=two')).toEqual(snapshot('all'))
    expect(parse('page=0').page).toBe(1)
    expect(parse('page=-3').page).toBe(1)
    expect(parse('page=2.5').page).toBe(1)
    expect(parse('page=12').page).toBe(12)
  })

  it('reads display options and ignores one without a key', () => {
    expect(parse('d.duration=decimal&d.=x&d.rows=5').state.display).toEqual({duration: 'decimal', rows: '5'})
  })

  it('takes the first of a repeated single parameter', () => {
    expect(parse('q=one&q=two&view=mine&view=open')).toEqual({view: 'mine', state: state({...views[2].state, search: 'one'}), page: 1})
  })

  it('reads only the names behind the prefix', () => {
    expect(parse('q=other&t.q=printer&t.f.status=in:done&f.status=in:new&tq=x', {prefix: 't'})).toEqual(
      snapshot('all', {search: 'printer', filters: [{field: 'status', operator: 'in', values: ['done']}]}),
    )
    expect(parse('t.q=printer').state.search).toBe('')
  })

  it('reads the parameters of a server page', () => {
    expect(
      parseCollection(
        {view: 'open', 'f.estimate': ['gt:30', 'lte:90'], 'f.status': 'in:done', sort: undefined, page: ['4', '5'], other: 'x'},
        options,
      ),
    ).toEqual({
      view: 'open',
      state: {
        ...openState,
        filters: [
          {field: 'estimate', operator: 'gt', values: ['30']},
          {field: 'estimate', operator: 'lte', values: ['90']},
          {field: 'status', operator: 'in', values: ['done']},
        ],
      },
      page: 4,
    })
  })

  it('reads a hand-written value with a stray percent sign as it is', () => {
    expect(parse('f.title=contains:50%25 off').state.filters).toEqual([{field: 'title', operator: 'contains', values: ['50% off']}])
  })

  it('never throws on hostile input', () => {
    for (const text of ['f.=', 'f..=in:a', '%', 'f.status=%E0%A4%A', 'sort=,,-,', 'cols=,', 'group=', 'view=', 'd.=', 'page=99999999999999999999']) {
      expect(() => parse(text)).not.toThrow()
    }
    expect(() => parseCollection({view: ['a', 'b'], q: undefined}, options)).not.toThrow()
  })
})

describe('column widths in the address', () => {
  it('reads the widths of known fields and replaces the widths of the view as a whole', () => {
    expect(parse('w.title=320&w.due=96').state.columnSizes).toEqual({title: 320, due: 96})
    expect(parse('view=wide&w.title=400').state.columnSizes).toEqual({title: 400})
    expect(parse('view=wide&w=').state.columnSizes).toEqual({})
    expect(parse('view=wide').state.columnSizes).toEqual({title: 320, due: 96})
    expect(parse('t.w.title=200', {prefix: 't'}).state.columnSizes).toEqual({title: 200})
  })

  it('drops an unknown field and a width that is no whole number of px from 1 to 5000', () => {
    expect(parse('w.gone=200&w.title=wide&w.due=0&w.month=12.5&w.start=-4&w.count=99999&w.amount=120').state.columnSizes).toEqual({amount: 120})
    expect(parse('view=wide&w.gone=200').state.columnSizes).toEqual({title: 320, due: 96})
    expect(parse('w.title=100&w.title=200').state.columnSizes).toEqual({title: 100})
  })

  it('keeps the parameters of another collection when merging', () => {
    const merged = mergeCollectionParams(new URLSearchParams('w.title=100&other.w.title=7'), serializeCollection(snapshot('all', {columnSizes: {due: 80}}), {views}))
    expect(merged.toString()).toBe('other.w.title=7&w.due=80')
  })
})

describe('mergeCollectionParams', () => {
  it('replaces the parameters of the collection and keeps the others', () => {
    const current = new URLSearchParams('tab=list&view=open&q=old&f.status=in:new&f=&sort=title&group=-&cols=a&density=compact&as=cards&d.x=1&d=&page=2&debug=1')
    const next = serializeCollection(snapshot('mine', {...views[2].state, search: 'new'}), {views})
    expect(mergeCollectionParams(current, next).toString()).toBe('tab=list&debug=1&view=mine&q=new')
  })

  it('touches only the names behind the prefix', () => {
    const current = new URLSearchParams('q=keep&t.q=old&t.page=3&u.q=other&t.custom=1')
    const next = serializeCollection(snapshot('all', {search: 'new'}), {views, prefix: 't'})
    expect(mergeCollectionParams(current, next, 't').toString()).toBe('q=keep&u.q=other&t.custom=1&t.q=new')
  })

  it('keeps two collections apart in one address', () => {
    const first = serializeCollection(snapshot('open', {...openState, search: 'a'}), {views, prefix: 'a'})
    const second = serializeCollection(snapshot('mine', {...views[2].state, grouping: 'owner'}), {views, prefix: 'b'})
    const address = mergeCollectionParams(mergeCollectionParams(new URLSearchParams(), first, 'a'), second, 'b')
    expect(parseCollection(address, {...options, prefix: 'a'})).toEqual({view: 'open', state: {...openState, search: 'a'}, page: 1})
    expect(parseCollection(address, {...options, prefix: 'b'})).toEqual(snapshot('mine', {...views[2].state, grouping: 'owner'}))
  })

  it('does not change its arguments', () => {
    const current = new URLSearchParams('q=old&tab=1')
    const next = new URLSearchParams('q=new')
    mergeCollectionParams(current, next)
    expect(current.toString()).toBe('q=old&tab=1')
    expect(next.toString()).toBe('q=new')
  })
})

describe('stringifyCollectionParams', () => {
  it('reads back to the same parameters', () => {
    const params = new URLSearchParams()
    params.append('f.title', 'contains:a,b: c@d %3A %2C %40 & = + ü')
    params.append('q', '100% @home, now: yes')
    expect([...new URLSearchParams(stringifyCollectionParams(params)).entries()]).toEqual([...params.entries()])
  })
})

// A small seeded generator (mulberry32), so a failing case repeats.
function createRandom(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (max: number) => Math.floor(next() * max)
  const pick = <T,>(list: readonly T[]): T => list[int(list.length)]
  const chance = (probability: number) => next() < probability
  const subset = <T,>(list: readonly T[]): T[] => {
    const pool = [...list]
    const taken: T[] = []
    const count = int(Math.min(pool.length, 4) + 1)
    for (let i = 0; i < count; i++) taken.push(...pool.splice(int(pool.length), 1))
    return taken
  }
  return {int, pick, chance, subset}
}

type Random = ReturnType<typeof createRandom>

const TEXTS = ['', 'printer', 'a,b', 'x:y', '50% off', 'two words', '@home', 'ünï cödé', '-lead', 'a&b=c', '%2C', ' padded ', '+', '/#?']
const pad = (value: number, length = 2) => String(value).padStart(length, '0')

function randomValue(random: Random, field: FieldDefinition<Task>): string {
  switch (field.type) {
    case 'number':
    case 'currency':
    case 'percent':
    case 'duration':
      return random.pick(['0', '-1', '12.5', '90', '1e3', '0.25', '-0.5'])
    case 'date':
      return random.chance(0.3)
        ? `@${random.pick(['today', 'thisWeek', 'lastMonth', 'last30Days'])}`
        : `20${pad(20 + random.int(10))}-${pad(1 + random.int(12))}-${pad(1 + random.int(28))}`
    case 'month':
      return `2026-${pad(1 + random.int(12))}`
    case 'time':
      return `${pad(random.int(24))}:${pad(random.int(60))}`
    case 'boolean':
      return random.pick(['true', 'false'])
    default:
      return random.pick(TEXTS)
  }
}

function randomCondition(random: Random): FilterCondition {
  const field = random.pick(fields.filter(entry => entry.filterable !== false))
  const operator: FilterOperator = random.pick(FILTER_OPERATORS[field.type])
  const value = () => randomValue(random, field)
  if (operator === 'empty' || operator === 'notEmpty') return {field: field.id, operator, values: []}
  if (operator === 'in' || operator === 'notIn') return {field: field.id, operator, values: Array.from({length: 1 + random.int(3)}, value)}
  if (operator === 'between') {
    if (field.type === 'date' && random.chance(0.3)) return {field: field.id, operator, values: ['@thisMonth']}
    return {field: field.id, operator, values: [value(), value()]}
  }
  return {field: field.id, operator, values: [value()]}
}

const groupableIds = fields.filter(isGroupableField).map(field => field.id)

function randomState(random: Random, base: CollectionState): CollectionState {
  const ids = fields.map(field => field.id)
  const next = {...base}
  if (random.chance(0.5)) next.filters = Array.from({length: random.int(4)}, () => randomCondition(random))
  if (random.chance(0.4)) next.search = random.pick(TEXTS)
  if (random.chance(0.4)) next.sort = random.subset(ids).map(field => ({field, direction: random.pick(['asc', 'desc'] as const)}))
  if (random.chance(0.4)) next.grouping = random.chance(0.3) ? null : random.pick(groupableIds)
  if (random.chance(0.4)) next.columns = random.chance(0.3) ? null : random.subset(ids)
  if (random.chance(0.3)) next.columnSizes = Object.fromEntries(random.subset(ids).map(id => [id, 40 + random.int(1000)]))
  if (random.chance(0.3)) next.density = random.pick(['comfortable', 'compact'] as const)
  if (random.chance(0.3)) next.viewType = random.pick(['table', 'list', 'cards', 'board view'])
  if (random.chance(0.3)) next.display = Object.fromEntries(random.subset(['duration', 'rows', 'a.b', 'ü', 'x y']).map(key => [key, random.pick(TEXTS)]))
  return next
}

describe('round trip', () => {
  const defaultsList: (Partial<CollectionState> | undefined)[] = [undefined, {viewType: 'list', density: 'compact'}, {grouping: 'owner', columns: ['title']}]

  it('reads back every snapshot it wrote', () => {
    const random = createRandom(20260519)
    for (let run = 0; run < 3000; run++) {
      const defaults = random.pick(defaultsList)
      const prefix = random.pick([undefined, 't', 'list.a'])
      const defaultView = random.pick([undefined, 'open', 'mine', 'gone'])
      const noViews = random.chance(0.1)
      // Shipped views and a view of a user, which the address writes with its whole state.
      const available = noViews ? [] : withSaved
      const view = noViews ? null : random.pick(withSaved)
      const base = {...DEFAULT_COLLECTION_STATE, ...defaults, ...view?.state}
      const written: CollectionSnapshot = {
        view: view?.id ?? null,
        state: random.chance(0.15) ? base : randomState(random, base),
        page: random.chance(0.7) ? 1 : 1 + random.int(40),
      }
      const address = {views: available, defaults, defaultView, prefix}
      // With and without the fields: they only decide how short the address is.
      const text = stringifyCollectionParams(serializeCollection(written, random.chance(0.5) ? {...address, fields} : address))
      const read = parseCollection(new URLSearchParams(text), {...address, fields})
      expect(read, `run ${run}: ?${text}`).toEqual(written)
    }
  })

  it('reads back through the parameters of a server page', () => {
    const random = createRandom(7)
    for (let run = 0; run < 500; run++) {
      const view = random.pick(views)
      const base = {...DEFAULT_COLLECTION_STATE, ...view.state}
      const written: CollectionSnapshot = {view: view.id, state: randomState(random, base), page: 1}
      const params = serializeCollection(written, {views})
      const record: Record<string, string | string[]> = {}
      for (const key of new Set(params.keys())) {
        const all = params.getAll(key)
        record[key] = all.length === 1 ? all[0] : all
      }
      const read = parseCollection(record, options)
      // A record groups the conditions by field, so their order is not kept.
      const sorted = (filters: FilterCondition[]) => filters.map(condition => JSON.stringify(condition)).sort()
      expect(sorted(read.state.filters)).toEqual(sorted(written.state.filters))
      expect({...read, state: {...read.state, filters: []}}).toEqual({...written, state: {...written.state, filters: []}})
    }
  })

  it('survives a merge into an address with other parameters', () => {
    const random = createRandom(99)
    for (let run = 0; run < 300; run++) {
      const view = random.pick(views)
      const written: CollectionSnapshot = {view: view.id, state: randomState(random, {...DEFAULT_COLLECTION_STATE, ...view.state}), page: 2}
      const current = new URLSearchParams('tab=list&t.view=mine&t.f.status=in:new&ref=a,b')
      const merged = mergeCollectionParams(current, serializeCollection(written, {views, prefix: 't'}), 't')
      expect(merged.get('tab')).toBe('list')
      expect(merged.get('ref')).toBe('a,b')
      expect(parseCollection(new URLSearchParams(stringifyCollectionParams(merged)), {...options, prefix: 't'})).toEqual(written)
    }
  })
})
