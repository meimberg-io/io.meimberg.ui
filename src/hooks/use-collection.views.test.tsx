import {describe, expect, it, vi} from 'vitest'
import {act, renderHook} from '@testing-library/react'
import {useState} from 'react'
import {DEFAULT_COLLECTION_STATE} from '../lib/collection'
import type {CollectionSnapshot, CollectionView, FilterCondition} from '../lib/collection'
import {defineFields} from '../lib/fields'
import {useCollection, type UseCollectionOptions} from './use-collection'

interface Task {
  id: string
  title: string
  status: string
  done: boolean
}

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text', primary: true},
  {id: 'status', label: 'Status', type: 'select', options: [{value: 'new', label: 'New'}, {value: 'active', label: 'Active'}]},
  {id: 'done', label: 'Done', type: 'boolean'},
])

const rows: Task[] = [
  {id: '1', title: 'Order toner', status: 'new', done: false},
  {id: '2', title: 'Order paper', status: 'active', done: true},
  {id: '3', title: 'Check backup', status: 'active', done: false},
  {id: '4', title: 'Renew licence', status: 'new', done: true},
]

const notDone: FilterCondition = {field: 'done', operator: 'is', values: ['false']}
const views: CollectionView[] = [
  {id: 'current', label: 'Current', readonly: true, state: {}, baseFilters: [notDone]},
  {id: 'active', label: 'Active', readonly: true, state: {filters: [{field: 'status', operator: 'in', values: ['active']}]}, baseFilters: [notDone]},
  {id: 'all', label: 'All', readonly: true, state: {}},
]

const getRowId = (row: Task) => row.id
const base: UseCollectionOptions<Task> = {id: 'tasks', fields, rows, getRowId, views}
const ids = (list: Task[]) => list.map(row => row.id)

function setup(options: Partial<UseCollectionOptions<Task>> = {}) {
  return renderHook((props: Partial<UseCollectionOptions<Task>>) => useCollection({...base, ...props}), {initialProps: options})
}

describe('base filters of a view', () => {
  it('apply to the rows without being part of the state', () => {
    const {result} = setup({viewCounts: true})
    expect(result.current.baseFilters).toEqual([notDone])
    expect(result.current.state.filters).toEqual([])
    expect(ids(result.current.rows)).toEqual(['1', '3'])
    expect(result.current.dirty).toBe(false)
    expect(result.current.viewCounts).toEqual({current: 2, active: 1, all: 4})
  })

  it('stay when every filter is removed, and do not make the view dirty', () => {
    const {result} = setup({defaultView: 'active'})
    expect(ids(result.current.rows)).toEqual(['3'])
    act(() => result.current.setFilters([]))
    expect(ids(result.current.rows)).toEqual(['1', '3'])
    act(() => result.current.setFilters([{field: 'status', operator: 'in', values: ['active']}]))
    expect(result.current.dirty).toBe(false)
  })

  it('hold for the rows a breakdown counts and for the number of rows without filters', () => {
    const {result} = setup({defaultView: 'active'})
    expect(ids(result.current.rowsIgnoringFilter('status'))).toEqual(['1', '3'])
    expect(ids(result.current.rowsIgnoringFilter('done'))).toEqual(['3'])
    expect(result.current.unfilteredTotal).toBe(2)
    act(() => result.current.setView('all'))
    expect(result.current.unfilteredTotal).toBe(4)
  })

  it('are taken over by a view saved from the active one', () => {
    const onUserViewsChange = vi.fn()
    const {result} = setup({onUserViewsChange})
    act(() => {
      result.current.saveViewAs?.('Mine')
    })
    expect(onUserViewsChange.mock.calls[0]?.[0][0].baseFilters).toEqual([notDone])
  })

  it('leave the rows of server mode as given and name the number of rows without filters the app passes', () => {
    const {result} = setup({mode: 'server', unfilteredTotal: 12})
    expect(ids(result.current.rows)).toEqual(['1', '2', '3', '4'])
    expect(result.current.unfilteredTotal).toBe(12)
  })
})

