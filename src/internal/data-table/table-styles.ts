import type {CSSProperties} from 'react'
import {cn} from '../../lib/cn'
import {wrapLinesOf} from '../../lib/fields'
import type {ColumnView} from './use-data-table'

/**
 * The horizontal padding of a cell by the kind of its column. The select column has none: its cell is the click
 * target of the checkbox and, with a coarse pointer, as high as a tap target.
 */
export function cellPaddingClass<Row>(view: ColumnView<Row>): string {
  if (view.kind === 'select') return 'px-0 text-center pointer-coarse:h-tap'
  if (view.kind === 'actions') return 'px-1.5'
  return 'px-cell-x'
}

/** The number of lines the cells of a column show; 1 for a column that cuts its text off. */
export function wrapLinesOfView<Row>(view: ColumnView<Row>): number {
  return view.kind === 'field' && view.field !== undefined ? wrapLinesOf(view.field) : 1
}

/** A text clamped to `lines` lines; the rest is cut off with an ellipsis. */
export function lineClampStyle(lines: number): CSSProperties {
  return {display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: lines, overflow: 'hidden'}
}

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

const PINNED_BODY = 'z-10 bg-card group-hover:bg-surface-2 group-aria-selected:bg-surface-2 group-data-[current]:bg-surface-3'
const PINNED_SUMMARY = 'z-10 bg-surface-2'

/**
 * The focus ring of a row across a pinned cell, whose background covers the ring of the row: the lines above and
 * below, and the outer edge of the first or the last column. It replaces the shadow of a pinned edge while the row
 * has the focus. The row carries `group`.
 */
const FOCUS_LINES = {
  middle: 'group-focus-visible:shadow-[inset_0_2px_0_var(--ring),inset_0_-2px_0_var(--ring)]',
  first: 'group-focus-visible:shadow-[inset_2px_0_0_var(--ring),inset_0_2px_0_var(--ring),inset_0_-2px_0_var(--ring)]',
  last: 'group-focus-visible:shadow-[inset_-2px_0_0_var(--ring),inset_0_2px_0_var(--ring),inset_0_-2px_0_var(--ring)]',
} as const

/** The focus lines of a pinned cell at `position` in its row; nothing for a cell that does not cover the ring. */
export function focusLinesClass<Row>(view: ColumnView<Row>, position: number, count: number): string | undefined {
  if (!view.pin) return undefined
  return FOCUS_LINES[position === 0 ? 'first' : position === count - 1 ? 'last' : 'middle']
}

/**
 * A cell whose text breaks into lines. The padding above and below is what the row height of the density tier
 * leaves around one line of text and the row's border, so a one-line row is exactly as high as any other row and
 * every further line adds one line height.
 */
export const WRAP_CELL_CLASS = 'py-[calc((var(--density-row-height)_-_1lh_-_1px)_/_2)] break-words whitespace-normal'

/**
 * The tint of a column with `emphasis`. It lies as an image over the cell's own background, so a pinned cell keeps
 * its opaque background and a row's hover, selection and current colour show through.
 */
export const EMPHASIS_TINT =
  'bg-[linear-gradient(color-mix(in_srgb,var(--primary)_6%,transparent),color-mix(in_srgb,var(--primary)_6%,transparent))]'

/** The tint of a column whose field has `emphasis`; nothing for any other column. */
export function emphasisClass<Row>(view: ColumnView<Row>): string | undefined {
  return view.kind === 'field' && view.field?.emphasis === true ? EMPHASIS_TINT : undefined
}

/** Classes of a body or skeleton cell; `summary` is the pinned look of group header cells. */
export function bodyCellClass<Row>(view: ColumnView<Row>, scroll: {atStart: boolean; atEnd: boolean}, summary = false): string {
  return cn(
    'h-row border-b align-middle',
    wrapLinesOfView(view) > 1 ? WRAP_CELL_CLASS : 'truncate',
    cellPaddingClass(view),
    view.numeric && 'text-right',
    view.pin && (summary ? PINNED_SUMMARY : PINNED_BODY),
    edgeClass(view, scroll),
    emphasisClass(view),
  )
}
