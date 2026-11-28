import {describe, expect, it, vi} from 'vitest'
import {act, renderHook} from '@testing-library/react'
import {useState, type ReactNode} from 'react'
import {DEFAULT_COLLECTION_STATE} from '../lib/collection'
import type {CollectionSnapshot, CollectionView} from '../lib/collection'
import {defineFields} from '../lib/fields'
import {CollectionProvider, useCollectionContext} from './collection-context'
import {useCollection, type UseCollectionOptions} from './use-collection'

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
