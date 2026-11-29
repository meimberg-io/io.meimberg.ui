import {describe, expect, expectTypeOf, it, vi} from 'vitest'
import {act, renderHook} from '@testing-library/react'
import {useState, type ReactNode} from 'react'
import {enUS} from 'date-fns/locale'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {applyFilters, DEFAULT_COLLECTION_STATE, orderRows, resolveFilterTokens, weekStartOf} from '../lib/collection'
import type {CollectionSnapshot, CollectionView, WeekStart} from '../lib/collection'
import {defineFields} from '../lib/fields'
import {CollectionProvider, useCollectionContext} from './collection-context'
import {useCollection, type CollectionStart, type UseCollectionOptions} from './use-collection'

interface Task {
  id: string
  title: string
  status: string
  due: string
  estimate: number
}

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text', primary: true},
  {id: 'status', label: 'Status', type: 'select', options: [{value: 'new', label: 'New'}, {value: 'active', label: 'In progress'}, {value: 'done', label: 'Done'}]},
  {id: 'due', label: 'Due', type: 'date'},
  {id: 'estimate', label: 'Estimate', type: 'duration'},
])

const rows: Task[] = [
  {id: '1', title: 'Replace printer toner', status: 'new', due: '2026-05-18', estimate: 30},
  {id: '2', title: 'Update router firmware', status: 'active', due: '2026-05-20', estimate: 90},
  {id: '3', title: 'Renew licence', status: 'done', due: '2026-04-30', estimate: 60},
  {id: '4', title: 'Order printer paper', status: 'active', due: '2026-06-02', estimate: 15},
]

const views: CollectionView[] = [
  {id: 'all', label: 'All', state: {}},
  {id: 'open', label: 'Open', state: {filters: [{field: 'status', operator: 'in', values: ['new', 'active']}], grouping: 'status'}, pinnedFilters: ['status']},
]

const getRowId = (row: Task) => row.id
const base: UseCollectionOptions<Task> = {id: 'tasks', fields, rows, getRowId, views}
const ids = (list: Task[]) => list.map(row => row.id)

function setup(options: Partial<UseCollectionOptions<Task>> = {}) {
  return renderHook((props: Partial<UseCollectionOptions<Task>>) => useCollection({...base, ...props}), {initialProps: options})
}

/** A collection whose snapshot and user views live in the test, like an app that keeps them in the address and a store. */
function setupControlled(options: Partial<UseCollectionOptions<Task>> = {}, initialUserViews: CollectionView[] = []) {
  const onSnapshotChange = vi.fn()
  const onUserViewsChange = vi.fn()
  const hook = renderHook(() => {
    const [userViews, setUserViews] = useState(initialUserViews)
    const [snapshot, setSnapshot] = useState<CollectionSnapshot | undefined>(undefined)
    return useCollection({
      ...base,
      ...options,
      userViews,
      onUserViewsChange: next => {
        onUserViewsChange(next)
        setUserViews(next)
      },
      snapshot,
      onSnapshotChange: next => {
        onSnapshotChange(next)
        setSnapshot(next)
      },
    })
  })
  return {...hook, onSnapshotChange, onUserViewsChange}
}