describe('the default view of the user', () => {
  it('opens the collection when it names a view, else the app default does', () => {
    expect(setup({defaultView: 'all', userDefaultView: 'active'}).result.current.snapshot.view).toBe('active')
    const unknown = setup({defaultView: 'all', userDefaultView: 'gone'}).result.current
    expect(unknown.snapshot.view).toBe('all')
    expect(unknown.defaultView).toBe('all')
    expect(unknown.userDefaultView).toBeNull()
  })

  it('is offered only with a place to store it, and reported without switching the view', () => {
    expect(setup().result.current.setUserDefaultView).toBeUndefined()
    const onUserDefaultViewChange = vi.fn()
    const {result} = setup({onUserDefaultViewChange})
    act(() => result.current.setUserDefaultView?.('active'))
    expect(onUserDefaultViewChange).toHaveBeenCalledWith('active')
    expect(result.current.snapshot.view).toBe('current')
    act(() => result.current.setUserDefaultView?.('gone'))
    expect(onUserDefaultViewChange).toHaveBeenCalledTimes(1)
  })

  it('goes back to the app default when the view is deleted', () => {
    const mine: CollectionView = {id: 'mine', label: 'Mine', state: {}}
    const onUserDefaultViewChange = vi.fn()
    const {result} = renderHook(() => {
      const [userViews, setUserViews] = useState([mine])
      const [userDefaultView, setUserDefaultView] = useState<string | null>('mine')
      return useCollection({
        ...base,
        userViews,
        onUserViewsChange: setUserViews,
        userDefaultView,
        onUserDefaultViewChange: next => {
          onUserDefaultViewChange(next)
          setUserDefaultView(next)
        },
      })
    })
    expect(result.current.snapshot.view).toBe('mine')
    act(() => result.current.deleteView?.('mine'))
    expect(onUserDefaultViewChange).toHaveBeenCalledWith(null)
    expect(result.current.snapshot.view).toBe('current')
    expect(result.current.defaultView).toBe('current')
  })
})

describe('conditions that belong to the page (gap 140)', () => {
  const pageFields = fields.map(field => (field.id === 'status' ? {...field, filterScope: 'page' as const} : field))
  const onActive: FilterCondition = {field: 'status', operator: 'in', values: ['active']}

  it('make the state no deviation from the view, while the others do', () => {
    const {result} = setup({fields: pageFields, defaultView: 'all'})
    act(() => result.current.setFilters([onActive]))
    expect(ids(result.current.rows)).toEqual(['2', '3'])
    expect(result.current.dirty).toBe(false)
    act(() => result.current.setSearch('backup'))
    expect(result.current.dirty).toBe(true)
  })

  it('stay when the user goes back to the view or switches views, and count in the view tabs', () => {
    const {result} = setup({fields: pageFields, defaultView: 'all', viewCounts: true})
    act(() => result.current.setFilters([onActive, {field: 'done', operator: 'is', values: ['true']}]))
    expect(result.current.dirty).toBe(true)
    expect(result.current.viewCounts).toEqual({current: 1, active: 1, all: 2})
    act(() => result.current.resetToView())
    expect(result.current.state.filters).toEqual([onActive])
    act(() => result.current.setView('current'))
    expect(result.current.state.filters).toEqual([onActive])
    expect(ids(result.current.rows)).toEqual(['3'])
  })

  it('are no part of a view the user saves', () => {
    const onUserViewsChange = vi.fn()
    const {result} = setup({fields: pageFields, defaultView: 'all', onUserViewsChange})
    act(() => result.current.setFilters([onActive, {field: 'done', operator: 'is', values: ['false']}]))
    act(() => {
      result.current.saveViewAs?.('Open ones')
    })
    expect(onUserViewsChange.mock.calls[0]?.[0][0].state.filters).toEqual([{field: 'done', operator: 'is', values: ['false']}])
  })

  it('count as part of the view for a field without the option', () => {
    const {result} = setup({defaultView: 'all'})
    act(() => result.current.setFilters([onActive]))
    expect(result.current.dirty).toBe(true)
  })
})

