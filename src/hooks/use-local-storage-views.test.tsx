import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {act, render, renderHook, screen} from '@testing-library/react'
import {hydrateRoot} from 'react-dom/client'
import {renderToString} from 'react-dom/server'
import type {CollectionView} from '../lib/collection'
import {localStorageViewsKey, useLocalStorageViews} from './use-local-storage-views'

const mine: CollectionView = {id: 'mine', label: 'Mine', state: {search: 'printer'}}
const other: CollectionView = {id: 'other', label: 'Other', state: {density: 'compact'}, pinnedFilters: ['status']}

function store(collectionId: string, value: unknown) {
  window.localStorage.setItem(localStorageViewsKey(collectionId), typeof value === 'string' ? value : JSON.stringify(value))
}

function stored(collectionId: string): unknown {
  const raw = window.localStorage.getItem(localStorageViewsKey(collectionId))
  return raw === null ? null : JSON.parse(raw)
}

/** What another tab does: it writes the storage, and this tab hears of it. */
function writeFromAnotherTab(collectionId: string, value: unknown) {
  const key = localStorageViewsKey(collectionId)
  const newValue = value === null ? null : JSON.stringify(value)
  if (newValue === null) window.localStorage.removeItem(key)
  else window.localStorage.setItem(key, newValue)
  window.dispatchEvent(new StorageEvent('storage', {key, newValue}))
}

function Labels({collectionId}: {collectionId: string}) {
  const [views] = useLocalStorageViews(collectionId)
  return <p data-testid="labels">{views.map(view => view.label).join(', ') || 'none'}</p>
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useLocalStorageViews', () => {
  it('is empty when nothing is stored', () => {
    const {result} = renderHook(() => useLocalStorageViews('tasks'))
    expect(result.current[0]).toEqual([])
  })

  it('reads the stored views', () => {
    store('tasks', [mine, other])
    const {result} = renderHook(() => useLocalStorageViews('tasks'))
    expect(result.current[0]).toEqual([mine, other])
  })

  it('writes under a key of the collection', () => {
    const {result} = renderHook(() => useLocalStorageViews('tasks'))
    act(() => result.current[1]([mine]))
    expect(result.current[0]).toEqual([mine])
    expect(localStorageViewsKey('tasks')).toBe('meimberg-ui:collection-views:tasks')
    expect(stored('tasks')).toEqual([mine])
    expect(stored('orders')).toBeNull()
  })

  it('keeps the views of two collections apart', () => {
    store('orders', [other])
    const tasks = renderHook(() => useLocalStorageViews('tasks'))
    const orders = renderHook(() => useLocalStorageViews('orders'))
    act(() => tasks.result.current[1]([mine]))
    expect(tasks.result.current[0]).toEqual([mine])
    expect(orders.result.current[0]).toEqual([other])
  })

  it('follows a change of the collection id', () => {
    store('tasks', [mine])
    store('orders', [other])
    const {result, rerender} = renderHook(({id}) => useLocalStorageViews(id), {initialProps: {id: 'tasks'}})
    expect(result.current[0]).toEqual([mine])
    rerender({id: 'orders'})
    expect(result.current[0]).toEqual([other])
    act(() => result.current[1]([]))
    expect(stored('orders')).toEqual([])
    expect(stored('tasks')).toEqual([mine])
  })

  it('returns the same array while the content is the same', () => {
    store('tasks', [mine])
    const {result, rerender} = renderHook(() => useLocalStorageViews('tasks'))
    const [views, setViews] = result.current
    rerender()
    expect(result.current[0]).toBe(views)
    expect(result.current[1]).toBe(setViews)
  })

  it.each([
    ['text that is no JSON', '{not json'],
    ['a value that is no list', '{"id":"mine"}'],
    ['null', 'null'],
    ['an empty string', ''],
  ])('reads %s as empty', (_, raw) => {
    store('tasks', raw)
    const {result} = renderHook(() => useLocalStorageViews('tasks'))
    expect(result.current[0]).toEqual([])
  })

  it('drops entries and state that are malformed', () => {
    store('tasks', [mine, {id: 'broken'}, 7, {id: 'odd', label: 'Odd', state: {filters: 'none', search: 'x', density: 'tiny'}}])
    const {result} = renderHook(() => useLocalStorageViews('tasks'))
    expect(result.current[0]).toEqual([mine, {id: 'odd', label: 'Odd', state: {search: 'x'}}])
  })

  it('shows a change made in the same tab to every user of the collection', () => {
    const first = renderHook(() => useLocalStorageViews('tasks'))
    const second = renderHook(() => useLocalStorageViews('tasks'))
    act(() => first.result.current[1]([mine]))
    expect(second.result.current[0]).toEqual([mine])
  })

  it('follows a change made in another tab', () => {
    store('tasks', [mine])
    const {result} = renderHook(() => useLocalStorageViews('tasks'))
    act(() => writeFromAnotherTab('tasks', [mine, other]))
    expect(result.current[0]).toEqual([mine, other])
    act(() => writeFromAnotherTab('tasks', null))
    expect(result.current[0]).toEqual([])
  })

  it('follows another tab clearing the storage', () => {
    store('tasks', [mine])
    const {result} = renderHook(() => useLocalStorageViews('tasks'))
    act(() => {
      window.localStorage.clear()
      window.dispatchEvent(new StorageEvent('storage', {key: null}))
    })
    expect(result.current[0]).toEqual([])
  })

  it('stops listening when it unmounts', () => {
    const remove = vi.spyOn(window, 'removeEventListener')
    const {unmount} = renderHook(() => useLocalStorageViews('tasks'))
    unmount()
    expect(remove).toHaveBeenCalledWith('storage', expect.any(Function))
  })

  it('keeps the views for the session when the storage refuses the write', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError')
    })
    const {result} = renderHook(() => useLocalStorageViews('refused'))
    act(() => result.current[1]([mine]))
    expect(result.current[0]).toEqual([mine])
    expect(stored('refused')).toBeNull()
    vi.restoreAllMocks()
    act(() => result.current[1]([mine, other]))
    expect(stored('refused')).toEqual([mine, other])
  })

  it('reads as empty when the storage cannot be read', () => {
    store('tasks', [mine])
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Access is denied.', 'SecurityError')
    })
    const {result} = renderHook(() => useLocalStorageViews('tasks'))
    expect(result.current[0]).toEqual([])
  })

  it('renders empty on the server and fills in after hydration without a mismatch', async () => {
    store('tasks', [mine, other])
    const html = renderToString(<Labels collectionId="tasks" />)
    expect(html).toContain('none')

    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)
    const recoverable = vi.fn()
    let root: ReturnType<typeof hydrateRoot>
    await act(async () => {
      root = hydrateRoot(container, <Labels collectionId="tasks" />, {onRecoverableError: recoverable})
    })
    expect(container.textContent).toBe('Mine, Other')
    expect(recoverable).not.toHaveBeenCalled()
    expect(errors).not.toHaveBeenCalled()
    await act(async () => root.unmount())
    container.remove()
  })

  it('renders the stored views on a client render', () => {
    store('tasks', [mine])
    render(<Labels collectionId="tasks" />)
    expect(screen.getByTestId('labels')).toHaveTextContent('Mine')
  })
})
