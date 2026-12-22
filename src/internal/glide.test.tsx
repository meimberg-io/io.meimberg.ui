import {afterEach, describe, expect, it, vi} from 'vitest'
import {render} from '@testing-library/react'
import {useGlideOnResize} from './glide'

function Probe() {
  const glide = useGlideOnResize<HTMLDivElement>()
  return (
    <div ref={glide} data-testid="grid">
      <div data-testid="first">One</div>
      <div data-testid="second">Two</div>
    </div>
  )
}

const box = (left: number, top: number) => ({left, top, right: left, bottom: top, width: 0, height: 0, x: left, y: top, toJSON: () => ({})})

/** Gives an element a layout place, as a browser would after laying out the grid. */
function place(element: HTMLElement, left: number, top: number) {
  Object.defineProperty(element, 'offsetLeft', {configurable: true, get: () => left})
  Object.defineProperty(element, 'offsetTop', {configurable: true, get: () => top})
  element.getBoundingClientRect = () => box(left, top)
}

afterEach(() => vi.unstubAllGlobals())

describe('useGlideOnResize', () => {
  it('lets an entry glide from its old place when the width of the grid moves it, and leaves an unmoved one alone', () => {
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
    const {getByTestId} = render(<Probe />)
    const grid = getByTestId('grid')
    const first = getByTestId('first')
    const second = getByTestId('second')
    grid.getBoundingClientRect = () => box(0, 0)
    const animate = vi.fn(() => ({cancel: () => {}}) as unknown as Animation)
    first.animate = animate
    second.animate = animate
    place(first, 0, 0)
    place(second, 300, 0)
    // The ref ran before the places were set: take them as a first layout would.
    resized()
    animate.mockClear()

    // A column no longer fits: the second entry moves to the next row, the first stays.
    place(second, 0, 400)
    resized()

    expect(animate).toHaveBeenCalledTimes(1)
    expect(animate).toHaveBeenCalledWith([{transform: 'translate(300px, -400px)'}, {transform: 'none'}], expect.objectContaining({duration: 260}))
  })

  it('lets an entry follow a small shift in its row without a glide, as the gaps of a spread row change', () => {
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
    const {getByTestId} = render(<Probe />)
    const grid = getByTestId('grid')
    const second = getByTestId('second')
    grid.getBoundingClientRect = () => box(0, 0)
    Object.defineProperty(second, 'offsetWidth', {configurable: true, get: () => 256})
    const animate = vi.fn(() => ({cancel: () => {}}) as unknown as Animation)
    second.animate = animate
    place(second, 300, 0)
    resized()
    animate.mockClear()
    place(second, 290, 0)
    resized()
    expect(animate).not.toHaveBeenCalled()
  })

  it('attaches and lets go without an error where no ResizeObserver exists', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const {getByTestId, unmount} = render(<Probe />)
    expect(getByTestId('grid')).toBeInTheDocument()
    unmount()
  })
})
