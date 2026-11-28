import type {CSSProperties} from 'react'
import {cn} from '../../lib/cn'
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

const PINNED_BODY = 'z-10 bg-card group-hover:bg-surface-2 group-aria-selected:bg-surface-2'
const PINNED_SUMMARY = 'z-10 bg-surface-2'

/** Classes of a body or skeleton cell; `summary` is the pinned look of group header cells. */
export function bodyCellClass<Row>(view: ColumnView<Row>, scroll: {atStart: boolean; atEnd: boolean}, summary = false): string {
  return cn(
    'h-row truncate border-b px-cell-x align-middle',
    view.numeric && 'text-right',
    view.pin && (summary ? PINNED_SUMMARY : PINNED_BODY),
    edgeClass(view, scroll),
  )
}
