import {describe, expect, it} from 'vitest'
import {fittedPanelWidth} from './ListDetailPage'

const list = (row: number, width: number) => row - 24 - width
const columns = (count: number) => count * 294.5 + (count - 1) * 24

describe('fittedPanelWidth', () => {
  it('leaves the list whole columns at their usual gap, the area nearest the golden width', () => {
    const width = fittedPanelWidth(1600, 24, {tile: 294.5, gap: 24, grid: 1600}, 0)
    expect(list(1600, width) - columns(3)).toBeGreaterThanOrEqual(0)
    expect(list(1600, width) - columns(3)).toBeLessThan(1)
  })

  it('lets the area grow past its largest width rather than leave a wide gap', () => {
    const width = fittedPanelWidth(1250, 24, {tile: 294.5, gap: 24, grid: 1250}, 0)
    expect(width).toBeGreaterThan(560)
    expect(list(1250, width) - columns(2)).toBeLessThan(1)
  })

  it('keeps the golden width when not even one column leaves the area its least width', () => {
    expect(fittedPanelWidth(1000, 24, {tile: 900, gap: 24, grid: 1000}, 0)).toBe(382)
  })
})