describe('useCollection', () => {
  describe('initial state', () => {
    it('opens with the first view in its own state', () => {
      const {result} = setup()
      expect(result.current.id).toBe('tasks')
      expect(result.current.mode).toBe('client')
      expect(result.current.snapshot).toEqual({view: 'all', state: DEFAULT_COLLECTION_STATE, page: 1})
      expect(result.current.state).toBe(result.current.snapshot.state)
      expect(result.current.activeView?.id).toBe('all')
      expect(result.current.baseState).toEqual(DEFAULT_COLLECTION_STATE)
      expect(result.current.dirty).toBe(false)
      expect(result.current.loading).toBe(false)
      expect(result.current.error).toBeNull()
    })

    it('opens with the named default view', () => {
      const {result} = setup({defaultView: 'open'})
      expect(result.current.snapshot.view).toBe('open')
      expect(result.current.state.grouping).toBe('status')
      expect(ids(result.current.rows)).toEqual(['1', '2', '4'])
    })

    it('works without views', () => {
      const {result} = setup({views: undefined})
      expect(result.current.snapshot.view).toBeNull()
      expect(result.current.activeView).toBeNull()
      expect(result.current.views).toEqual([])
      act(() => result.current.setSearch('printer'))
      expect(result.current.dirty).toBe(true)
      act(() => result.current.resetToView())
      expect(result.current.state).toEqual(DEFAULT_COLLECTION_STATE)
    })

    it('takes the first view type as the default and lets the defaults override it', () => {
      expect(setup({viewTypes: ['cards', 'table']}).result.current.state.viewType).toBe('cards')
      expect(setup({viewTypes: ['cards', 'table']}).result.current.viewTypes).toEqual(['cards', 'table'])
      expect(setup({viewTypes: ['cards', 'table'], defaults: {viewType: 'table'}}).result.current.state.viewType).toBe('table')
      expect(setup().result.current.viewTypes).toEqual(['table'])
    })

    it('layers the defaults under every view', () => {
      const {result} = setup({defaults: {density: 'compact'}, defaultView: 'open'})
      expect(result.current.baseState.density).toBe('compact')
      expect(result.current.baseState.grouping).toBe('status')
      expect(result.current.dirty).toBe(false)
    })

    it('lists shipped views as readonly before the views of the user', () => {
      const mine: CollectionView = {id: 'mine', label: 'Mine', state: {}}
      const shadow: CollectionView = {id: 'all', label: 'Shadow', state: {}}
      const {result} = setup({userViews: [mine, shadow]})
      expect(result.current.views.map(view => [view.id, view.label, view.readonly === true])).toEqual([
        ['all', 'All', true],
        ['open', 'Open', true],
        ['mine', 'Mine', false],
      ])
    })
  })

  describe('setters', () => {
    it('changes the state and marks it dirty', () => {
      const {result} = setup()
      act(() => result.current.setSearch('printer'))
      expect(result.current.state.search).toBe('printer')
      expect(result.current.dirty).toBe(true)
      expect(result.current.baseState.search).toBe('')
      act(() => result.current.setSearch(''))
      expect(result.current.dirty).toBe(false)
    })

    it('sets every part of the state', () => {
      const {result} = setup()
      act(() => {
        result.current.setFilters([{field: 'status', operator: 'in', values: ['done']}])
        result.current.setSort([{field: 'due', direction: 'desc'}])
        result.current.setGrouping('status')
        result.current.setColumns(['title', 'due'])
        result.current.setColumnSizes({title: 320})
        result.current.setDensity('compact')
        result.current.setViewType('cards')
        result.current.setDisplay('duration', 'decimal')
        result.current.setDisplay('rows', '5')
      })
      expect(result.current.state).toEqual({
        filters: [{field: 'status', operator: 'in', values: ['done']}],
        search: '',
        sort: [{field: 'due', direction: 'desc'}],
        grouping: 'status',
        columns: ['title', 'due'],
        columnSizes: {title: 320},
        density: 'compact',
        viewType: 'cards',
        display: {duration: 'decimal', rows: '5'},
      })
      act(() => result.current.setDisplay('rows', null))
      expect(result.current.state.display).toEqual({duration: 'decimal'})
    })

    it('toggles a filter value', () => {
      const {result} = setup()
      act(() => result.current.toggleFilterValue('status', 'new'))
      act(() => result.current.toggleFilterValue('status', 'done'))
      expect(result.current.state.filters).toEqual([{field: 'status', operator: 'in', values: ['new', 'done']}])
      act(() => result.current.toggleFilterValue('status', 'new'))
      act(() => result.current.toggleFilterValue('status', 'done'))
      expect(result.current.state.filters).toEqual([])
      act(() => result.current.toggleFilterValue('status', 'done', 'notIn'))
      expect(result.current.state.filters).toEqual([{field: 'status', operator: 'notIn', values: ['done']}])
    })

    it('does not count a column list of all fields as a deviation', () => {
      const {result} = setup()
      act(() => result.current.setColumns(fields.map(field => field.id)))
      expect(result.current.dirty).toBe(false)
      act(() => result.current.setColumns(['title']))
      expect(result.current.dirty).toBe(true)
    })

    it.each<[string, (collection: ReturnType<typeof setup>['result']['current']) => void]>([
      ['filters', collection => collection.setFilters([{field: 'status', operator: 'in', values: ['done']}])],
      ['a toggled filter value', collection => collection.toggleFilterValue('status', 'done')],
      ['search', collection => collection.setSearch('printer')],
      ['sort', collection => collection.setSort([{field: 'due', direction: 'asc'}])],
      ['grouping', collection => collection.setGrouping('status')],
      ['the view', collection => collection.setView('open')],
      ['a reset to the view', collection => collection.resetToView()],
    ])('returns to page 1 when %s changes', (_, change) => {
      const {result} = setup()
      act(() => result.current.setPage(3))
      expect(result.current.snapshot.page).toBe(3)
      act(() => change(result.current))
      expect(result.current.snapshot.page).toBe(1)
    })

    it.each<[string, (collection: ReturnType<typeof setup>['result']['current']) => void]>([
      ['columns', collection => collection.setColumns(['title'])],
      ['density', collection => collection.setDensity('compact')],
      ['view type', collection => collection.setViewType('cards')],
      ['a display option', collection => collection.setDisplay('duration', 'decimal')],
    ])('stays on the page when %s changes', (_, change) => {
      const {result} = setup()
      act(() => result.current.setPage(3))
      act(() => change(result.current))
      expect(result.current.snapshot.page).toBe(3)
    })

    it('keeps the page a positive integer', () => {
      const {result} = setup()
      act(() => result.current.setPage(2.7))
      expect(result.current.snapshot.page).toBe(2)
      act(() => result.current.setPage(0))
      expect(result.current.snapshot.page).toBe(1)
      act(() => result.current.setPage(Number.NaN))
      expect(result.current.snapshot.page).toBe(1)
    })

    it('keeps the snapshot when a setter changes nothing', () => {
      const onSnapshotChange = vi.fn()
      const {result} = setup({onSnapshotChange})
      const before = result.current.snapshot
      act(() => {
        result.current.setSearch('')
        result.current.setGrouping(null)
        result.current.setDensity('comfortable')
        result.current.setPage(1)
        result.current.setDisplay('rows', null)
      })
      expect(result.current.snapshot).toBe(before)
      expect(onSnapshotChange).not.toHaveBeenCalled()
    })
  })

  describe('views', () => {
    it('activates a view and resets the state to it', () => {
      const {result} = setup()
      act(() => result.current.setSearch('printer'))
      act(() => result.current.setView('open'))
      expect(result.current.snapshot.view).toBe('open')
      expect(result.current.activeView?.label).toBe('Open')
      expect(result.current.state).toEqual({...DEFAULT_COLLECTION_STATE, ...views[1].state})
      expect(result.current.dirty).toBe(false)
    })

    it('ignores an unknown view', () => {
      const {result} = setup()
      const before = result.current.snapshot
      act(() => result.current.setView('gone'))
      expect(result.current.snapshot).toBe(before)
    })

    it('resets a changed state to the active view', () => {
      const {result} = setup({defaultView: 'open'})
      act(() => {
        result.current.setFilters([])
        result.current.setGrouping(null)
      })
      expect(result.current.dirty).toBe(true)
      act(() => result.current.resetToView())
      expect(result.current.state).toEqual(result.current.baseState)
      expect(result.current.dirty).toBe(false)
    })

    it('offers no view actions without a place to save', () => {
      const {result} = setup({userViews: [{id: 'mine', label: 'Mine', state: {}}]})
      expect(result.current.saveView).toBeUndefined()
      expect(result.current.saveViewAs).toBeUndefined()
      expect(result.current.renameView).toBeUndefined()
      expect(result.current.deleteView).toBeUndefined()
    })

    it('saves the state as a new view and activates it', () => {
      const {result, onUserViewsChange} = setupControlled({defaultView: 'open'})
      act(() => result.current.setSearch('printer'))
      let created = ''
      act(() => {
        created = result.current.saveViewAs!('  Printers  ')
      })
      expect(created).toMatch(/^view-/)
      expect(onUserViewsChange).toHaveBeenCalledTimes(1)
      expect(onUserViewsChange.mock.calls[0][0]).toEqual([
        {id: created, label: 'Printers', state: {...DEFAULT_COLLECTION_STATE, ...views[1].state, search: 'printer'}, pinnedFilters: ['status']},
      ])
      expect(result.current.snapshot.view).toBe(created)
      expect(result.current.activeView?.label).toBe('Printers')
      expect(result.current.activeView?.readonly).toBeUndefined()
      expect(result.current.state.search).toBe('printer')
      expect(result.current.dirty).toBe(false)
      expect(result.current.views.map(view => view.id)).toEqual(['all', 'open', created])
    })

    it('gives every saved view an id of its own', () => {
      const {result} = setupControlled()
      const created: string[] = []
      act(() => {
        created.push(result.current.saveViewAs!('One'), result.current.saveViewAs!('Two'))
      })
      act(() => {
        created.push(result.current.saveViewAs!('Three'))
      })
      expect(new Set(created).size).toBe(3)
      expect(result.current.views.map(view => view.label)).toEqual(['All', 'Open', 'One', 'Two', 'Three'])
      expect(result.current.snapshot.view).toBe(created[2])
    })

    it('overwrites the active view of the user', () => {
      const mine: CollectionView = {id: 'mine', label: 'Mine', state: {search: 'toner'}, pinnedFilters: ['status']}
      const {result, onUserViewsChange} = setupControlled({}, [mine])
      act(() => result.current.setView('mine'))
      act(() => result.current.setSearch('paper'))
      expect(result.current.dirty).toBe(true)
      act(() => result.current.saveView!())
      expect(onUserViewsChange).toHaveBeenLastCalledWith([
        {id: 'mine', label: 'Mine', state: {...DEFAULT_COLLECTION_STATE, search: 'paper'}, pinnedFilters: ['status']},
      ])
      expect(result.current.dirty).toBe(false)
      expect(result.current.baseState.search).toBe('paper')
    })

    it('renames and deletes a view of the user', () => {
      const mine: CollectionView = {id: 'mine', label: 'Mine', state: {search: 'toner'}}
      const other: CollectionView = {id: 'other', label: 'Other', state: {}}
      const {result, onUserViewsChange} = setupControlled({}, [mine, other])
      act(() => result.current.renameView!('mine', ' Toner '))
      expect(result.current.views.find(view => view.id === 'mine')?.label).toBe('Toner')
      act(() => result.current.deleteView!('other'))
      expect(onUserViewsChange).toHaveBeenLastCalledWith([{id: 'mine', label: 'Toner', state: {search: 'toner'}}])
      expect(result.current.snapshot.view).toBe('all')
    })

    it('falls back to the default view when the active view is deleted', () => {
      const mine: CollectionView = {id: 'mine', label: 'Mine', state: {search: 'toner'}}
      const {result} = setupControlled({defaultView: 'open'}, [mine])
      act(() => result.current.setView('mine'))
      act(() => result.current.setPage(2))
      act(() => result.current.deleteView!('mine'))
      expect(result.current.snapshot).toEqual({view: 'open', state: {...DEFAULT_COLLECTION_STATE, ...views[1].state}, page: 1})
      expect(result.current.views.map(view => view.id)).toEqual(['all', 'open'])
    })

    it('leaves a condition of a stored view on a field the collection no longer has out of the state', () => {
      const stale: CollectionView = {
        id: 'stale',
        label: 'Stale',
        state: {filters: [{field: 'retired', operator: 'in', values: ['x']}, {field: 'status', operator: 'in', values: ['done']}]},
      }
      const {result} = setup({userViews: [stale], onUserViewsChange: () => {}, defaultSnapshot: {view: 'stale'}, viewCounts: true})
      expect(result.current.state.filters).toEqual([{field: 'status', operator: 'in', values: ['done']}])
      expect(result.current.baseState.filters).toEqual([{field: 'status', operator: 'in', values: ['done']}])
      expect(result.current.dirty).toBe(false)
      expect(result.current.viewCounts?.stale).toBe(1)
      act(() => result.current.setView('all'))
      act(() => result.current.setView('stale'))
      expect(result.current.state.filters).toEqual([{field: 'status', operator: 'in', values: ['done']}])
      act(() => result.current.setSearch('x'))
      act(() => result.current.resetToView())
      expect(result.current.state.filters).toEqual([{field: 'status', operator: 'in', values: ['done']}])
    })

    it('never touches a readonly view', () => {
      const shared: CollectionView = {id: 'shared', label: 'Shared', state: {}, readonly: true}
      const {result, onUserViewsChange} = setupControlled({}, [shared])
      act(() => result.current.setSearch('printer'))
      act(() => {
        result.current.saveView!()
        result.current.renameView!('all', 'Everything')
        result.current.deleteView!('open')
        result.current.renameView!('shared', 'Ours')
        result.current.deleteView!('shared')
        result.current.renameView!('gone', 'x')
        result.current.deleteView!('gone')
      })
      act(() => result.current.setView('shared'))
      act(() => result.current.setSearch('paper'))
      act(() => result.current.saveView!())
      expect(onUserViewsChange).not.toHaveBeenCalled()
      expect(result.current.views.map(view => view.label)).toEqual(['All', 'Open', 'Shared'])
    })

    it('falls back to the default view when the active view disappears', () => {
      const mine: CollectionView = {id: 'mine', label: 'Mine', state: {search: 'toner'}}
      const {result, rerender} = setup({userViews: [mine], snapshot: {view: 'mine', state: {...DEFAULT_COLLECTION_STATE, search: 'toner'}, page: 1}})
      expect(result.current.activeView?.id).toBe('mine')
      expect(result.current.dirty).toBe(false)
      rerender({userViews: [], snapshot: {view: 'mine', state: {...DEFAULT_COLLECTION_STATE, search: 'toner'}, page: 1}})
      expect(result.current.activeView?.id).toBe('all')
      expect(result.current.snapshot.view).toBe('all')
      expect(result.current.dirty).toBe(true)
    })
  })

  describe('pinned filters', () => {
    it('takes the pinned filters of the active view, else those of the defaults, and keeps none in the state', () => {
      const {result} = setup({defaults: {density: 'compact', pinnedFilters: ['due']}})
      expect(result.current.pinnedFilters).toEqual(['due'])
      expect(result.current.state).toEqual({...DEFAULT_COLLECTION_STATE, density: 'compact'})
      expect(result.current.dirty).toBe(false)
      act(() => result.current.setView('open'))
      expect(result.current.pinnedFilters).toEqual(['status'])
    })

    it('keeps the list while it is the same, and gives a collection without defaults none', () => {
      const {result, rerender} = setup({defaults: {pinnedFilters: ['due']}})
      const first = result.current.pinnedFilters
      rerender({defaults: {pinnedFilters: ['due']}})
      expect(result.current.pinnedFilters).toBe(first)
      rerender({defaults: undefined})
      expect(result.current.pinnedFilters).toEqual([])
    })

    it('lets a view saved from a view that takes the defaults take them as well', () => {
      const {result, onUserViewsChange} = setupControlled({defaults: {pinnedFilters: ['due']}})
      act(() => void result.current.saveViewAs!('Everything'))
      expect(onUserViewsChange.mock.calls[0][0][0]).not.toHaveProperty('pinnedFilters')
      expect(result.current.pinnedFilters).toEqual(['due'])
    })
  })

  describe('rows', () => {
    it('filters and searches in client mode', () => {
      const {result} = setup()
      expect(result.current.rows).toBe(rows)
      act(() => result.current.toggleFilterValue('status', 'active'))
      expect(ids(result.current.rows)).toEqual(['2', '4'])
      act(() => result.current.setSearch('PRINTER'))
      expect(ids(result.current.rows)).toEqual(['4'])
      expect(result.current.total).toBe(1)
      expect(result.current.allRows).toBe(rows)
    })

    it('resolves date presets against the given day', () => {
      const {result, rerender} = setup({today: new Date(2026, 4, 20)})
      act(() => result.current.setFilters([{field: 'due', operator: 'eq', values: ['@thisWeek']}]))
      expect(ids(result.current.rows)).toEqual(['1', '2'])
      rerender({today: new Date(2026, 5, 3)})
      expect(ids(result.current.rows)).toEqual(['4'])
    })

    it('reads the week from the date locale, which a server reads with `weekStartOf`', () => {
      // A Sunday. Without a language package the date locale is en-US, whose week starts on Sunday.
      const sunday = new Date(2026, 4, 17)
      const thisWeek = [{field: 'due', operator: 'eq' as const, values: ['@thisWeek']}]
      const {result} = setup({today: sunday, defaultSnapshot: {state: {filters: thisWeek}}})
      expect(result.current.weekStartsOn).toBe(0)
      expect(ids(result.current.rows)).toEqual(['1', '2'])
      const onServer = (weekStartsOn?: WeekStart) => ids(applyFilters(rows, fields, resolveFilterTokens(thisWeek, {today: sunday, weekStartsOn})))
      expect(onServer(weekStartOf(enUS))).toEqual(['1', '2'])
      // The pure functions start the week on Monday unless told: that Sunday then ends the week before.
      expect(onServer()).toEqual([])

      const german = ({children}: {children: ReactNode}) => <UiI18nProvider {...de}>{children}</UiI18nProvider>
      const inGerman = renderHook(() => useCollection({...base, today: sunday, defaultSnapshot: {state: {filters: thisWeek}}}), {wrapper: german})
      expect(inGerman.result.current.weekStartsOn).toBe(1)
      expect(ids(inGerman.result.current.rows)).toEqual([])
    })

    it('takes the rows as the answer in server mode', () => {
      const page = rows.slice(0, 2)
      const {result} = setup({mode: 'server', rows: page, total: 40})
      act(() => {
        result.current.setSearch('nothing matches this')
        result.current.toggleFilterValue('status', 'done')
      })
      expect(result.current.mode).toBe('server')
      expect(result.current.rows).toBe(page)
      expect(result.current.total).toBe(40)
      expect(setup({mode: 'server', rows: page}).result.current.total).toBe(2)
    })

    it('passes loading and error through', () => {
      const error = {title: 'Could not load', onRetry: () => {}}
      const {result} = setup({loading: true, error})
      expect(result.current.loading).toBe(true)
      expect(result.current.error).toBe(error)
    })
  })

  describe('selection', () => {
    it('selects rows by id', () => {
      const {result} = setup()
      act(() => result.current.setSelection(['3', '1']))
      expect(result.current.selection).toEqual(['3', '1'])
      expect(ids(result.current.selectedRows)).toEqual(['1', '3'])
      act(() => result.current.setSelection(current => [...current, '2']))
      expect(result.current.selection).toEqual(['3', '1', '2'])
      act(() => result.current.clearSelection())
      expect(result.current.selection).toEqual([])
      expect(result.current.selectedRows).toEqual([])
    })

    it('keeps the selection when filters or search hide a selected row', () => {
      const {result} = setup()
      act(() => result.current.setSelection(['1', '3']))
      act(() => {
        result.current.toggleFilterValue('status', 'active')
        result.current.setSearch('router')
      })
      expect(ids(result.current.rows)).toEqual(['2'])
      expect(result.current.selection).toEqual(['1', '3'])
      expect(ids(result.current.selectedRows)).toEqual(['1', '3'])
    })

    it('drops the id of a row that is gone, for good', () => {
      const {result, rerender} = setup()
      act(() => result.current.setSelection(['1', '3']))
      rerender({rows: rows.filter(row => row.id !== '3')})
      expect(result.current.selection).toEqual(['1'])
      expect(ids(result.current.selectedRows)).toEqual(['1'])
      rerender({rows})
      expect(result.current.selection).toEqual(['1'])
    })

    it('keeps the selection while the rows are loading', () => {
      const {result, rerender} = setup()
      act(() => result.current.setSelection(['1', '3']))
      rerender({rows: [], loading: true})
      expect(result.current.selection).toEqual(['1', '3'])
      rerender({rows: rows.slice(0, 2), loading: false})
      expect(result.current.selection).toEqual(['1'])
    })

    it('keeps the selection across pages in server mode', () => {
      const {result, rerender} = setup({mode: 'server', rows: rows.slice(0, 2), total: 4})
      act(() => result.current.setSelection(['1', '2']))
      // The next page arrives: the rows of the first page are not loaded any more.
      rerender({mode: 'server', rows: rows.slice(2), total: 4})
      expect(result.current.selection).toEqual(['1', '2'])
      expect(result.current.selectedRows).toEqual([])
      act(() => result.current.setSelection(current => [...current, '3']))
      expect(result.current.selection).toEqual(['1', '2', '3'])
      expect(ids(result.current.selectedRows)).toEqual(['3'])
      // Back on the first page the rows selected there are loaded again.
      rerender({mode: 'server', rows: rows.slice(0, 2), total: 4})
      expect(result.current.selection).toEqual(['1', '2', '3'])
      expect(ids(result.current.selectedRows)).toEqual(['1', '2'])
    })

    it('keeps the selection in server mode while an answer is pending and after it', () => {
      const {result, rerender} = setup({mode: 'server'})
      act(() => result.current.setSelection(['1', '3']))
      rerender({mode: 'server', rows: [], loading: true})
      expect(result.current.selection).toEqual(['1', '3'])
      rerender({mode: 'server', rows: rows.slice(0, 2), loading: false})
      expect(result.current.selection).toEqual(['1', '3'])
      expect(ids(result.current.selectedRows)).toEqual(['1'])
      act(() => result.current.clearSelection())
      expect(result.current.selection).toEqual([])
    })
  })

  describe('controlled snapshot', () => {
    it('shows the snapshot it is given and reports changes without applying them', () => {
      const onSnapshotChange = vi.fn()
      const given: CollectionSnapshot = {view: 'open', state: {...DEFAULT_COLLECTION_STATE, search: 'printer'}, page: 2}
      const {result, rerender} = setup({snapshot: given, onSnapshotChange})
      expect(result.current.snapshot).toEqual(given)
      expect(result.current.dirty).toBe(true)
      expect(ids(result.current.rows)).toEqual(['1', '4'])

      act(() => result.current.setSearch('router'))
      expect(onSnapshotChange).toHaveBeenCalledWith({view: 'open', state: {...DEFAULT_COLLECTION_STATE, search: 'router'}, page: 1})
      expect(result.current.state.search).toBe('printer')

      rerender({snapshot: onSnapshotChange.mock.calls[0][0], onSnapshotChange})
      expect(result.current.state.search).toBe('router')
      expect(result.current.snapshot.page).toBe(1)
    })

    it('builds a second change in one event on the first', () => {
      const {result, onSnapshotChange} = setupControlled()
      act(() => {
        result.current.setSearch('printer')
        result.current.toggleFilterValue('status', 'active')
        result.current.setDensity('compact')
      })
      expect(onSnapshotChange).toHaveBeenCalledTimes(3)
      expect(result.current.state).toEqual({
        ...DEFAULT_COLLECTION_STATE,
        search: 'printer',
        filters: [{field: 'status', operator: 'in', values: ['active']}],
        density: 'compact',
      })
    })

    it('builds the next change on what the owner passes, not on a change the owner did not take over', async () => {
      const onSnapshotChange = vi.fn()
      const given: CollectionSnapshot = {view: 'all', state: DEFAULT_COLLECTION_STATE, page: 1}
      const {result} = setup({snapshot: given, onSnapshotChange})
      // Two events: the owner keeps its snapshot after the first.
      await act(async () => result.current.setSearch('rejected'))
      await act(async () => result.current.setDensity('compact'))
      expect(onSnapshotChange).toHaveBeenLastCalledWith({view: 'all', state: {...DEFAULT_COLLECTION_STATE, density: 'compact'}, page: 1})
      // Within one event a second change still builds on the first.
      await act(async () => {
        result.current.setSearch('printer')
        result.current.setGrouping('status')
      })
      expect(onSnapshotChange).toHaveBeenLastCalledWith({view: 'all', state: {...DEFAULT_COLLECTION_STATE, search: 'printer', grouping: 'status'}, page: 1})
    })

    it('reports changes of an uncontrolled collection as well', () => {
      const onSnapshotChange = vi.fn()
      const {result} = setup({onSnapshotChange})
      act(() => result.current.setView('open'))
      expect(onSnapshotChange).toHaveBeenCalledWith({view: 'open', state: {...DEFAULT_COLLECTION_STATE, ...views[1].state}, page: 1})
      expect(result.current.snapshot.view).toBe('open')
    })
  })

  describe('stability', () => {
    it('returns the same object while nothing changes', () => {
      const {result, rerender} = setup()
      const first = result.current
      rerender({})
      expect(result.current).toBe(first)
    })

    it('survives props written inline', () => {
      const inline = () => ({
        views: [{id: 'all', label: 'All', state: {}}, {id: 'mine', label: 'Mine', state: {search: 'toner'}}],
        userViews: [],
        defaults: {density: 'compact' as const},
        viewTypes: ['table', 'cards'],
        getRowId: (row: Task) => row.id,
        snapshot: {view: 'mine', state: {...DEFAULT_COLLECTION_STATE, density: 'compact' as const, search: 'toner'}, page: 1},
      })
      const {result, rerender} = setup(inline())
      const first = result.current
      rerender(inline())
      expect(result.current).toBe(first)
      act(() => first.setSelection(['1']))
      rerender(inline())
      expect(ids(result.current.selectedRows)).toEqual(['1'])
    })

    it('keeps the setters across changes', () => {
      const {result} = setupControlled()
      const first = result.current
      act(() => first.setSearch('printer'))
      act(() => first.setSelection(['1']))
      const second = result.current
      expect(second).not.toBe(first)
      for (const key of ['setView', 'setFilters', 'toggleFilterValue', 'setSearch', 'setSort', 'setGrouping', 'setColumns', 'setDensity', 'setViewType', 'setDisplay', 'setPage', 'resetToView', 'saveView', 'saveViewAs', 'renameView', 'deleteView', 'setSelection', 'clearSelection', 'getRowId'] as const) {
        expect(second[key], key).toBe(first[key])
      }
      expect(second.getRowId(rows[2])).toBe('3')
    })

    it('lets a setter taken from an earlier render act on the current state', () => {
      const {result} = setup()
      const {toggleFilterValue} = result.current
      act(() => toggleFilterValue('status', 'new'))
      act(() => toggleFilterValue('status', 'done'))
      expect(result.current.state.filters).toEqual([{field: 'status', operator: 'in', values: ['new', 'done']}])
    })
  })
})

