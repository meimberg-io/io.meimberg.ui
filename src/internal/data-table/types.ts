import type {ReactNode} from 'react'
import type {Action, RowActions} from '../../lib/actions'
import type {FieldDefinition} from '../../lib/fields'
import type {DurationDisplay} from '../../lib/format'
import type {ActionLinkComponent} from '../../molecules/ActionButton'
import type {DataTableLabels} from './labels'
import type {AlwaysGroups} from './list-model'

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
  /** Shows the header also while none of the rows the table holds belongs to the group. */
  always?: boolean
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
  /** The label the header shows by default, e.g. to set a weekday or an icon before it in `groupLabel`. */
  label: string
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

  /** Visible field ids in order. Default: all fields in definition order. A field with `column: false` is never a column. */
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
  /** Hides the column of the grouping field while the table is grouped: the group header shows the value. Default true. */
  hideGroupedColumn?: boolean
  /** The day the `due` groups of a date field are formed against. Default: now. */
  today?: Date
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
  /**
   * `server`: the groups of the answer in their order. A group gets a header when `rows` hold one of its rows or
   * it is marked `always`. A row belongs to the group whose `key` is its group key (`getGroupKey`).
   * `client`: count and aggregates of the groups by key, for a table whose `rows` are one page of a longer list;
   * a group without an entry shows the numbers of its own rows.
   */
  groups?: DataTableServerGroup[]
  /**
   * Server mode without `groups`: more rows follow the given ones, e.g. before the next cursor. The rows arrive in
   * the order of their groups, so the group of the last row may go on: its count shows as a lower bound, "50+".
   */
  moreRows?: boolean
  /** `server`: count and aggregates of all rows. `client`: replaces what the table works out from `rows`, for one page of a longer list. */
  totals?: DataTableTotals
  /**
   * Groups that stand also without rows, by key of the grouping field; `true` stands for every group the field can
   * form without rows: the options of a `select`, yes and no, the `options` of a reference or person, the `due`
   * groups of a date. By field id, e.g. `{focus: ['true']}`, the keys hold only while the rows are grouped by that
   * field. A missing group takes its place in the order of the field. Server mode with `groups`: the groups with
   * these keys count as `always`, a key none of them names comes last.
   */
  alwaysGroups?: AlwaysGroups
  /**
   * What an expanded group without rows shows under its header, e.g. how a row gets there. It shows for a group that
   * counts no row, not for a group whose rows stand on another page.
   */
  groupEmpty?: (context: DataTableGroupLabelContext<Row>) => ReactNode

  loading?: boolean
  error?: DataTableError | null
  /** Replaces the default empty state. */
  empty?: ReactNode

  rowActions?: (row: Row) => RowActions
  /** Click on the primary cell, Enter on a focused row. With `rowHref` it takes the plain click on the row's link. */
  onRowOpen?: (row: Row) => void
  /**
   * The address of a row: the primary text cell becomes a real link (`linkComponent`), so Cmd/Ctrl-click and the
   * middle button open the row in a new tab. A plain click navigates, Enter on a focused row as well; with
   * `onRowOpen` both run `onRowOpen` instead.
   */
  rowHref?: (row: Row) => string
  /** The app's link, e.g. `next/link`, for `rowHref`. Default: a plain `<a>`. */
  linkComponent?: ActionLinkComponent
  /**
   * Id of the row open elsewhere, e.g. in a detail panel beside the table: marked with `aria-current`, scrolled into
   * view when it changes and the row the Tab key enters the table on.
   */
  currentRowId?: string | null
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
  /** A sentence about one group, shown muted after its label and count; it describes the header for assistive technology. */
  groupDescription?: (context: DataTableGroupLabelContext<Row>) => string | undefined
  /** Passive content of one group header, e.g. small count badges; it stands at the end of the label, before the sums. */
  groupSummary?: (context: DataTableGroupLabelContext<Row>) => ReactNode
  /**
   * Actions of one group, e.g. "Add a ticket to this day". They stand in the actions column of the group header: the
   * first one marked `primary` as an icon button, the rest in a menu. A grouped table with them has an actions column.
   */
  groupActions?: (context: DataTableGroupLabelContext<Row>) => Action[]
  /** Totals row. Default: shown when a visible field has `aggregate`. */
  showFooter?: boolean
  /** Height of the scroll area; with it rows are virtualised. Without it the table grows with its content. */
  maxHeight?: number | string
  /** Overrides the display of duration fields; a view option. */
  durationDisplay?: DurationDisplay
  className?: string
  labels?: Partial<DataTableLabels>
}
