import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, render} from '@testing-library/react'
import type {TileFit} from '../hooks/list-detail-context'
import {useTileMetrics} from './tile-metrics'

function Probe({report, beside}: {report: (fit: TileFit) => void; beside: boolean}) {
  const ref = useTileMetrics<HTMLDivElement>(report, beside)
  return (
    <div ref={ref} style={{gridTemplateColumns: '294.5px 294.5px', columnGap: '16px'}}>
      <div>One</div>
    </div>
  )
}

describe('useTileMetrics', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('reports the width and gap of the tiles when the grid changes size with no area beside the list, and nothing beside one', () => {
    const resizes: (() => void)[] = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resizes.push(callback)
        }
        observe() {}
        disconnect() {}
      },
    )
    const report = vi.fn()
    const {rerender} = render(<Probe report={report} beside={false} />)
    expect(report).not.toHaveBeenCalled()
    act(() => resizes.forEach(resize => resize()))
    expect(report).toHaveBeenLastCalledWith({tile: 294.5, gap: 16, grid: 0})

    report.mockClear()
    rerender(<Probe report={report} beside />)
    act(() => resizes.forEach(resize => resize()))
    expect(report).not.toHaveBeenCalled()
  })
})