describe('useCollection: start state', () => {
  it('starts with the given view and what deviates from it, and marks it dirty', () => {
    const {result} = setup({defaultSnapshot: {view: 'open', state: {search: 'printer', density: 'compact'}, page: 2}})
    expect(result.current.snapshot.view).toBe('open')
    expect(result.current.state.search).toBe('printer')
    expect(result.current.state.density).toBe('compact')
    expect(result.current.state.grouping).toBe('status')
    expect(result.current.snapshot.page).toBe(2)
    expect(result.current.dirty).toBe(true)
    expect(ids(result.current.rows)).toEqual(['1', '4'])
    act(() => result.current.resetToView())
    expect(result.current.state.search).toBe('')
    expect(result.current.dirty).toBe(false)
  })

  it('falls back to the default view for an unknown view and keeps the deviations', () => {
    const {result} = setup({defaultSnapshot: {view: 'gone', state: {grouping: 'status'}}, defaultView: 'open'})
    expect(result.current.snapshot).toEqual({view: 'open', state: {...DEFAULT_COLLECTION_STATE, ...views[1]!.state, grouping: 'status'}, page: 1})
    expect(setup({defaultSnapshot: {state: {viewType: 'list'}}}).result.current.snapshot.view).toBe('all')
  })

  it('takes a snapshot from onSnapshotChange as its start, also of a collection without views (gap 68)', () => {
    expectTypeOf<CollectionSnapshot>().toExtend<CollectionStart>()
    expectTypeOf<CollectionStart['view']>().toEqualTypeOf<string | null | undefined>()
    let last: CollectionSnapshot | undefined
    const first = renderHook(() =>
      useCollection<Task>({id: 'plain', fields, rows, getRowId, onSnapshotChange: snapshot => (last = snapshot)}),
    )
    act(() => first.result.current.setSearch('printer'))
    expect(last?.view).toBeNull()
    const saved = last as CollectionSnapshot
    const again = renderHook(() => useCollection<Task>({id: 'plain', fields, rows, getRowId, defaultSnapshot: saved}))
    expect(again.result.current.snapshot.view).toBeNull()
    expect(again.result.current.state.search).toBe('printer')
    const withViews = setup({defaultSnapshot: {view: null, state: {search: 'router'}}, defaultView: 'open'})
    expect(withViews.result.current.snapshot.view).toBe('open')
    expect(withViews.result.current.state.search).toBe('router')
  })

  it('reads the start once and yields to a controlled snapshot', () => {
    const {result, rerender} = setup({defaultSnapshot: {state: {search: 'printer'}}})
    rerender({defaultSnapshot: {state: {search: 'router'}}})
    expect(result.current.state.search).toBe('printer')
    const controlled = setup({defaultSnapshot: {state: {search: 'printer'}}, snapshot: {view: 'all', state: DEFAULT_COLLECTION_STATE, page: 1}})
    expect(controlled.result.current.state.search).toBe('')
  })
})

