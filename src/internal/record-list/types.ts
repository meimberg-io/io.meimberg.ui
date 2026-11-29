import type {ReactNode} from 'react'
import type {Action, RowActions} from '../../lib/actions'
import type {Tone} from '../../lib/variants'
import type {ActionLinkComponent} from '../../molecules/ActionButton'

/** One group of a grouped list (R-10): header with label, count and sums, then its rows. */
export interface RowListGroup<Row> {
  key: string
  label: ReactNode
  rows: Row[]
  /** Number of rows the group stands for. Default: `rows.length`; a server that sends one page of a group names the whole. */
  count?: number
  /** Sums shown in the group header, already formatted; `tone` colours the value. */
  aggregates?: {label: string; value: string; tone?: Tone}[]
}

/** What `groupLabel` of a list without field definitions receives: the group's key and its rows. */
export interface RowListGroupLabelContext<Row> {
  key: string
  rows: Row[]
}

/** What the renderer of a row or tile receives besides the row. */
export interface RowListItemContext<Row = unknown> {
  selected: boolean
  /** The entry holds the keyboard focus. */
  focused: boolean
  /** The group the entry stands in; `null` in a list without grouping. An entry may look different from group to group. */
  group: RowListGroup<Row> | null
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
  /** Renders the label of a group header; default: the group's `label`. */
  groupLabel?: (context: RowListGroupLabelContext<Row>) => ReactNode
  /** A sentence about one group, shown muted after its label and count; it describes the group for assistive technology. */
  groupDescription?: (context: RowListGroupLabelContext<Row>) => string | undefined
  /** Passive content of one group header, e.g. small count badges; it stands before the sums and the actions. */
  groupSummary?: (context: RowListGroupLabelContext<Row>) => ReactNode
  /**
   * Actions of one group at the end of its header, e.g. "Add a task to this group". They sit in a menu; the first
   * one marked `primary` is a button beside it.
   */
  groupActions?: (group: RowListGroup<Row>) => Action[]
  /** Selected row ids. Passing `selection` or `onSelectionChange` shows the checkboxes. */
  selection?: string[]
  onSelectionChange?: (ids: string[]) => void
  rowActions?: (row: Row) => RowActions
  /** Click on the entry, Enter on the focused entry. With `rowHref` it takes the plain click on the entry's link. */
  onRowOpen?: (row: Row) => void
  /**
   * The address of an entry: the whole entry becomes a real link (`linkComponent`), so Cmd/Ctrl-click and the middle
   * button open it in a new tab. A plain click navigates, Enter on the focused entry as well; with `onRowOpen` both
   * run `onRowOpen` instead.
   */
  rowHref?: (row: Row) => string
  /** The app's link, e.g. `next/link`, for `rowHref`. Default: a plain `<a>`. */
  linkComponent?: ActionLinkComponent
  /**
   * Id of the entry open elsewhere, e.g. in a detail panel beside the list: marked with `aria-current`, scrolled into
   * view when it changes and the entry the Tab key enters the list on.
   */
  currentRowId?: string | null
  loading?: boolean
  error?: RowListError | null
  /** Replaces the default empty state. */
  empty?: ReactNode
  className?: string
}