describe('cursor paging in server mode', () => {
  function setupCursor() {
    const onSnapshotChange = vi.fn()
    const hook = renderHook(
      (props: {rows: Task[]; nextCursor: string | null; loading?: boolean}) => {
        const [snapshot, setSnapshot] = useState<CollectionSnapshot | undefined>(undefined)
        return useCollection({
          ...base,
          views: [],
          mode: 'server',
          ...props,
          snapshot,
          onSnapshotChange: next => {
            onSnapshotChange(next)
            setSnapshot(next)
          },
        })
      },
      {initialProps: {rows: rows.slice(0, 2), nextCursor: 'c2'} as {rows: Task[]; nextCursor: string | null; loading?: boolean}},
    )
    return {...hook, onSnapshotChange}
  }

  it('loads more by setting the cursor and keeps the rows loaded before', () => {
    const {result, rerender, onSnapshotChange} = setupCursor()
    expect(result.current.nextCursor).toBe('c2')
    expect(result.current.startsAfter).toBeNull()
    act(() => result.current.loadMore())
    expect(onSnapshotChange).toHaveBeenLastCalledWith(expect.objectContaining({after: 'c2'}))
    // The rows of the cursor are on their way: the rows so far stay.
    rerender({rows: rows.slice(0, 2), nextCursor: 'c2', loading: true})
    expect(ids(result.current.rows)).toEqual(['1', '2'])
    rerender({rows: rows.slice(2), nextCursor: null})
    expect(ids(result.current.rows)).toEqual(['1', '2', '3', '4'])
    expect(result.current.total).toBe(4)
    expect(result.current.nextCursor).toBeNull()
    act(() => result.current.loadMore())
    expect(onSnapshotChange).toHaveBeenCalledTimes(1)
  })

  it('replaces a row it holds with the new version of the same id', () => {
    const {result, rerender} = setupCursor()
    act(() => result.current.loadMore())
    const renamed = {...rows[1]!, title: 'Order more paper'}
    rerender({rows: [renamed, rows[2]!], nextCursor: null})
    expect(result.current.rows.map(row => row.title)).toEqual(['Order toner', 'Order more paper', 'Check backup'])
  })

  it('starts from the first row again when the filters, the search or the sorting change, not with the columns', () => {
    const {result, rerender} = setupCursor()
    act(() => result.current.loadMore())
    act(() => result.current.setColumns(['title']))
    expect(result.current.snapshot.after).toBe('c2')
    act(() => result.current.setSearch('order'))
    expect(result.current.snapshot.after).toBeUndefined()
    rerender({rows: [rows[0]!], nextCursor: null})
    expect(ids(result.current.rows)).toEqual(['1'])
  })

  it('names where the rows start when the snapshot opens after a cursor, and shows them from the start again', () => {
    const onSnapshotChange = vi.fn()
    const opened: CollectionSnapshot = {view: null, state: DEFAULT_COLLECTION_STATE, page: 1, after: 'c2'}
    const {result} = renderHook(() => useCollection({...base, views: [], mode: 'server', rows: rows.slice(2), nextCursor: null, snapshot: opened, onSnapshotChange}))
    expect(result.current.startsAfter).toBe('c2')
    act(() => result.current.loadFromStart())
    expect(onSnapshotChange.mock.calls[0]?.[0]).not.toHaveProperty('after')
  })

  it('loads anew from the first cursor and keeps the rows while the answer is loading (gap 134)', () => {
    const {result, rerender} = setupCursor()
    act(() => result.current.loadMore())
    rerender({rows: rows.slice(2), nextCursor: null})
    expect(ids(result.current.rows)).toEqual(['1', '2', '3', '4'])
    act(() => result.current.loadFromStart())
    expect(result.current.snapshot.after).toBeUndefined()
    // The rows of the last cursor are no answer to the first: the rows held stay until it comes.
    rerender({rows: rows.slice(2), nextCursor: null, loading: true})
    expect(ids(result.current.rows)).toEqual(['1', '2', '3', '4'])
    // Row 2 is gone in the meantime.
    rerender({rows: [rows[0]!, rows[2]!], nextCursor: 'c2'})
    expect(ids(result.current.rows)).toEqual(['1', '3'])
    expect(result.current.startsAfter).toBeNull()
  })

  it('takes rows out of every cursor loaded and keeps them out until an answer brings them again (gap 134)', () => {
    const {result, rerender} = setupCursor()
    act(() => result.current.loadMore())
    const second = rows.slice(2)
    rerender({rows: second, nextCursor: null})
    act(() => result.current.removeRows(['1', '4']))
    expect(ids(result.current.rows)).toEqual(['2', '3'])
    expect(result.current.total).toBe(2)
    // The same answer once more brings nothing new.
    rerender({rows: second, nextCursor: null})
    expect(ids(result.current.rows)).toEqual(['2', '3'])
    // A new answer for the cursor that still holds row 4 brings it back; row 1 of the cursor before stays out.
    rerender({rows: rows.slice(2), nextCursor: null})
    expect(ids(result.current.rows)).toEqual(['2', '3', '4'])
  })

  it('takes rows out in client mode as well, until the app passes its own list (gap 134)', () => {
    const {result, rerender} = setup({views: []})
    act(() => result.current.removeRows(['2']))
    expect(ids(result.current.allRows)).toEqual(['1', '3', '4'])
    rerender({views: []})
    expect(ids(result.current.allRows)).toEqual(['1', '3', '4'])
    rerender({views: [], rows: rows.filter(row => row.id !== '3')})
    expect(ids(result.current.allRows)).toEqual(['1', '2', '4'])
  })

  it('is off without nextCursor, also in client mode', () => {
    const client = setup({nextCursor: 'c2'}).result.current
    expect(client.nextCursor).toBeUndefined()
    const server = setup({mode: 'server'}).result.current
    expect(server.nextCursor).toBeUndefined()
  })
})