describe('useCollection: selection from outside', () => {
  it('starts with the given selection and drops ids no row has', () => {
    const {result} = setup({defaultSelection: ['2', '4', 'gone']})
    expect(result.current.selection).toEqual(['2', '4'])
    expect(ids(result.current.selectedRows)).toEqual(['2', '4'])
    act(() => result.current.setSelection(current => [...current, '1']))
    expect(result.current.selection).toEqual(['2', '4', '1'])
  })

  it('reports changes of an uncontrolled selection', () => {
    const onSelectionChange = vi.fn()
    const {result} = setup({onSelectionChange})
    act(() => result.current.setSelection(['1']))
    act(() => result.current.setSelection(['1']))
    act(() => result.current.clearSelection())
    expect(onSelectionChange.mock.calls).toEqual([[['1']], [[]]])
    expect(result.current.selection).toEqual([])
  })

  it('shows the selection it is given and reports changes without applying them', () => {
    const onSelectionChange = vi.fn()
    const {result, rerender} = setup({selection: ['3'], onSelectionChange})
    expect(result.current.selection).toEqual(['3'])
    act(() => result.current.setSelection(current => [...current, '1']))
    expect(onSelectionChange).toHaveBeenLastCalledWith(['3', '1'])
    expect(result.current.selection).toEqual(['3'])
    rerender({selection: ['3', '1'], onSelectionChange})
    expect(result.current.selection).toEqual(['3', '1'])
    expect(ids(result.current.selectedRows)).toEqual(['1', '3'])
    act(() => result.current.clearSelection())
    expect(onSelectionChange).toHaveBeenLastCalledWith([])
  })

  it('builds a second change in one event on the first', () => {
    const onSelectionChange = vi.fn()
    const {result} = setup({selection: [], onSelectionChange})
    act(() => {
      result.current.setSelection(current => [...current, '1'])
      result.current.setSelection(current => [...current, '2'])
    })
    expect(onSelectionChange).toHaveBeenLastCalledWith(['1', '2'])
  })

  it('keeps the same collection while an inline selection has the same content', () => {
    const {result, rerender} = setup({selection: ['1']})
    const first = result.current
    rerender({selection: ['1']})
    expect(result.current).toBe(first)
  })
})

