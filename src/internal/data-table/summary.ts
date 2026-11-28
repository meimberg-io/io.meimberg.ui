// Group header rows and the footer span the table: one cell holds the label,
// the numeric columns that have an aggregate show it under their column.

import type {ColumnView} from './use-data-table'

export type SummaryCell<Row> =
  | {kind: 'select' | 'actions' | 'filler'; key: string; view: ColumnView<Row>; colSpan: 1}
  | {kind: 'label'; key: string; views: ColumnView<Row>[]; colSpan: number; aggregate?: ColumnView<Row>}
  | {kind: 'aggregate'; key: string; view: ColumnView<Row>; colSpan: 1}
  | {kind: 'empty'; key: string; view: ColumnView<Row>; colSpan: 1}

/**
 * The cells of a summary row. The label cell covers the field columns up to
 * the first one with an aggregate and at least one column. When the first
 * field column has an aggregate itself, the label cell holds that one column
 * and carries the aggregate (`aggregate`): label at the start, value at the end.
 */
export function summaryCells<Row>(views: readonly ColumnView<Row>[], aggregateIds: ReadonlySet<string>): SummaryCell<Row>[] {
  const cells: SummaryCell<Row>[] = []
  let labelDone = false
  for (let index = 0; index < views.length; index += 1) {
    const view = views[index]!
    if (view.kind === 'select' || view.kind === 'actions' || view.kind === 'filler') {
      cells.push({kind: view.kind, key: view.id, view, colSpan: 1})
      continue
    }
    if (!labelDone) {
      if (aggregateIds.has(view.id)) {
        cells.push({kind: 'label', key: `label:${view.id}`, views: [view], colSpan: 1, aggregate: view})
        labelDone = true
        continue
      }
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
