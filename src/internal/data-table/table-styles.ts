import type {CSSProperties} from 'react'
import type {ColumnView} from './use-data-table'

/** Sticky offset of a pinned column. */
export function pinStyle<Row>(view: ColumnView<Row>): CSSProperties | undefined {
  if (view.pin === 'start') return {position: 'sticky', left: view.offset}
  if (view.pin === 'end') return {position: 'sticky', right: view.offset}
  return undefined
}

/** Shadow on the pinned edge that faces scrolled content. */
const EDGE_START = 'shadow-[inset_-1px_0_0_var(--border),4px_0_6px_-4px_rgb(0_0_0/0.18)]'
const EDGE_END = 'shadow-[inset_1px_0_0_var(--border),-4px_0_6px_-4px_rgb(0_0_0/0.18)]'

export function edgeClass<Row>(view: ColumnView<Row>, scroll: {atStart: boolean; atEnd: boolean}): string | undefined {
  if (!view.edge) return undefined
  if (view.pin === 'start' && !scroll.atStart) return EDGE_START
  if (view.pin === 'end' && !scroll.atEnd) return EDGE_END
  return undefined
}