describe('useCollection: paging in the client', () => {
  const many: Task[] = Array.from({length: 7}, (_, index) => ({
    id: String(index + 1),
    title: `Task ${index + 1}`,
    status: ['new', 'active', 'done'][index % 3]!,
    due: `2026-05-${String(10 + index).padStart(2, '0')}`,
    estimate: (index + 1) * 10,
  }))
  const sumFields = fields.map(field => (field.id === 'estimate' && field.type === 'duration' ? {...field, aggregate: 'sum' as const} : field))

  it('has one page without a page size: the rows are all rows that match', () => {
    const {result} = setup({rows: many})
    expect(result.current.pageSize).toBeUndefined()
    expect(result.current.pageCount).toBe(1)
    expect(result.current.rows).toBe(result.current.filteredRows)
    expect(result.current.summary).toBeUndefined()
  })

  it('pages in the order `orderRows` gives a server, grouped in the direction of the sort', () => {
    const today = new Date(2026, 4, 14)
    const state = {
      ...DEFAULT_COLLECTION_STATE,
      filters: [{field: 'due', operator: 'gte' as const, values: ['@today']}],
      search: 'task',
      sort: [{field: 'status', direction: 'desc' as const}, {field: 'due', direction: 'desc' as const}],
      grouping: 'status',
    }
    const {result} = setup({rows: many, pageSize: 100, today, defaultSnapshot: {state}})
    const server = orderRows(many, fields, state, {locale: 'en-US', today, weekStartsOn: weekStartOf(enUS)})
    expect(ids(result.current.rows)).toEqual(ids(server))
    expect(ids(server)).toEqual(['6', '5', '7'])
  })

  it('cuts the rows to the page and keeps the count of all rows that match', () => {
    const {result} = setup({rows: many, pageSize: 3})
    expect(ids(result.current.rows)).toEqual(['1', '2', '3'])
    expect(ids(result.current.filteredRows)).toEqual(['1', '2', '3', '4', '5', '6', '7'])
    expect(result.current.total).toBe(7)
    expect(result.current.pageSize).toBe(3)
    expect(result.current.pageCount).toBe(3)
    act(() => result.current.setPage(3))
    expect(ids(result.current.rows)).toEqual(['7'])
  })

  it('cuts the page from the sorted rows', () => {
    const {result} = setup({rows: many, pageSize: 3})
    act(() => result.current.setSort([{field: 'estimate', direction: 'desc'}]))
    expect(ids(result.current.rows)).toEqual(['7', '6', '5'])
    act(() => result.current.setPage(2))
    expect(ids(result.current.rows)).toEqual(['4', '3', '2'])
  })

  it('cuts the page group after group and carries the numbers of the whole groups', () => {
    const {result} = setup({rows: many, fields: sumFields, pageSize: 3, defaultSnapshot: {state: {grouping: 'status'}}})
    // new: 1, 4, 7 · active: 2, 5 · done: 3, 6
    expect(ids(result.current.rows)).toEqual(['1', '4', '7'])
    act(() => result.current.setPage(2))
    expect(ids(result.current.rows)).toEqual(['2', '5', '3'])
    expect(result.current.summary).toEqual({
      totals: {count: 7, aggregates: {estimate: 280}},
      groups: [
        {key: 'new', label: 'New', count: 3, aggregates: {estimate: 120}},
        {key: 'active', label: 'In progress', count: 2, aggregates: {estimate: 70}},
        {key: 'done', label: 'Done', count: 2, aggregates: {estimate: 90}},
      ],
    })
  })

  it('pages what the filters leave and goes back to the first page when they change', () => {
    const {result} = setup({rows: many, pageSize: 2})
    act(() => result.current.setPage(3))
    expect(ids(result.current.rows)).toEqual(['5', '6'])
    act(() => result.current.toggleFilterValue('status', 'new'))
    expect(result.current.snapshot.page).toBe(1)
    expect(ids(result.current.rows)).toEqual(['1', '4'])
    expect(result.current.total).toBe(3)
    expect(result.current.pageCount).toBe(2)
    expect(result.current.summary?.totals.count).toBe(3)
  })

  it('shows the last page for a page beyond it and says so in the snapshot', () => {
    const onSnapshotChange = vi.fn()
    const {result} = setup({rows: many, pageSize: 3, defaultSnapshot: {page: 9}, onSnapshotChange})
    expect(ids(result.current.rows)).toEqual(['7'])
    expect(result.current.snapshot.page).toBe(3)
    expect(onSnapshotChange).toHaveBeenCalledTimes(1)
    expect(onSnapshotChange.mock.calls[0][0].page).toBe(3)
  })

  it('goes back to the last page when the rows shrink below the page', () => {
    const {result, rerender} = setup({rows: many, pageSize: 3, defaultSnapshot: {page: 3}})
    expect(result.current.snapshot.page).toBe(3)
    rerender({rows: many.slice(0, 4), pageSize: 3})
    expect(result.current.snapshot.page).toBe(2)
    expect(ids(result.current.rows)).toEqual(['4'])
    // The page stays where it is when the rows come back.
    rerender({rows: many, pageSize: 3})
    expect(result.current.snapshot.page).toBe(2)
  })

  it('reports the last page to the owner of a controlled snapshot, once', () => {
    const onSnapshotChange = vi.fn()
    const given: CollectionSnapshot = {view: 'all', state: DEFAULT_COLLECTION_STATE, page: 9}
    const {result, rerender} = setup({rows: many, pageSize: 3, snapshot: given, onSnapshotChange})
    expect(result.current.snapshot.page).toBe(3)
    expect(onSnapshotChange).toHaveBeenCalledTimes(1)
    expect(onSnapshotChange).toHaveBeenCalledWith({...given, page: 3})
    rerender({rows: many, pageSize: 3, snapshot: given, onSnapshotChange})
    expect(onSnapshotChange).toHaveBeenCalledTimes(1)
  })

  it('keeps the page while the rows are loading', () => {
    const {result, rerender} = setup({rows: [], loading: true, pageSize: 3, defaultSnapshot: {page: 3}})
    expect(result.current.snapshot.page).toBe(3)
    rerender({rows: many, loading: false, pageSize: 3})
    expect(result.current.snapshot.page).toBe(3)
    expect(ids(result.current.rows)).toEqual(['7'])
  })

  it('goes back to the last page of a server answer that says how many rows match', () => {
    const {result} = setup({rows: [], mode: 'server', total: 7, pageSize: 3, defaultSnapshot: {page: 5}})
    expect(result.current.snapshot.page).toBe(3)
    // Without a total the server has not said where the list ends.
    expect(setup({rows: [], mode: 'server', pageSize: 3, defaultSnapshot: {page: 5}}).result.current.snapshot.page).toBe(5)
  })

  it('keeps a selected row of another page selected', () => {
    const {result} = setup({rows: many, pageSize: 3, defaultSelection: ['6']})
    expect(result.current.selection).toEqual(['6'])
    expect(ids(result.current.selectedRows)).toEqual(['6'])
  })

  it('leaves the rows of a server alone and counts its pages', () => {
    const {result} = setup({rows: many.slice(0, 3), mode: 'server', total: 40, pageSize: 3})
    expect(ids(result.current.rows)).toEqual(['1', '2', '3'])
    expect(result.current.pageCount).toBe(14)
    expect(result.current.summary).toBeUndefined()
  })

  it('ignores a page size below 1', () => {
    const {result} = setup({rows: many, pageSize: 0})
    expect(result.current.pageSize).toBeUndefined()
    expect(result.current.rows).toHaveLength(7)
  })
})

