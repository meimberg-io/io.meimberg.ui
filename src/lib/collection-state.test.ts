// @vitest-environment node
import {describe, expect, it} from 'vitest'
import {
  DEFAULT_COLLECTION_STATE,
  defaultViewId,
  diffState,
  filterValues,
  isFilterValid,
  isStateDirty,
  pinnedFiltersOf,
  removeFilter,
  resolveViewState,
  sanitizeCollectionState,
  sanitizeCollectionViews,
  setFilter,
  toggleFilterValue,
} from './collection'
import type {CollectionState, CollectionView, FilterCondition} from './collection'
import {filterDependencyContext, filterOperatorGroup} from './collection-state'
import {defineFields} from './fields'

interface Task {
  id: string
}

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text'},
  {id: 'note', label: 'Note', type: 'text', filterable: false},
  {id: 'status', label: 'Status', type: 'select', options: [{value: 'open', label: 'Open'}, {value: 'done', label: 'Done'}]},
  {id: 'estimate', label: 'Estimate', type: 'duration'},
  {id: 'due', label: 'Due', type: 'date'},
  {id: 'month', label: 'Month', type: 'month'},
  {id: 'start', label: 'Start', type: 'time'},
  {id: 'period', label: 'Period', type: 'dateRange'},
  {id: 'billable', label: 'Billable', type: 'boolean'},
])

const field = (id: string) => fields.find(entry => entry.id === id)!
const state = (partial: Partial<CollectionState> = {}): CollectionState => ({...DEFAULT_COLLECTION_STATE, ...partial})

const open: FilterCondition = {field: 'status', operator: 'in', values: ['open']}
const soon: FilterCondition = {field: 'due', operator: 'between', values: ['@thisWeek']}

describe('resolveViewState', () => {
  const view: CollectionView = {id: 'open', label: 'Open', state: {filters: [open], density: 'compact'}}

  it('falls back to the library defaults without a view', () => {
    expect(resolveViewState(null)).toEqual(DEFAULT_COLLECTION_STATE)
    expect(resolveViewState(undefined)).toEqual(DEFAULT_COLLECTION_STATE)
  })

  it('layers the collection defaults under the view', () => {
    expect(resolveViewState(view, {viewType: 'cards', density: 'comfortable', grouping: 'status'})).toEqual(
      state({filters: [open], density: 'compact', viewType: 'cards', grouping: 'status'}),
    )
  })

  it('ignores keys set to undefined', () => {
    expect(resolveViewState({id: 'a', label: 'A', state: {search: undefined}}, {viewType: undefined})).toEqual(DEFAULT_COLLECTION_STATE)
  })

  it('leaves out a condition on a field the collection does not have, when it knows the fields', () => {
    const stale: CollectionView = {id: 'stale', label: 'Stale', state: {filters: [open, {field: 'retired', operator: 'in', values: ['x']}]}}
    expect(resolveViewState(stale).filters).toHaveLength(2)
    expect(resolveViewState(stale, undefined, {fields}).filters).toEqual([open])
    expect(resolveViewState(null, {filters: [{field: 'retired', operator: 'empty', values: []}]}, {fields}).filters).toEqual([])
  })

  it('keeps the list of conditions of the view when every field is known', () => {
    expect(resolveViewState(view, undefined, {fields}).filters).toBe(view.state.filters)
  })

  it('takes no pinned filters of the defaults into the state', () => {
    const resolved = resolveViewState(view, {viewType: 'cards', pinnedFilters: ['status']})
    expect(resolved).toEqual(state({filters: [open], density: 'compact', viewType: 'cards'}))
    expect(Object.keys(resolved)).not.toContain('pinnedFilters')
  })
})

describe('pinnedFiltersOf', () => {
  const defaults = {pinnedFilters: ['status', 'due']}

  it('takes the list of the view, else the one of the defaults, else none', () => {
    expect(pinnedFiltersOf({id: 'a', label: 'A', state: {}, pinnedFilters: ['billable']}, defaults)).toEqual(['billable'])
    expect(pinnedFiltersOf({id: 'b', label: 'B', state: {}}, defaults)).toEqual(['status', 'due'])
    expect(pinnedFiltersOf({id: 'c', label: 'C', state: {}})).toEqual([])
  })

  it('lets an empty list of the view pin nothing, and takes the defaults without a view', () => {
    expect(pinnedFiltersOf({id: 'a', label: 'A', state: {}, pinnedFilters: []}, defaults)).toEqual([])
    expect(pinnedFiltersOf(null, defaults)).toEqual(['status', 'due'])
  })

  it('returns a list of its own', () => {
    const list = pinnedFiltersOf(null, defaults)
    list.push('title')
    expect(defaults.pinnedFilters).toEqual(['status', 'due'])
  })
})

