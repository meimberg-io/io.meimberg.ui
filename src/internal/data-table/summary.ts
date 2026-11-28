// Group header rows and the footer span the table: one cell holds the label,
// the numeric columns that have an aggregate show it under their column.

import type {ColumnView} from './use-data-table'

export type SummaryCell<Row> =
  | {kind: 'select' | 'actions'; key: string; view: ColumnView<Row>; colSpan: 1}
  | {kind: 'label'; key: string; views: ColumnView<Row>[]; colSpan: number}
  | {kind: 'aggregate'; key: string; view: ColumnView<Row>; colSpan: 1}
  | {kind: 'empty'; key: string; view: ColumnView<Row>; colSpan: 1}

/**
 * The cells of a summary row. The label cell covers the field columns up to
 * the first one with an aggregate and at least one column; an aggregate of
 * that first column is not shown.
 */
export function summaryCells<Row>(views: readonly ColumnView<Row>[], aggregateIds: ReadonlySet<string>): SummaryCell<Row>[] {
  const cells: SummaryCell<Row>[] = []
  let labelDone = false
  for (let index = 0; index < views.length; index += 1) {
    const view = views[index]!
    if (view.kind === 'select' || view.kind === 'actions') {
      cells.push({kind: view.kind, key: view.id, view, colSpan: 1})
      continue
    }
    if (!labelDone) {
      const covered: ColumnView<Row>[] = [view]
      for (let next = index + 1; next < views.length; next += 1) {
        const candidate = views[next]!
        if (candidate.kind !== 'field' || aggregateIds.has(candidate.id)) break
        covered.push(candidate)
      }
      cells.push({kind: 'label', key: `label:${view.id}`, views: covered, colSpan: covered.length})
      index += covered.length - 1
      labelDone = true
      continue
    }
    cells.push({kind: aggregateIds.has(view.id) ? 'aggregate' : 'empty', key: view.id, view, colSpan: 1})
  }
  return cells
}
