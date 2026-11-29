import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, renderHook} from '@testing-library/react'
import {renderToString} from 'react-dom/server'
import {useIsMobile} from './use-mobile'

/** A `matchMedia` whose narrow query matches while `narrow.value` holds; `change` tells the listeners. */
function fakeScreen(narrow: {value: boolean}) {
  const listeners = new Set<() => void>()
  vi.spyOn(window, 'matchMedia').mockImplementation(
    query =>
      ({
        media: query,
        get matches() {
          return narrow.value
        },
        addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
      }) as unknown as MediaQueryList,
  )
  return {
    change(value: boolean) {
      narrow.value = value
      for (const listener of listeners) listener()
    },
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useIsMobile', () => {
  it('knows the width in the first render on the client', () => {
    fakeScreen({value: true})
    const renders: boolean[] = []
    renderHook(() => {
      const narrow = useIsMobile()
      renders.push(narrow)
      return narrow
    })
    expect(renders[0]).toBe(true)
  })

  it('asks for the width of Tailwind’s max-md variant', () => {
    fakeScreen({value: false})
    renderHook(() => useIsMobile())
    expect(window.matchMedia).toHaveBeenCalledWith('(width < 48rem)')
  })

  it('follows the width when the window crosses md', () => {
    const screen = fakeScreen({value: false})
    const {result} = renderHook(() => useIsMobile())
    expect(result.current).toBe(false)
    act(() => screen.change(true))
    expect(result.current).toBe(true)
  })

  it('is false on the server', () => {
    function Probe() {
      return <span>{String(useIsMobile())}</span>
    }
    expect(renderToString(<Probe />)).toBe('<span>false</span>')
  })
})
