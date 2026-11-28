import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {render} from '@testing-library/react'
import {useOverflow} from './use-overflow'

// jsdom lays nothing out: the widths come from data attributes, read where the hook measures.
const ITEM_WIDTH = 90
const MORE_WIDTH = 32

function widthOf(element: Element): number {
  const html = element as HTMLElement
  if (html.dataset.width !== undefined) return Number(html.dataset.width)
  if (html.dataset.overflowItem !== undefined) return ITEM_WIDTH
  if (html.dataset.overflowMore !== undefined) return MORE_WIDTH
  return 0
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const width = widthOf(this)
    return {width, height: 24, top: 0, left: 0, right: width, bottom: 24, x: 0, y: 0, toJSON: () => ({})} as DOMRect
  })
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return widthOf(this)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

function Bar({width, count}: {width: number; count: number}) {
  const {containerRef, visible, hidden} = useOverflow<HTMLDivElement>({count, signature: String(count)})
  return (
    <div ref={containerRef} data-width={width} data-overflow-list style={{columnGap: '8px'}}>
      {Array.from({length: count}, (_, index) =>
        visible === null || visible.includes(index) ? (
          <span key={index} data-overflow-item={index}>
            {`Action ${index}`}
          </span>
        ) : null,
      )}
      {hidden.length > 0 && (
        <span data-overflow-more data-testid="more">
          {hidden.length}
        </span>
      )}
    </div>
  )
}

describe('useOverflow', () => {
  it('settles with no visible item when the first one does not fit beside the more control', () => {
    // 90 + 8 + 32 = 130 px: one px more than the 129 px of the container. Without the gap it would fit (122 px).
    const {container, getByTestId} = render(<Bar width={129} count={5} />)
    expect(container.querySelectorAll('[data-overflow-item]')).toHaveLength(0)
    expect(getByTestId('more').textContent).toBe('5')
  })

  it('keeps the first item once the room holds it, the gap and the more control', () => {
    const {container} = render(<Bar width={130} count={5} />)
    expect(container.querySelectorAll('[data-overflow-item]')).toHaveLength(1)
  })
})
