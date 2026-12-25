import {beforeEach, describe, expect, it, vi} from 'vitest'
import {act, renderHook} from '@testing-library/react'
import {DEFAULT_COLLECTION_STATE} from '../lib/collection'
import type {CollectionSnapshot, CollectionState, CollectionView} from '../lib/collection'
import {defineFields} from '../lib/fields'
import {useCollection} from '../hooks/use-collection'
import {localStorageViewsKey, useLocalStorageViews} from '../hooks/use-local-storage-views'
import {registerLeaveGuard} from '../lib/leave-guard'
import {useGuardedRouter, useUrlCollection, useUrlDetail, type UseUrlCollectionOptions} from './index'

const navigation = vi.hoisted(() => {
  const router = {replace: vi.fn(), push: vi.fn(), back: vi.fn(), forward: vi.fn()}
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
  {id: 'all', label: 'All', readonly: true, state: {}},
  {id: 'open', label: 'Open', readonly: true, state: {filters: [{field: 'status', operator: 'in', values: ['new', 'active']}]}},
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
  window.history.replaceState(null, '', `${pathname}${query === '' ? '' : `?${query}`}${window.location.hash}`)
  rerender()
}

/**
 * The history as Next patches it: an address written from outside is taken into the router and gets the router's own
 * state, a write whose state carries `__NA` counts as the router's own and is passed through unseen.
 */
function patchHistoryLikeNext(rerender: () => void): () => void {
  const {history} = window
  history.replaceState({__NA: true}, '', location())
  const read = () => {
    navigation.query = window.location.search.slice(1)
    rerender()
  }
  const spies = (['pushState', 'replaceState'] as const).map((method) => {
    const original = history[method].bind(history)
    return vi.spyOn(history, method).mockImplementation((data: {__NA?: boolean} | null, unused, url) => {
      if (data?.__NA) return original(data, unused, url)
      original({...data, __NA: true}, unused, url)
      read()
    })
  })
  window.addEventListener('popstate', read)
  return () => {
    spies.forEach((spy) => spy.mockRestore())
    window.removeEventListener('popstate', read)
  }
}

/** The address in the browser: what the history was last given. */
function location(): string {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`
}

beforeEach(() => {
  navigation.router.replace.mockClear()
  navigation.router.push.mockClear()
  navigation.router.back.mockClear()
  navigation.router.forward.mockClear()
  navigation.pathname = '/tasks'
  navigation.query = ''
  window.history.replaceState(null, '', '/tasks')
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
    const {result} = setup({defaults: {viewType: 'list'}, defaultView: 'open', prefix: 't'})
    expect(result.current.snapshot).toEqual(snapshot('open', {...views[1].state, viewType: 'list', search: 'printer'}))
  })

  it('takes the defaults of the collection with their pinned filters, which the address does not carry', () => {
    navigation.query = 'q=printer'
    const defaults = {viewType: 'list', pinnedFilters: ['due']}
    const {result} = setup({defaults})
    expect(result.current.snapshot).toEqual(snapshot('all', {viewType: 'list', search: 'printer'}))
    act(() => result.current.onSnapshotChange(snapshot('all', {viewType: 'list', search: 'toner'})))
    expect(lastHref()).toBe('/tasks?q=toner')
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
      one.result.current.onSnapshotChange(snapshot('all', {search: 'x', viewType: 'cards'}))
    })
    expect(navigation.router.replace).toHaveBeenCalledTimes(2)
    expect(lastHref()).toBe('/tasks?tab=list&a.q=x&a.as=cards')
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

  it('reads the address again when the views of the user change', () => {
    navigation.query = 'view=mine'
    const {result, rerender} = setup()
    expect(result.current.snapshot.view).toBe('all')
    rerender({userViews: [{id: 'mine', label: 'Mine', state: {search: 'toner'}}]})
    expect(result.current.snapshot).toEqual(snapshot('mine', {search: 'toner'}))
  })

  it('writes a shipped view as its id and a view of the user with its whole state', () => {
    const mine: CollectionView = {id: 'mine', label: 'Mine', state: {search: 'toner', columns: ['title']}}
    const {result} = setup({userViews: [mine]})
    act(() => result.current.onSnapshotChange(snapshot('open', views[1].state)))
    expect(lastHref()).toBe('/tasks?view=open')
    act(() => result.current.onSnapshotChange(snapshot('mine', mine.state)))
    expect(lastHref()).toBe('/tasks?view=mine&q=toner&f=&sort=&group=-&cols=title&w=&as=table&d=')
  })

  it('tells a shipped view by `readonly: true` alone: without the flag it is written like a view of a user', () => {
    const unmarked: CollectionView[] = [{id: 'all', label: 'All', state: {}}, {id: 'open', label: 'Open', state: {search: 'toner'}}]
    const {result} = setup({views: unmarked})
    act(() => result.current.onSnapshotChange(snapshot('open', {search: 'toner'})))
    expect(lastHref()).toBe('/tasks?view=open&q=toner&f=&sort=&group=-&cols=*&w=&as=table&d=')
  })

  it('opens the link of a view of the user in the same state for someone who does not have the view', () => {
    const mine: CollectionView = {id: 'mine', label: 'Mine', state: {search: 'toner', filters: [{field: 'status', operator: 'in', values: ['active']}]}}
    const sender = setup({userViews: [mine]})
    act(() => sender.result.current.onSnapshotChange(snapshot('mine', mine.state)))
    const link = lastHref()
    sender.unmount()

    navigation.query = link.split('?')[1]
    const recipient = setup()
    expect(recipient.result.current.snapshot).toEqual(snapshot('all', mine.state))
  })

  it('takes a view type from the address only when the collection offers it', () => {
    navigation.query = 'as=cards'
    expect(setup({viewTypes: ['table', 'cards']}).result.current.snapshot.state.viewType).toBe('cards')
    navigation.query = 'as=evil'
    expect(setup({viewTypes: ['table', 'cards']}).result.current.snapshot.state.viewType).toBe('table')
  })

  it('leaves a column list of every field in its order out of the address, as the collection does not count it as changed', () => {
    const {result} = setup()
    act(() => result.current.onSnapshotChange(snapshot('all', {columns: fields.map(field => field.id)})))
    expect(navigation.router.replace).not.toHaveBeenCalled()
    act(() => result.current.onSnapshotChange(snapshot('all', {columns: ['title']})))
    expect(lastHref()).toBe('/tasks?cols=title')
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

  describe('two collections in one address', () => {
    function setupTwo() {
      return renderHook(() => {
        const a = useCollection({id: 'a', fields, rows, getRowId: row => row.id, views, ...useUrlCollection({fields, views, prefix: 'a'})})
        const b = useCollection({id: 'b', fields, rows, getRowId: row => row.id, views, ...useUrlCollection({fields, views, prefix: 'b'})})
        return {a, b}
      })
    }

    it('builds the change of one collection on the change of the other that is still on its way', () => {
      const {result, rerender} = setupTwo()
      act(() => result.current.a.setSearch('toner'))
      expect(lastHref()).toBe('/tasks?a.q=toner')
      // The navigation has not arrived, as during a round trip to the server.
      act(() => result.current.b.setSearch('router'))
      expect(lastHref()).toBe('/tasks?a.q=toner&b.q=router')
      expect(result.current.a.state.search).toBe('toner')
      expect(result.current.b.state.search).toBe('router')

      // The later navigation takes the place of the earlier one: the address goes straight to the second.
      arrive(lastHref(), rerender)
      expect(result.current.a.state.search).toBe('toner')
      expect(result.current.b.state.search).toBe('router')
    })

    it('keeps the change of the second collection while the address passes the first', () => {
      const {result, rerender} = setupTwo()
      act(() => result.current.a.setSearch('toner'))
      const first = lastHref()
      act(() => result.current.b.setSearch('router'))
      const second = lastHref()
      arrive(first, rerender)
      expect(result.current.a.state.search).toBe('toner')
      expect(result.current.b.state.search).toBe('router')
      arrive(second, rerender)
      expect(result.current.b.state.search).toBe('router')
    })

    it('forgets a navigation that never arrived once no collection is on the page', () => {
      const first = setupTwo()
      act(() => first.result.current.a.setSearch('toner'))
      first.unmount()
      navigation.router.replace.mockClear()

      const second = setupTwo()
      act(() => second.result.current.b.setSearch('router'))
      expect(lastHref()).toBe('/tasks?b.q=router')
    })
  })

  describe('with the views of the user', () => {
    const storageKey = localStorageViewsKey('tasks')

    function setupWithStorage() {
      return renderHook(() => {
        const [userViews, setUserViews] = useLocalStorageViews('tasks')
        const config = {fields, views, userViews}
        const address = useUrlCollection(config)
        return useCollection({...config, id: 'tasks', rows, getRowId: row => row.id, onUserViewsChange: setUserViews, ...address})
      })
    }

    beforeEach(() => window.localStorage.removeItem(storageKey))

    it('activates a view of the user through one configuration for both hooks', () => {
      window.localStorage.setItem(storageKey, JSON.stringify([{id: 'mine', label: 'Mine', state: {search: 'toner'}}]))
      const {result, rerender} = setupWithStorage()
      act(() => result.current.setView('mine'))
      arrive(lastHref(), rerender)
      expect(result.current.activeView?.id).toBe('mine')
      expect(result.current.dirty).toBe(false)
      expect(result.current.state.search).toBe('toner')
    })

    it('reads the address of a stored view first without the views, then with them', () => {
      // The storage is empty while the server renders and the browser hydrates; it fills in right after.
      navigation.query = 'view=mine&q=toner&f=&sort=&group=-&cols=*&w=&as=table&d='
      const {result} = setupWithStorage()
      expect(result.current.activeView?.id).toBe('all')
      expect(result.current.state.search).toBe('toner')
      expect(result.current.dirty).toBe(true)

      const stored = JSON.stringify([{id: 'mine', label: 'Mine', state: {search: 'toner'}}])
      act(() => {
        window.localStorage.setItem(storageKey, stored)
        window.dispatchEvent(new StorageEvent('storage', {key: storageKey, newValue: stored}))
      })
      expect(result.current.activeView?.id).toBe('mine')
      expect(result.current.dirty).toBe(false)
      // Reading alone never writes the address.
      expect(navigation.router.replace).not.toHaveBeenCalled()
    })

    it('writes the address of a view right when it is saved as it reads from then on', () => {
      const {result, rerender} = setupWithStorage()
      act(() => result.current.setSearch('router'))
      arrive(lastHref(), rerender)
      let id = ''
      act(() => {
        id = result.current.saveViewAs!('Routers')
      })
      const saved = lastHref()
      expect(saved).toBe(`/tasks?view=${id}&q=router&f=&sort=&group=-&cols=*&w=&as=table&d=`)
      arrive(saved, rerender)
      expect(result.current.activeView?.id).toBe(id)
      expect(result.current.dirty).toBe(false)
      // Leaving the view and coming back gives the same address.
      act(() => result.current.setView('all'))
      arrive(lastHref(), rerender)
      act(() => result.current.setView(id))
      expect(lastHref()).toBe(saved)
    })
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

describe('useGuardedRouter', () => {
  it('navigates at once without unsaved changes', async () => {
    const {result} = renderHook(() => useGuardedRouter())
    await expect(result.current.push('/tickets/2', {scroll: false})).resolves.toBe(true)
    expect(navigation.router.push).toHaveBeenCalledWith('/tickets/2', {scroll: false})
    await expect(result.current.back()).resolves.toBe(true)
    expect(navigation.router.back).toHaveBeenCalledTimes(1)
  })

  it('asks the leave guards first and stays when the user does', async () => {
    let answer = false
    const confirm = vi.fn(async () => answer)
    const unregister = registerLeaveGuard({active: () => true, confirm})
    const {result} = renderHook(() => useGuardedRouter())
    await expect(result.current.replace('/tickets')).resolves.toBe(false)
    await expect(result.current.forward()).resolves.toBe(false)
    expect(navigation.router.replace).not.toHaveBeenCalled()
    expect(navigation.router.forward).not.toHaveBeenCalled()

    answer = true
    await expect(result.current.replace('/tickets')).resolves.toBe(true)
    expect(navigation.router.replace).toHaveBeenCalledWith('/tickets', undefined)
    expect(confirm).toHaveBeenCalledTimes(3)
    unregister()
  })

  it('keeps its result while the router stays', () => {
    const {result, rerender} = renderHook(() => useGuardedRouter())
    const first = result.current
    rerender()
    expect(result.current).toBe(first)
  })
})

describe('useUrlDetail', () => {
  it('reads the open entry from the address', () => {
    navigation.query = 'view=open&open=T-1042'
    const {result} = renderHook(() => useUrlDetail())
    expect(result.current.openId).toBe('T-1042')
  })

  it('opens and closes an entry through the history, without the router, keeping every other parameter and the fragment', () => {
    navigation.query = 'view=open'
    window.history.replaceState(null, '', '/tasks?view=open#list')
    const length = window.history.length
    const {result, rerender} = renderHook(() => useUrlDetail())
    expect(result.current.openId).toBeNull()
    act(() => result.current.onOpenIdChange('T-7'))
    expect(location()).toBe('/tasks?view=open&open=T-7#list')
    expect(window.history.length).toBe(length)
    expect(navigation.router.replace).not.toHaveBeenCalled()
    arrive(location(), rerender)
    expect(result.current.openId).toBe('T-7')

    act(() => result.current.onOpenIdChange(null))
    expect(location()).toBe('/tasks?view=open#list')
  })

  it('answers with the entry chosen at once, before the address has caught up, and with the address once it moves', () => {
    navigation.query = 'view=open'
    const {result, rerender} = renderHook(() => useUrlDetail())
    act(() => result.current.onOpenIdChange('T-7'))
    expect(result.current.openId).toBe('T-7')
    act(() => result.current.onOpenIdChange(null))
    expect(result.current.openId).toBeNull()
    arrive('/tasks?view=open&open=T-9', rerender)
    expect(result.current.openId).toBe('T-9')
  })

  it('adds an entry to the history and writes its own parameter when asked to', () => {
    const length = window.history.length
    const {result} = renderHook(() => useUrlDetail({param: 'detail', history: 'push'}))
    act(() => result.current.onOpenIdChange('T-7'))
    expect(location()).toBe('/tasks?detail=T-7')
    expect(window.history.length).toBe(length + 1)
    expect(navigation.router.push).not.toHaveBeenCalled()
  })

  it.each(['replace', 'push'] as const)('hands the address to the router of Next with history %s', (history) => {
    const {result, rerender} = renderHook(() => useUrlDetail({history}))
    const restore = patchHistoryLikeNext(rerender)
    try {
      act(() => result.current.onOpenIdChange('T-7'))
      expect(navigation.query).toBe('open=T-7')
      act(() => result.current.onOpenIdChange('T-9'))
      expect(navigation.query).toBe('open=T-9')
      expect(window.history.state).toEqual({__NA: true})
      expect(navigation.router[history]).not.toHaveBeenCalled()
    } finally {
      restore()
    }
  })

  it('follows the address back and forward through the entries it added', async () => {
    const {result, rerender} = renderHook(() => useUrlDetail({history: 'push'}))
    const restore = patchHistoryLikeNext(rerender)
    const travel = (method: 'back' | 'forward', query: string) =>
      act(async () => {
        window.history[method]()
        await vi.waitFor(() => expect(navigation.query).toBe(query))
      })
    try {
      act(() => result.current.onOpenIdChange('T-7'))
      act(() => result.current.onOpenIdChange('T-9'))
      await travel('back', 'open=T-7')
      expect(result.current.openId).toBe('T-7')
      await travel('back', '')
      expect(result.current.openId).toBeNull()
      await travel('forward', 'open=T-7')
      expect(result.current.openId).toBe('T-7')
    } finally {
      restore()
    }
  })

  it('does not write when the address already says it', () => {
    navigation.query = 'open=T-7'
    window.history.replaceState(null, '', '/tasks?open=T-7')
    const replace = vi.spyOn(window.history, 'replaceState')
    const {result} = renderHook(() => useUrlDetail())
    act(() => result.current.onOpenIdChange('T-7'))
    expect(replace).not.toHaveBeenCalled()
    replace.mockRestore()
  })

  it('builds on a change of a collection on the page that is still on its way, and the other way round', () => {
    const {result} = renderHook(() => ({collection: useUrlCollection(base), detail: useUrlDetail()}))
    const params = () => Object.fromEntries(new URLSearchParams(lastHref().split('?')[1]))
    act(() => result.current.collection.onSnapshotChange(snapshot('all', {search: 'router'})))
    expect(params()).toEqual({q: 'router'})
    act(() => result.current.detail.onOpenIdChange('2'))
    expect(params()).toEqual({q: 'router', open: '2'})
    act(() => result.current.collection.onSnapshotChange(snapshot('all', {search: 'printer'})))
    expect(params()).toEqual({q: 'printer', open: '2'})
  })
})


describe('useUrlCollection with the default view of the user', () => {
  it('opens the default view of the user on an address without parameters of the collection', () => {
    const {result} = setup({userDefaultView: 'open'})
    expect(result.current.snapshot.view).toBe('open')
  })

  it('names the view of the app in the address when the user has another default, and the cursor as after', () => {
    const {result} = setup({userDefaultView: 'open'})
    act(() => result.current.onSnapshotChange(snapshot('all')))
    expect(lastHref()).toBe('/tasks?view=all')
    // Any parameter of the collection names the view of the app: `view` is no longer needed.
    act(() => result.current.onSnapshotChange({...snapshot('all'), after: 'c-25'}))
    expect(lastHref()).toBe('/tasks?after=c-25')
  })
})
