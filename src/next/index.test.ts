import {beforeEach, describe, expect, it, vi} from 'vitest'
import {act, renderHook} from '@testing-library/react'
import {DEFAULT_COLLECTION_STATE} from '../lib/collection'
import type {CollectionSnapshot, CollectionState, CollectionView} from '../lib/collection'
import {defineFields} from '../lib/fields'
import {useCollection} from '../hooks/use-collection'
import {useUrlCollection, type UseUrlCollectionOptions} from './index'

const navigation = vi.hoisted(() => {
  const router = {replace: vi.fn(), push: vi.fn()}
  return {router, pathname: '/tasks', query: ''}
})

vi.mock('next/navigation', () => ({
  useRouter: () => navigation.router,
  usePathname: () => navigation.pathname,
  useSearchParams: () => new URLSearchParams(navigation.query),
}))

interface Task {
  id: string
  title: string
  status: string
}

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text'},
  {id: 'status', label: 'Status', type: 'select', options: [{value: 'new', label: 'New'}, {value: 'active', label: 'In progress'}]},
  {id: 'due', label: 'Due', type: 'date'},
])

const views: CollectionView[] = [
  {id: 'all', label: 'All', state: {}},
  {id: 'open', label: 'Open', state: {filters: [{field: 'status', operator: 'in', values: ['new', 'active']}]}},
]

const rows: Task[] = [
  {id: '1', title: 'Replace printer toner', status: 'new'},
  {id: '2', title: 'Update router firmware', status: 'active'},
]

const state = (partial: Partial<CollectionState> = {}): CollectionState => ({...DEFAULT_COLLECTION_STATE, ...partial})
const snapshot = (view: string, partial: Partial<CollectionState> = {}, page = 1): CollectionSnapshot => ({view, state: state(partial), page})
const base: UseUrlCollectionOptions<Task> = {fields, views}

function setup(options: Partial<UseUrlCollectionOptions<Task>> = {}) {
  return renderHook((props: Partial<UseUrlCollectionOptions<Task>>) => useUrlCollection({...base, ...props}), {initialProps: options})
}

/** The address the router was last sent to. */
function lastHref(method: 'replace' | 'push' = 'replace'): string {
  return navigation.router[method].mock.lastCall![0] as string
}

/** What Next does once a navigation has finished: the hooks read the new address. */
function arrive(href: string, rerender: () => void) {
  const [pathname, query = ''] = href.split('#')[0].split('?')
  navigation.pathname = pathname
  navigation.query = query
  rerender()
}

beforeEach(() => {
  navigation.router.replace.mockClear()
  navigation.router.push.mockClear()
  navigation.pathname = '/tasks'
  navigation.query = ''
  window.location.hash = ''
})

