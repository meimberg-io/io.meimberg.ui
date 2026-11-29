import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, render, screen} from '@testing-library/react'
import {ScrollableContent} from './ScrollableContent'

/** Lets the frame report `scrollHeight` against a `clientHeight` of 384 and collects the resize callbacks. */
function layout(scrollHeight: {current: number}) {
  const callbacks: ResizeObserverCallback[] = []
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(() => scrollHeight.current)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => 384)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: ResizeObserverCallback) {
        callbacks.push(callback)
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  return () => act(() => callbacks.forEach(callback => callback([], {} as ResizeObserver)))
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('ScrollableContent', () => {
  it('renders children in a clamped, scrollable frame', () => {
    render(<ScrollableContent data-testid="scroll">Long text</ScrollableContent>)
    const el = screen.getByTestId('scroll')
    expect(el).toHaveTextContent('Long text')
    expect(el.className).toContain('max-h-96')
    expect(el.className).toContain('overflow-y-auto')
  })

  it('merges className (overrides the height clamp) and passes attributes through', () => {
    render(
      <ScrollableContent data-testid="scroll" className="max-h-48" role="region" aria-label="Body">
        Text
      </ScrollableContent>,
    )
    const el = screen.getByRole('region', {name: 'Body'})
    expect(el.className).toContain('max-h-48')
    expect(el.className).not.toContain('max-h-96')
  })

  it('is reachable by keyboard, with a focus ring, while its content overflows', () => {
    layout({current: 900})
    render(<ScrollableContent data-testid="scroll">Long text</ScrollableContent>)
    const el = screen.getByTestId('scroll')
    expect(el).toHaveAttribute('tabindex', '0')
    expect(el.className).toContain('focus-visible:ring-2')
  })

  it('stays out of the tab order while its content fits', () => {
    layout({current: 384})
    render(<ScrollableContent data-testid="scroll">Short text</ScrollableContent>)
    expect(screen.getByTestId('scroll')).not.toHaveAttribute('tabindex')
  })

  it('joins the tab order once its content grows past the clamp', () => {
    const height = {current: 200}
    const resize = layout(height)
    render(<ScrollableContent data-testid="scroll">Text</ScrollableContent>)
    expect(screen.getByTestId('scroll')).not.toHaveAttribute('tabindex')
    height.current = 900
    resize()
    expect(screen.getByTestId('scroll')).toHaveAttribute('tabindex', '0')
  })

  it('is always reachable by keyboard where it cannot measure its content', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    render(<ScrollableContent data-testid="scroll">Text</ScrollableContent>)
    expect(screen.getByTestId('scroll')).toHaveAttribute('tabindex', '0')
  })

  it('is a region named by `label`', () => {
    render(<ScrollableContent label="Mail body">Text</ScrollableContent>)
    expect(screen.getByRole('region', {name: 'Mail body'})).toHaveTextContent('Text')
  })
})
