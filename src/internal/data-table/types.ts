import type {ReactNode} from 'react'
import type {RowActions} from '../../lib/actions'
import type {FieldDefinition} from '../../lib/fields'
import type {DurationDisplay} from '../../lib/format'
import type {DataTableLabels} from './labels'

export interface DataTableSort {
  field: string
  direction: 'asc' | 'desc'
}

/** One group of a server-grouped table. `key` is the group key of the rows that belong to it. */
export interface DataTableServerGroup {
  key: string
  label: string
  count: number
  aggregates?: Record<string, number | null>
}

export interface DataTableTotals {
  count: number
  aggregates?: Record<string, number | null>
}

export interface DataTableError {
  title?: string
  description?: string
  onRetry?: () => void
}

/** What a cell renderer receives: the row, the raw value and the field. */
export interface DataTableCellContext<Row> {
  row: Row
  value: unknown
  field: FieldDefinition<Row>
}

/** What `onCellCommit` receives: the row, the field and the new value in the type of the field. */
export interface DataTableCellCommitContext<Row> {
  row: Row
  field: FieldDefinition<Row>
  value: unknown
}

/**
 * Where the focus goes when an edit ends: `stay` on the cell, `down` to the cell in the next row, `next` or
 * `previous` to the next or previous editable cell, `leave` to keep it wherever the user has put it.
 */
export type DataTableCellEditMove = 'stay' | 'down' | 'next' | 'previous' | 'leave'

/**
 * What a custom cell editor receives. The table ends the edit on Tab, Shift+Tab, Enter in an input and on blur
 * and saves the draft then, so an input only has to call `onChange`.
 */
export interface DataTableCellEditorContext<Row> {
  row: Row
  field: FieldDefinition<Row>
  /** The draft value: the stored value, the attempted value after a failed save, or what `onChange` last set. */
  value: unknown
  /** Sets the draft without ending the edit. */
  onChange: (value: unknown) => void
  /**
   * Saves `value` (default: the draft) and ends the edit. `move` says where the focus goes; default `stay`.
   * `stay` becomes `leave` when the focus is no longer inside the editor, e.g. a commit from the input's own blur.
   */
  commit: (value?: unknown, move?: DataTableCellEditMove) => void
  /** Ends the edit and keeps the stored value; the focus stays on the cell. */
  cancel: () => void
}

export interface DataTableGroupLabelContext<Row> {
  field: FieldDefinition<Row>
  key: string
  rows: Row[]
}

export interface DataTableProps<Row> {
  /** Accessible name of the table and its scroll area; default `labels.region`. */
  'aria-label'?: string
  /** Id of the element that names the table; takes precedence over `aria-label`. */
  'aria-labelledby'?: string
  /** `data-*` attributes land on the frame of the table. */
  [dataAttribute: `data-${string}`]: string | number | boolean | undefined

  fields: FieldDefinition<Row>[]
  rows: Row[]
  getRowId: (row: Row) => string

  /** Visible field ids in order. Default: all fields in definition order. */
  columns?: string[]
  /** Field ids pinned to the left, in order. They stay while the rest scrolls horizontally. */
  pinned?: string[]
  /** Column widths in px by field id; with `onColumnSizeChange` the user resizes by dragging the column edge. */
  columnSizes?: Record<string, number>
  onColumnSizeChange?: (sizes: Record<string, number>) => void

  sort?: DataTableSort[]
  onSortChange?: (sort: DataTableSort[]) => void
  /** Field id to group by. */
  grouping?: string | null
  collapsedGroups?: string[]
  onCollapsedGroupsChange?: (keys: string[]) => void
  /** Selected row ids. */
  selection?: string[]
  onSelectionChange?: (ids: string[]) => void

  /**
   * `client` (default): the table sorts, groups and aggregates `rows`.
   * `server`: `rows` are already sorted and grouped; aggregates and counts come from `groups` and `totals`.
   */
  mode?: 'client' | 'server'
  groups?: DataTableServerGroup[]
  totals?: DataTableTotals

  loading?: boolean
  error?: DataTableError | null
  /** Replaces the default empty state. */
  empty?: ReactNode

  rowActions?: (row: Row) => RowActions
  /** Click on the primary cell, Enter on a focused row. */
  onRowOpen?: (row: Row) => void
  /**
   * Saves one value. Presence of this prop turns editing in the cell on for fields with `editable`
   * (not for fields with `dependsOn`). Reject (throw or return a rejected promise) with an `Error`
   * whose message is shown at the cell.
   */
  onCellCommit?: (context: DataTableCellCommitContext<Row>) => void | Promise<void>
  /** Overrides the editor per field id. Receives the draft value and the `onChange`, `commit` and `cancel` callbacks. */
  editors?: {[fieldId: string]: (context: DataTableCellEditorContext<Row>) => ReactNode}
  /** Presentation overrides by field id; domain-specific rendering lives here, not in the field definition. */
  cells?: {[fieldId: string]: (context: DataTableCellContext<Row>) => ReactNode}
  /** Renders a group header label; default: the option label, reference label or formatted value. */
  groupLabel?: (context: DataTableGroupLabelContext<Row>) => ReactNode
  /** Totals row. Default: shown when a visible field has `aggregate`. */
  showFooter?: boolean
  /** Height of the scroll area; with it rows are virtualised. Without it the table grows with its content. */
  maxHeight?: number | string
  /** Overrides the display of duration fields; a view option. */
  durationDisplay?: DurationDisplay
  className?: string
  labels?: Partial<DataTableLabels>
}