describe('useUrlCollection', () => {
  it('reads the default view from an empty address', () => {
    const {result} = setup()
    expect(result.current.snapshot).toEqual(snapshot('all'))
  })

  it('reads view, filters, search and page from the address', () => {
    navigation.query = 'view=open&q=printer&f.due=between:@thisWeek&page=3'
    const {result} = setup()
    expect(result.current.snapshot).toEqual(snapshot('open', {search: 'printer', filters: [{field: 'due', operator: 'between', values: ['@thisWeek']}]}, 3))
  })

  it('passes defaults, default view and prefix on to the reader', () => {
    navigation.query = 'q=other&t.q=printer'
    const {result} = setup({defaults: {density: 'compact'}, defaultView: 'open', prefix: 't'})
    expect(result.current.snapshot).toEqual(snapshot('open', {...views[1].state, density: 'compact', search: 'printer'}))
  })

  it('writes a change with router.replace, readable and without scrolling', () => {
    const {result} = setup()
    act(() => result.current.onSnapshotChange(snapshot('open', {...views[1].state, search: 'printer', sort: [{field: 'due', direction: 'desc'}]}, 2)))
    expect(navigation.router.replace).toHaveBeenCalledTimes(1)
    expect(navigation.router.replace).toHaveBeenCalledWith('/tasks?view=open&q=printer&sort=-due&page=2', {scroll: false})
    expect(navigation.router.push).not.toHaveBeenCalled()
  })

  it('writes with router.push when asked to', () => {
    const {result} = setup({history: 'push'})
    act(() => result.current.onSnapshotChange(snapshot('all', {search: 'printer'})))
    expect(navigation.router.push).toHaveBeenCalledWith('/tasks?q=printer', {scroll: false})
    expect(navigation.router.replace).not.toHaveBeenCalled()
  })

  it('keeps the parameters of everything else and the fragment', () => {
    navigation.query = 'tab=list&q=old&f.status=in:new&ref=a%2Cb'
    window.location.hash = '#details'
    const {result} = setup()
    act(() => result.current.onSnapshotChange(snapshot('all', {search: 'new'})))
    expect(lastHref()).toBe('/tasks?tab=list&ref=a,b&q=new#details')
  })

  it('leaves a bare path when nothing deviates', () => {
    navigation.query = 'q=printer'
    const {result} = setup()
    act(() => result.current.onSnapshotChange(snapshot('all')))
    expect(lastHref()).toBe('/tasks')
  })

  it('writes only the names behind its prefix', () => {
    navigation.query = 'q=keep&t.q=old&u.view=open'
    const {result} = setup({prefix: 't'})
    act(() => result.current.onSnapshotChange(snapshot('open', {...views[1].state, search: 'new'})))
    expect(lastHref()).toBe('/tasks?q=keep&u.view=open&t.view=open&t.q=new')
  })

  it('does not navigate when the address already says it', () => {
    navigation.query = 'q=printer'
    const {result} = setup()
    act(() => result.current.onSnapshotChange(snapshot('all', {search: 'printer'})))
    expect(navigation.router.replace).not.toHaveBeenCalled()
  })

  it('answers with the new snapshot before the address has caught up', () => {
    const {result, rerender} = setup()
    const next = snapshot('all', {search: 'p'})
    act(() => result.current.onSnapshotChange(next))
    expect(result.current.snapshot).toBe(next)
    arrive(lastHref(), rerender)
    expect(result.current.snapshot).toEqual(next)
  })

  it('loses no keystroke while navigations are on their way', () => {
    const {result, rerender} = setup()
    act(() => result.current.onSnapshotChange(snapshot('all', {search: 'p'})))
    const first = lastHref()
    act(() => result.current.onSnapshotChange(snapshot('all', {search: 'pr'})))
    act(() => result.current.onSnapshotChange(snapshot('all', {search: 'pri'})))
    const third = lastHref()
    expect(result.current.snapshot.state.search).toBe('pri')

    arrive(first, rerender)
    expect(result.current.snapshot.state.search).toBe('pri')
    act(() => result.current.onSnapshotChange(snapshot('all', {search: 'prin'})))
    expect(lastHref()).toBe('/tasks?q=prin')

    arrive(third, rerender)
    expect(result.current.snapshot.state.search).toBe('prin')
    arrive(lastHref(), rerender)
    expect(result.current.snapshot).toEqual(snapshot('all', {search: 'prin'}))
  })

  it('builds a second change in one event on the first', () => {
    navigation.query = 'tab=list'
    const one = setup({prefix: 'a'})
    act(() => {
      one.result.current.onSnapshotChange(snapshot('all', {search: 'x'}))
      one.result.current.onSnapshotChange(snapshot('all', {search: 'x', density: 'compact'}))
    })
    expect(navigation.router.replace).toHaveBeenCalledTimes(2)
    expect(lastHref()).toBe('/tasks?tab=list&a.q=x&a.density=compact')
  })

  it('returns to the state of the address while a navigation is on its way', () => {
    const {result, rerender} = setup()
    act(() => result.current.onSnapshotChange(snapshot('all', {search: 'p'})))
    act(() => result.current.onSnapshotChange(snapshot('all')))
    expect(lastHref()).toBe('/tasks')
    expect(result.current.snapshot).toEqual(snapshot('all'))
    arrive('/tasks?q=p', rerender)
    expect(result.current.snapshot).toEqual(snapshot('all'))
    arrive('/tasks', rerender)
    expect(result.current.snapshot).toEqual(snapshot('all'))
  })

  it('follows the address when it moves somewhere else', () => {
    const {result, rerender} = setup()
    act(() => result.current.onSnapshotChange(snapshot('all', {search: 'p'})))
    arrive('/tasks?view=open', rerender)
    expect(result.current.snapshot).toEqual(snapshot('open', views[1].state))
    arrive('/tasks', rerender)
    expect(result.current.snapshot).toEqual(snapshot('all'))
  })

  it('follows the address after back and forward', () => {
    navigation.query = 'q=printer'
    const {result, rerender} = setup()
    expect(result.current.snapshot.state.search).toBe('printer')
    arrive('/tasks?q=router&view=open', rerender)
    expect(result.current.snapshot).toEqual(snapshot('open', {...views[1].state, search: 'router'}))
  })

  it('drops a pending snapshot when the path changes', () => {
    const {result, rerender} = setup()
    act(() => result.current.onSnapshotChange(snapshot('all', {search: 'p'})))
    arrive('/orders', rerender)
    expect(result.current.snapshot).toEqual(snapshot('all'))
  })

  it('reads the address again when the views change', () => {
    navigation.query = 'view=mine'
    const {result, rerender} = setup()
    expect(result.current.snapshot.view).toBe('all')
    rerender({views: [...views, {id: 'mine', label: 'Mine', state: {search: 'toner'}}]})
    expect(result.current.snapshot).toEqual(snapshot('mine', {search: 'toner'}))
  })

  it('keeps its result while nothing changes', () => {
    const {result, rerender} = setup()
    const first = result.current
    rerender({})
    expect(result.current).toBe(first)
    act(() => first.onSnapshotChange(snapshot('all', {search: 'p'})))
    expect(result.current.onSnapshotChange).toBe(first.onSnapshotChange)
  })

  it('takes the first view type as the default, like the collection does', () => {
    const {result} = setup({viewTypes: ['list', 'table']})
    expect(result.current.snapshot).toEqual(snapshot('all', {viewType: 'list'}))
    act(() => result.current.onSnapshotChange(snapshot('all', {viewType: 'list', search: 'p'})))
    expect(lastHref()).toBe('/tasks?q=p')
    act(() => result.current.onSnapshotChange(snapshot('all', {viewType: 'table'})))
    expect(lastHref()).toBe('/tasks?as=table')
  })

  it('lets the defaults name the view type over the list of view types', () => {
    const {result} = setup({viewTypes: ['list', 'table'], defaults: {viewType: 'table'}})
    expect(result.current.snapshot).toEqual(snapshot('all', {viewType: 'table'}))
  })

  it('keeps its result while the view types are written inline', () => {
    const {result, rerender} = setup({viewTypes: ['list', 'table']})
    const first = result.current
    rerender({viewTypes: ['list', 'table']})
    expect(result.current).toBe(first)
  })

  it('opens a collection with several view types without a view type in the address', () => {
    const {result} = renderHook(() => {
      const address = useUrlCollection({fields, views, viewTypes: ['list', 'table']})
      return useCollection({id: 'tasks', fields, views, rows, getRowId: row => row.id, viewTypes: ['list', 'table'], ...address})
    })
    expect(result.current.state.viewType).toBe('list')
    expect(result.current.dirty).toBe(false)
    act(() => result.current.setSearch('router'))
    expect(lastHref()).toBe('/tasks?q=router')
  })

  it('drives a collection through the address', () => {
    navigation.query = 'view=open'
    const {result, rerender} = renderHook(() => {
      const address = useUrlCollection({fields, views})
      return useCollection({id: 'tasks', fields, views, rows, getRowId: row => row.id, ...address})
    })
    expect(result.current.activeView?.id).toBe('open')
    expect(result.current.dirty).toBe(false)

    act(() => result.current.setSearch('router'))
    expect(lastHref()).toBe('/tasks?view=open&q=router')
    expect(result.current.rows.map(row => row.id)).toEqual(['2'])
    expect(result.current.dirty).toBe(true)

    arrive(lastHref(), rerender)
    expect(result.current.state.search).toBe('router')

    act(() => result.current.setView('all'))
    expect(lastHref()).toBe('/tasks')
    arrive(lastHref(), rerender)
    expect(result.current.snapshot).toEqual(snapshot('all'))
  })
})
