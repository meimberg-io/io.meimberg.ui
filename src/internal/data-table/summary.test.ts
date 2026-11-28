import {describe, expect, it} from 'vitest'
import {summaryCells} from './summary'
import type {ColumnView} from './use-data-table'

function view(id: string, kind: ColumnView<unknown>['kind'] = 'field'): ColumnView<unknown> {
  return {id, kind, size: 100, minSize: 64, maxSize: 1200, pin: false, offset: 0, edge: false, numeric: false, sortable: false, sortDirection: false, sortIndex: -1}
}

describe('summaryCells', () => {
  it('spans the label over the columns before the first aggregate', () => {
    const views = [view('__select', 'select'), view('title'), view('status'), view('budget'), view('hours'), view('__actions', 'actions')]
    const cells = summaryCells(views, new Set(['budget', 'hours']))
    expect(cells.map(cell => [cell.kind, cell.colSpan])).toEqual([
      ['select', 1],
      ['label', 2],
      ['aggregate', 1],
      ['aggregate', 1],
      ['actions', 1],
    ])
  })

  it('leaves columns without an aggregate empty after the label', () => {
    const cells = summaryCells([view('title'), view('budget'), view('note')], new Set(['budget']))
    expect(cells.map(cell => cell.kind)).toEqual(['label', 'aggregate', 'empty'])
  })

  it('gives the label one column and the aggregate of the column when the first column has one', () => {
    const budget = view('budget')
    const cells = summaryCells([budget, view('hours')], new Set(['budget', 'hours']))
    expect(cells.map(cell => [cell.kind, cell.colSpan])).toEqual([
      ['label', 1],
      ['aggregate', 1],
    ])
    expect(cells[0]).toMatchObject({aggregate: budget})
  })

  it('carries no aggregate on a label that spans several columns', () => {
    const cells = summaryCells([view('title'), view('budget')], new Set(['budget']))
    expect(cells[0]).not.toHaveProperty('aggregate')
  })

  it('spans the whole width without aggregates', () => {
    const cells = summaryCells([view('a'), view('b'), view('c')], new Set())
    expect(cells.map(cell => [cell.kind, cell.colSpan])).toEqual([['label', 3]])
  })
})