describe('useCollection: people', () => {
  interface Ticket {
    id: string
    title: string
    owner: {id: string; label: string} | null
    project: {id: string; label: string} | null
  }
  const ticketFields = defineFields<Ticket>([
    {id: 'title', label: 'Title', type: 'text', primary: true},
    {id: 'owner', label: 'Owner', type: 'person'},
    {id: 'project', label: 'Project', type: 'reference'},
  ])
  const ada = {id: 'u1', label: 'Ada Example'}
  const ben = {id: 'u2', label: 'Ben Sample'}
  const tickets: Ticket[] = [
    {id: 't1', title: 'Screen flickers', owner: ada, project: {id: 'p1', label: 'Office move'}},
    {id: 't2', title: 'Badge reader offline', owner: ben, project: null},
    {id: 't3', title: 'Chair wobbles', owner: null, project: {id: 'p2', label: 'Workshop refit'}},
  ]
  const mine: CollectionView[] = [
    {id: 'all', label: 'All', state: {}},
    {id: 'mine', label: 'Mine', state: {filters: [{field: 'owner', operator: 'in', values: ['@me']}]}},
  ]
  const ticketBase: UseCollectionOptions<Ticket> = {id: 'tickets', fields: ticketFields, rows: tickets, getRowId: ticket => ticket.id, views: mine}
  const setupTickets = (options: Partial<UseCollectionOptions<Ticket>> = {}) =>
    renderHook((props: Partial<UseCollectionOptions<Ticket>>) => useCollection({...ticketBase, ...props}), {initialProps: options})

  it('resolves the filter value for the current user', () => {
    const {result, rerender} = setupTickets({defaultView: 'mine', currentUser: ben})
    expect(result.current.rows.map(ticket => ticket.id)).toEqual(['t2'])
    expect(result.current.currentUser).toEqual(ben)
    rerender({defaultView: 'mine', currentUser: ada})
    expect(result.current.rows.map(ticket => ticket.id)).toEqual(['t1'])
    expect(result.current.state.filters).toEqual([{field: 'owner', operator: 'in', values: ['@me']}])
  })

  it('shows nobody as "me" without a current user', () => {
    expect(setupTickets({defaultView: 'mine'}).result.current.rows).toEqual([])
  })

  it('labels a reference from the loaded rows, per field', () => {
    const {result} = setupTickets()
    expect(result.current.referenceLabel('owner', 'u1')).toBe('Ada Example')
    expect(result.current.referenceLabel('project', 'p2')).toBe('Workshop refit')
    expect(result.current.referenceLabel('project', 'u1')).toBeUndefined()
    expect(result.current.referenceLabel('owner', 'u9')).toBeUndefined()
    expect(result.current.referenceLabel('title', 'u1')).toBeUndefined()
  })

  it('asks the option first and knows the current user', () => {
    const {result} = setupTickets({
      currentUser: {id: 'u7', label: 'Cleo Vantage'},
      referenceLabel: (fieldId, recordId) => (fieldId === 'owner' && recordId === 'u9' ? 'Dana Quill' : fieldId === 'owner' && recordId === 'u1' ? 'A. Example' : undefined),
    })
    expect(result.current.referenceLabel('owner', 'u9')).toBe('Dana Quill')
    expect(result.current.referenceLabel('owner', 'u1')).toBe('A. Example')
    expect(result.current.referenceLabel('owner', 'u2')).toBe('Ben Sample')
    expect(result.current.referenceLabel('owner', 'u7')).toBe('Cleo Vantage')
  })

  it('remembers the label of a row that is no longer loaded, as on another page of a server', () => {
    const {result, rerender} = setupTickets({mode: 'server', rows: [tickets[0]!]})
    expect(result.current.referenceLabel('owner', 'u1')).toBe('Ada Example')
    rerender({mode: 'server', rows: [tickets[1]!]})
    expect(result.current.referenceLabel('owner', 'u1')).toBe('Ada Example')
    expect(result.current.referenceLabel('owner', 'u2')).toBe('Ben Sample')
  })

  it('keeps the collection while only an inline lookup is a new function', () => {
    const {result, rerender} = setupTickets({referenceLabel: () => undefined, currentUser: {...ada}})
    const first = result.current
    rerender({referenceLabel: () => 'Any', currentUser: {...ada}})
    expect(result.current).toBe(first)
    expect(result.current.referenceLabel('owner', 'u9')).toBe('Any')
  })
})