describe('DEFAULT_COLLECTION_STATE', () => {
  it('is frozen with its lists and records, so no state built on it changes it', () => {
    expect(() => DEFAULT_COLLECTION_STATE.filters.push(open)).toThrow(TypeError)
    expect(() => DEFAULT_COLLECTION_STATE.sort.push({field: 'due', direction: 'asc'})).toThrow(TypeError)
    expect(() => {
      DEFAULT_COLLECTION_STATE.columnSizes.title = 1
    }).toThrow(TypeError)
    expect(() => {
      DEFAULT_COLLECTION_STATE.display.duration = 'decimal'
    }).toThrow(TypeError)
    expect(() => {
      DEFAULT_COLLECTION_STATE.search = 'x'
    }).toThrow(TypeError)
    expect(resolveViewState(null)).toEqual({filters: [], search: '', sort: [], grouping: null, columns: null, columnSizes: {}, density: 'comfortable', viewType: 'table', display: {}})
  })
})

describe('defaultViewId', () => {
  const views: CollectionView[] = [{id: 'a', label: 'A', state: {}}, {id: 'b', label: 'B', state: {}}]

  it('takes the named view when it exists, else the first', () => {
    expect(defaultViewId(views, 'b')).toBe('b')
    expect(defaultViewId(views, 'gone')).toBe('a')
    expect(defaultViewId(views)).toBe('a')
    expect(defaultViewId([])).toBeNull()
  })
})

describe('diffState', () => {
  it('is empty for equal states', () => {
    expect(diffState(state(), state())).toEqual({})
    expect(isStateDirty(state(), state())).toBe(false)
  })

  it('returns the keys that differ with the values of the state', () => {
    const changed = state({search: 'printer', grouping: 'status', density: 'compact', viewType: 'cards', display: {duration: 'decimal'}})
    expect(diffState(changed, state())).toEqual({
      search: 'printer',
      grouping: 'status',
      density: 'compact',
      viewType: 'cards',
      display: {duration: 'decimal'},
    })
    expect(isStateDirty(changed, state())).toBe(true)
  })

  it('ignores the order of filters and of the values of a set operator', () => {
    const a = state({filters: [open, soon, {field: 'status', operator: 'notIn', values: ['x', 'y']}]})
    const b = state({filters: [{field: 'status', operator: 'notIn', values: ['y', 'x']}, soon, open]})
    expect(diffState(a, b)).toEqual({})
  })

  it('reads the values of a range by position', () => {
    const a = state({filters: [{field: 'estimate', operator: 'between', values: ['30', '60']}]})
    const b = state({filters: [{field: 'estimate', operator: 'between', values: ['60', '30']}]})
    expect(Object.keys(diffState(a, b))).toEqual(['filters'])
  })

  it('counts a repeated condition', () => {
    expect(isStateDirty(state({filters: [open, open]}), state({filters: [open]}))).toBe(true)
  })

  it('respects the order of sort entries', () => {
    const a = state({sort: [{field: 'due', direction: 'desc'}, {field: 'title', direction: 'asc'}]})
    const b = state({sort: [{field: 'title', direction: 'asc'}, {field: 'due', direction: 'desc'}]})
    expect(diffState(a, b)).toEqual({sort: a.sort})
    expect(isStateDirty(a, state({sort: [...a.sort]}))).toBe(false)
  })

  it('treats a column list of every field in definition order as all columns when the fields are known', () => {
    const all = fields.map(entry => entry.id)
    expect(isStateDirty(state({columns: all}), state({columns: null}))).toBe(true)
    expect(isStateDirty(state({columns: all}), state({columns: null}), {fields})).toBe(false)
    expect(isStateDirty(state({columns: null}), state({columns: all}), {fields})).toBe(false)
    expect(isStateDirty(state({columns: [...all].reverse()}), state({columns: null}), {fields})).toBe(true)
    expect(diffState(state({columns: null}), state({columns: ['title']}))).toEqual({columns: null})
  })

  it('counts only the fields that may be a column as all columns', () => {
    const withHidden = [...fields, {id: 'derived', label: 'Derived', type: 'text' as const, column: false as const}]
    const columns = fields.map(entry => entry.id)
    expect(isStateDirty(state({columns}), state({columns: null}), {fields: withHidden})).toBe(false)
    expect(isStateDirty(state({columns: [...columns, 'derived']}), state({columns: null}), {fields: withHidden})).toBe(true)
  })

  it('leaves out the conditions on a field whose filters belong to the page (gap 140)', () => {
    const tag: FilterCondition = {field: 'tags', operator: 'all', values: ['print']}
    const other: FilterCondition = {field: 'status', operator: 'in', values: ['open']}
    const withPage = [...fields, {id: 'tags', label: 'Tags', type: 'text' as const, filterScope: 'page' as const}]
    expect(isStateDirty(state({filters: [tag]}), state(), {fields: withPage})).toBe(false)
    expect(isStateDirty(state({filters: [tag, other]}), state({filters: [other]}), {fields: withPage})).toBe(false)
    expect(isStateDirty(state({filters: [tag]}), state(), {fields})).toBe(true)
    expect(isStateDirty(state({filters: [tag, other]}), state(), {fields: withPage})).toBe(true)
  })

  it('compares display options by key', () => {
    expect(isStateDirty(state({display: {a: '1', b: '2'}}), state({display: {b: '2', a: '1'}}))).toBe(false)
    expect(isStateDirty(state({display: {a: '1'}}), state({display: {a: '1', b: '2'}}))).toBe(true)
    expect(isStateDirty(state({display: {a: '1'}}), state({display: {b: '1'}}))).toBe(true)
  })
})

