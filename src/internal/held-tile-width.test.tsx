import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, render} from '@testing-library/react'
import {useHeldTileWidth} from './held-tile-width'

function Probe({beside}: {beside: boolean}) {
  const {width, ref} = useHeldTileWidth<HTMLDivElement>(true, beside)
  return (
    <div ref={ref} data-testid="grid" data-held={width ?? 'none'}>
      <div data-testid="tile">One</div>
    </div>
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('useHeldTileWidth', () => {
  it('takes the width of a tile as the area opens and lets it go once the list has its width again', () => {
    let resized: () => void = () => {}
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resized = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    const {getByTestId, rerender} = render(<Probe beside={false} />)
    const grid = getByTestId('grid')
    const held = () => grid.dataset.held
    let gridWidth = 1200
    Object.defineProperty(grid, 'clientWidth', {configurable: true, get: () => gridWidth})
    getByTestId('grid').style.gridTemplateColumns = '290px 290px'
    expect(held()).toBe('none')

    rerender(<Probe beside />)
    expect(held()).toBe('290px')

    gridWidth = 760
    rerender(<Probe beside={false} />)
    act(() => resized())
    expect(held()).toBe('290px')

    gridWidth = 1200
    act(() => resized())
    expect(held()).toBe('none')
  })

  it('holds the width the tiles had before the area appeared, not what is left as it takes its gap', () => {
    const {getByTestId, rerender} = render(<Probe beside={false} />)
    const grid = getByTestId('grid')
    grid.style.gridTemplateColumns = '294.5px 294.5px'
    rerender(<Probe beside={false} />)
    grid.style.gridTemplateColumns = '290px 290px'
    rerender(<Probe beside />)
    expect(grid.dataset.held).toBe('294.5px')
  })

  it('lets the width go after a while should the list not reach its old width', () => {
    vi.useFakeTimers()
    const {getByTestId, rerender} = render(<Probe beside={false} />)
    const held = () => getByTestId('grid').dataset.held
    getByTestId('grid').style.gridTemplateColumns = '290px 290px'
    rerender(<Probe beside />)
    rerender(<Probe beside={false} />)
    expect(held()).toBe('290px')
    act(() => vi.advanceTimersByTime(1000))
    expect(held()).toBe('none')
  })
})