describe('view counts', () => {
  const countedViews: CollectionView[] = [
    {id: 'all', label: 'All', state: {}},
    {id: 'open', label: 'Open', state: {filters: [{field: 'status', operator: 'in', values: ['new', 'active']}]}},
    {id: 'printer', label: 'Printer', state: {search: 'printer'}},
  ]

  it('carries none unless asked', () => {
    expect(setup().result.current.viewCounts).toBeUndefined()
    expect(setup({viewCounts: false}).result.current.viewCounts).toBeUndefined()
  })

  it('counts the rows of every view with the filters and the search the view stores', () => {
    const {result} = setup({views: countedViews, viewCounts: true})
    expect(result.current.viewCounts).toEqual({all: 4, open: 3, printer: 2})
  })

  it('leaves the typed search and any other deviation of the state out', () => {
    const {result} = setup({views: countedViews, viewCounts: true})
    const before = result.current.viewCounts
    act(() => {
      result.current.setSearch('licence')
      result.current.setFilters([{field: 'status', operator: 'in', values: ['done']}])
      result.current.setSort([{field: 'due', direction: 'desc'}])
    })
    expect(ids(result.current.rows)).toEqual(['3'])
    // The same object: a change of the state does not count again.
    expect(result.current.viewCounts).toBe(before)
  })

  it('counts again on a new day while no day is given', () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date(2026, 4, 18, 23, 50))
      const dueToday: CollectionView[] = [{id: 'today', label: 'Today', state: {filters: [{field: 'due', operator: 'eq', values: ['@today']}]}}]
      const {result, rerender} = setup({views: dueToday, viewCounts: true, defaultSnapshot: {view: 'today'}})
      expect(result.current.viewCounts).toEqual({today: 1})
      expect(ids(result.current.rows)).toEqual(['1'])
      vi.setSystemTime(new Date(2026, 4, 19, 0, 10))
      rerender({views: dueToday, viewCounts: true})
      expect(result.current.viewCounts).toEqual({today: 0})
      expect(ids(result.current.rows)).toEqual([])
      vi.setSystemTime(new Date(2026, 4, 20, 8))
      rerender({views: dueToday, viewCounts: true})
      expect(result.current.viewCounts).toEqual({today: 1})
      expect(ids(result.current.rows)).toEqual(['2'])
    } finally {
      vi.useRealTimers()
    }
  })

  it('counts again when the rows change', () => {
    const {result, rerender} = setup({views: countedViews, viewCounts: true})
    rerender({views: countedViews, viewCounts: true, rows: rows.slice(0, 2)})
    expect(result.current.viewCounts).toEqual({all: 2, open: 2, printer: 1})
  })

  it('counts the views of the user as well', () => {
    const {result} = setup({
      views: countedViews,
      viewCounts: true,
      userViews: [{id: 'mine', label: 'Mine', state: {filters: [{field: 'status', operator: 'in', values: ['done']}]}}],
      onUserViewsChange: () => {},
    })
    expect(result.current.viewCounts?.mine).toBe(1)
  })

  it('takes the numbers of the app as they are, in either mode', () => {
    expect(setup({views: countedViews, viewCounts: {open: 120}}).result.current.viewCounts).toEqual({open: 120})
    expect(setup({views: countedViews, mode: 'server', viewCounts: {all: 300, open: 120}}).result.current.viewCounts).toEqual({all: 300, open: 120})
  })

  it('does not count one page of a server answer', () => {
    expect(setup({views: countedViews, mode: 'server', viewCounts: true}).result.current.viewCounts).toBeUndefined()
  })
})