describe('column widths in the state', () => {
  it('is no width by default and part of what a view resolves to', () => {
    expect(resolveViewState(null).columnSizes).toEqual({})
    expect(resolveViewState({id: 'wide', label: 'Wide', state: {columnSizes: {title: 320}}}, {columnSizes: {due: 96}}).columnSizes).toEqual({title: 320})
    expect(resolveViewState({id: 'plain', label: 'Plain', state: {}}, {columnSizes: {due: 96}}).columnSizes).toEqual({due: 96})
  })

  it('makes a state dirty when a width differs, whatever the order of the entries', () => {
    const base = state({columnSizes: {title: 320, due: 96}})
    expect(diffState(state({columnSizes: {due: 96, title: 320}}), base)).toEqual({})
    expect(diffState(state({columnSizes: {title: 300, due: 96}}), base)).toEqual({columnSizes: {title: 300, due: 96}})
    expect(diffState(state({columnSizes: {title: 320}}), base)).toEqual({columnSizes: {title: 320}})
    expect(isStateDirty(state(), base)).toBe(true)
  })
})

describe('isFilterValid', () => {
  it.each<[string, FilterCondition['operator'], string[], boolean]>([
    ['title', 'contains', ['a'], true],
    ['title', 'contains', [''], true],
    ['title', 'contains', [], false],
    ['title', 'in', ['a'], false],
    ['note', 'contains', ['a'], false],
    ['status', 'in', ['open', 'retired'], true],
    ['status', 'in', ['@me'], true],
    ['status', 'in', [], false],
    ['status', 'empty', [], true],
    ['status', 'empty', ['open'], false],
    ['estimate', 'gt', ['90'], true],
    ['estimate', 'gt', ['-1.5'], true],
    ['estimate', 'gt', ['ninety'], false],
    ['estimate', 'gt', [''], false],
    ['estimate', 'between', ['30', '60'], true],
    ['estimate', 'between', ['30'], false],
    ['due', 'eq', ['2026-05-19'], true],
    ['due', 'eq', ['@thisWeek'], true],
    ['due', 'eq', ['@someday'], false],
    ['due', 'lt', ['@me'], false],
    ['due', 'between', ['@someday'], false],
    ['due', 'between', ['2026-05-01', '@someday'], false],
    ['due', 'between', ['2026-05-01', '@today'], true],
    ['due', 'eq', ['19.05.2026'], false],
    ['due', 'eq', ['2026-13-01'], false],
    ['due', 'between', ['2026-05-01', '2026-05-31'], true],
    ['due', 'between', ['@lastMonth'], true],
    ['due', 'between', ['2026-05-01'], false],
    ['due', 'lte', ['2026-05-19'], true],
    ['due', 'gte', ['@nextWeek'], true],
    ['due', 'lte', ['2026-05-19', '2026-05-20'], false],
    ['due', 'neq', ['2026-05-19'], false],
    ['month', 'eq', ['2026-05'], true],
    ['month', 'eq', ['2026-5'], false],
    ['start', 'gt', ['09:30'], true],
    ['start', 'gt', ['9:30'], false],
    ['period', 'notEmpty', [], true],
    ['period', 'eq', ['2026-05-19'], false],
    ['billable', 'is', ['true'], true],
    ['billable', 'is', ['yes'], false],
    ['billable', 'is', ['true', 'false'], false],
  ])('%s %s %j is valid: %s', (id, operator, values, expected) => {
    expect(isFilterValid({field: id, operator, values}, field(id))).toBe(expected)
  })

  it('rejects a condition that names another field', () => {
    expect(isFilterValid(open, field('title'))).toBe(false)
  })

  describe('the types of S-04', () => {
    const recordFields = defineFields<Task>([
      {id: 'notes', label: 'Notes', type: 'richText'},
      {id: 'files', label: 'Files', type: 'files'},
      {id: 'tags', label: 'Tags', type: 'multiSelect', options: [], create: label => ({value: label, label})},
    ])
    const recordField = (id: string) => recordFields.find(entry => entry.id === id)!
    it.each<[string, FilterCondition['operator'], string[], boolean]>([
      ['notes', 'contains', ['pump'], true],
      ['notes', 'notContains', ['pump'], true],
      ['notes', 'empty', [], true],
      ['notes', 'eq', ['pump'], false],
      ['notes', 'contains', [], false],
      ['files', 'empty', [], true],
      ['files', 'notEmpty', [], true],
      ['files', 'notEmpty', ['x'], false],
      ['files', 'contains', ['offer'], false],
      ['files', 'in', ['f1'], false],
      ['tags', 'in', ['night shift'], true],
      ['tags', 'notIn', ['night shift', 'urgent'], true],
    ])('%s %s %j is valid: %s', (id, operator, values, expected) => {
      expect(isFilterValid({field: id, operator, values}, recordField(id))).toBe(expected)
    })
  })
})

