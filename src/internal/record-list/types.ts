import type {ReactNode} from 'react'
import type {RowActions} from '../../lib/actions'

/** One group of a grouped list (R-10): header with label, count and sums, then its rows. */
export interface RowListGroup<Row> {
  key: string
  label: ReactNode
  rows: Row[]
  /** Number of rows the group stands for. Default: `rows.length`; a server that sends one page of a group names the whole. */
  count?: number
  /** Sums shown in the group header, already formatted. */
  aggregates?: {label: string; value: string}[]
}

/** What the renderer of a row or tile receives besides the row. */
export interface RowListItemContext {
  selected: boolean
  /** The entry holds the keyboard focus. */
  focused: boolean
}

export interface RowListError {
  title?: string
  description?: string
  onRetry?: () => void
}

/** What a list of records takes, whatever it looks like: rows or tiles. */
export interface RecordListBaseProps<Row> {
  /** Accessible name of the list; default `labels.region`. */
  'aria-label'?: string
  /** Id of the element that names the list; takes precedence over `aria-label`. */
  'aria-labelledby'?: string

  /** The rows in display order. Ignored when `groups` is set: the groups carry the rows then. */
  rows: Row[]
  getRowId: (row: Row) => string
  /** One level of grouping. */
  groups?: RowListGroup<Row>[]
  collapsedGroups?: string[]
  onCollapsedGroupsChange?: (keys: string[]) => void
  /** Selected row ids. Passing `selection` or `onSelectionChange` shows the checkboxes. */
  selection?: string[]
  onSelectionChange?: (ids: string[]) => void
  rowActions?: (row: Row) => RowActions
  /** Click on the entry, Enter on the focused entry. */
  onRowOpen?: (row: Row) => void
  loading?: boolean
  error?: RowListError | null
  /** Replaces the default empty state. */
  empty?: ReactNode
  className?: string
}