describe('filter counts', () => {
  it('hands the option to the zones: counting in the client, the numbers of the app, or nothing', () => {
    expect(setup().result.current.filterCounts).toBeUndefined()
    expect(setup({filterCounts: false}).result.current.filterCounts).toBeUndefined()
    expect(setup({filterCounts: true}).result.current.filterCounts).toBe(true)
    expect(setup({filterCounts: {status: {new: 7}}}).result.current.filterCounts).toEqual({status: {new: 7}})
    expect(setup({mode: 'server', filterCounts: {status: {new: 7}}}).result.current.filterCounts).toEqual({status: {new: 7}})
    // One page of a server answer is not counted.
    expect(setup({mode: 'server', filterCounts: true}).result.current.filterCounts).toBeUndefined()
  })
})

describe('useCollection: lists it may not change', () => {
  it('takes frozen fields, rows, views and selection and leaves them as they are', () => {
    const frozenFields: readonly (typeof fields)[number][] = Object.freeze([...fields])
    const frozenRows: readonly Task[] = Object.freeze([...rows])
    const frozenViews: readonly CollectionView[] = Object.freeze([...views])
    const frozenSelection: readonly string[] = Object.freeze(['2', 'gone'])
    const {result} = setup({fields: frozenFields, rows: frozenRows, views: frozenViews, defaultSelection: frozenSelection, pageSize: 2})
    act(() => result.current.setSort([{field: 'estimate', direction: 'desc'}]))
    act(() => result.current.setSearch('printer'))
    expect(ids(result.current.rows)).toEqual(['1', '4'])
    expect(result.current.selection).toEqual(['2'])
    expect(ids([...frozenRows])).toEqual(['1', '2', '3', '4'])
    expect(result.current.allRows).toBe(frozenRows)
    expect(result.current.fields).toBe(frozenFields)
  })
})

describe('CollectionProvider', () => {
  it('hands the collection to the hooks below it', () => {
    const {result} = renderHook(
      () => {
        const collection = useCollectionContext<Task>()
        return collection
      },
      {
        wrapper: function Wrapper({children}: {children: ReactNode}) {
          const collection = useCollection(base)
          return <CollectionProvider collection={collection}>{children}</CollectionProvider>
        },
      },
    )
    expect(result.current.id).toBe('tasks')
    expect(ids(result.current.rows)).toEqual(['1', '2', '3', '4'])
    act(() => result.current.setSearch('licence'))
    expect(ids(result.current.rows)).toEqual(['3'])
  })

  it('throws a clear error outside of a provider', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useCollectionContext())).toThrow('useCollectionContext must be used inside a <CollectionProvider>')
    consoleError.mockRestore()
  })
})