describe('filter edits', () => {
  it('reads the values of a condition', () => {
    expect(filterValues([open], 'status')).toEqual(['open'])
    expect(filterValues([open], 'status', 'notIn')).toEqual([])
    expect(filterValues([], 'status')).toEqual([])
  })

  it('toggles a value and drops the condition with its last value', () => {
    const one = toggleFilterValue([], 'status', 'open')
    expect(one).toEqual([{field: 'status', operator: 'in', values: ['open']}])
    const two = toggleFilterValue(one, 'status', 'done')
    expect(two).toEqual([{field: 'status', operator: 'in', values: ['open', 'done']}])
    expect(toggleFilterValue(two, 'status', 'open')).toEqual([{field: 'status', operator: 'in', values: ['done']}])
    expect(toggleFilterValue(one, 'status', 'open')).toEqual([])
  })

  it('keeps the conditions of other fields and operators when toggling', () => {
    const filters = toggleFilterValue([soon, open], 'status', 'done', 'notIn')
    expect(filters).toEqual([soon, open, {field: 'status', operator: 'notIn', values: ['done']}])
  })

  it('does not change its input', () => {
    const input = [open]
    toggleFilterValue(input, 'status', 'done')
    setFilter(input, {field: 'status', operator: 'notIn', values: ['done']})
    removeFilter(input, 0)
    expect(input).toEqual([{field: 'status', operator: 'in', values: ['open']}])
  })

  it('groups the operators that replace each other', () => {
    expect(filterOperatorGroup('in')).toBe(filterOperatorGroup('notIn'))
    expect(filterOperatorGroup('gt')).toBe(filterOperatorGroup('gte'))
    expect(filterOperatorGroup('gt')).not.toBe(filterOperatorGroup('lt'))
    expect(filterOperatorGroup('eq')).toBe(filterOperatorGroup('between'))
  })

  it('sets a condition in place of the one in its operator group', () => {
    const excluded: FilterCondition = {field: 'status', operator: 'notIn', values: ['done']}
    expect(setFilter([open, soon], excluded)).toEqual([excluded, soon])
    expect(setFilter([soon], excluded)).toEqual([soon, excluded])
  })

  it('keeps a lower and an upper bound side by side', () => {
    const lower: FilterCondition = {field: 'estimate', operator: 'gt', values: ['30']}
    const upper: FilterCondition = {field: 'estimate', operator: 'lte', values: ['90']}
    const both = setFilter(setFilter([], lower), upper)
    expect(both).toEqual([lower, upper])
    expect(setFilter(both, {field: 'estimate', operator: 'gte', values: ['45']})).toEqual([
      {field: 'estimate', operator: 'gte', values: ['45']},
      upper,
    ])
  })

  it('collapses several conditions of one group into the one set', () => {
    const a: FilterCondition = {field: 'due', operator: 'eq', values: ['2026-05-19']}
    const b: FilterCondition = {field: 'due', operator: 'between', values: ['2026-05-01', '2026-05-31']}
    expect(setFilter([a, open, b], soon)).toEqual([soon, open])
  })

  it('removes a condition by index or by value', () => {
    expect(removeFilter([open, soon], 0)).toEqual([soon])
    expect(removeFilter([open, soon], {...soon, values: [...soon.values]})).toEqual([open])
    expect(removeFilter([open, open], open)).toEqual([open])
  })

  it('leaves the list alone when nothing matches', () => {
    const filters = [open]
    expect(removeFilter(filters, 4)).toBe(filters)
    expect(removeFilter(filters, -1)).toBe(filters)
    expect(removeFilter(filters, soon)).toBe(filters)
  })
})

describe('sanitizeCollectionState', () => {
  it('keeps a well-formed state', () => {
    const full: CollectionState = {
      filters: [open, soon],
      search: 'printer',
      sort: [{field: 'due', direction: 'desc'}],
      grouping: 'status',
      columns: ['title', 'due'],
      columnSizes: {title: 320, due: 96},
      density: 'compact',
      viewType: 'cards',
      display: {duration: 'decimal'},
    }
    expect(sanitizeCollectionState(JSON.parse(JSON.stringify(full)))).toEqual(full)
    expect(sanitizeCollectionState({grouping: null, columns: null})).toEqual({grouping: null, columns: null})
  })

  it('drops what has the wrong shape', () => {
    expect(
      sanitizeCollectionState({
        filters: [open, {field: 'status', operator: 'like', values: ['x']}, {field: 'status', operator: 'in', values: [1]}, null, 'x'],
        search: 4,
        sort: [{field: 'due', direction: 'up'}, {field: 'title', direction: 'asc'}],
        grouping: 7,
        columns: ['title', 3],
        columnSizes: {title: 320, due: '96', note: 0, month: 12.5, start: 99999},
        density: 'tiny',
        viewType: '',
        display: {duration: 'decimal', decimals: 2},
        extra: true,
      }),
    ).toEqual({filters: [open], sort: [{field: 'title', direction: 'asc'}], columnSizes: {title: 320}, display: {duration: 'decimal'}})
    expect(sanitizeCollectionState({columnSizes: [320]})).toEqual({})
  })

  it.each([null, undefined, 'text', 3, [], true])('returns an empty state for %j', value => {
    expect(sanitizeCollectionState(value)).toEqual({})
  })
})

describe('sanitizeCollectionViews', () => {
  it('keeps well-formed views and drops the rest', () => {
    expect(
      sanitizeCollectionViews([
        {id: 'a', label: 'Mine', state: {search: 'x'}, pinnedFilters: ['status'], extra: 1},
        {id: 'a', label: 'Duplicate', state: {}},
        {id: 'b', label: 'No state'},
        {id: '', label: 'No id', state: {}},
        {id: 'c', state: {}},
        {id: 'd', label: 'Shipped', state: {}, readonly: true},
        null,
        'view',
      ]),
    ).toEqual([
      {id: 'a', label: 'Mine', state: {search: 'x'}, pinnedFilters: ['status']},
      {id: 'b', label: 'No state', state: {}},
      {id: 'd', label: 'Shipped', state: {}, readonly: true},
    ])
  })

  it.each([null, undefined, {}, 'text', 3])('returns no views for %j', value => {
    expect(sanitizeCollectionViews(value)).toEqual([])
  })
})

describe('filterDependencyContext', () => {
  it('collects what the other field selects with `in`, `eq` and `is`', () => {
    expect(
      filterDependencyContext('team', [
        {field: 'team', operator: 'in', values: ['a', 'b']},
        {field: 'team', operator: 'eq', values: ['b']},
        {field: 'status', operator: 'in', values: ['open']},
      ]),
    ).toEqual({team: ['a', 'b']})
    expect(filterDependencyContext('done', [{field: 'done', operator: 'is', values: ['true']}])).toEqual({done: ['true']})
  })

  it('is null while the other field selects nothing, and for a field that depends on none', () => {
    expect(filterDependencyContext('team', [])).toBeNull()
    expect(filterDependencyContext('team', [{field: 'team', operator: 'notIn', values: ['a']}])).toBeNull()
    expect(filterDependencyContext('team', [{field: 'team', operator: 'empty', values: []}])).toBeNull()
    expect(filterDependencyContext('team', [{field: 'team', operator: 'notEmpty', values: []}])).toBeNull()
    expect(filterDependencyContext(undefined, [{field: 'team', operator: 'in', values: ['a']}])).toBeNull()
  })

  it('reads only the selecting conditions when others stand beside them', () => {
    expect(
      filterDependencyContext('team', [
        {field: 'team', operator: 'in', values: ['a']},
        {field: 'team', operator: 'notEmpty', values: []},
      ]),
    ).toEqual({team: ['a']})
  })
})
