import type {ReactNode} from 'react'
import type {FieldValues} from 'react-hook-form'
import type {Action, RowActions} from '../../lib/actions'
import type {FieldDefinition, FieldReference} from '../../lib/fields'
import type {FormSaveResult, StandardSchema} from '../../lib/form'
import type {FieldChange} from '../../lib/record-components'
import type {IconComponent, Tone} from '../../lib/variants'
import type {ContextTint, Pressure} from '../../lib/visual-language'
import type {ActionLinkComponent} from '../../atoms/ActionButton'
import type {MetaRowProps} from '../../organisms/MetaRow'

/**
 * What stands before the label of a group header (E-08): the icon of an option in its tone, else the dot of its
 * tone, or the picture of a person, the initials without one; for a field with a role the tile of a context or the
 * dot of a priority's pressure. The header sets its size.
 */
export type GroupMark = {icon?: IconComponent; tone?: Tone; tint?: ContextTint} | {person: FieldReference} | {context: {tint: ContextTint; label: string; initials?: string; imageUrl?: string}} | {pressure: Pressure}

/** One group of a grouped list (R-10): header with label, count and sums, then its rows. */
export interface RowListGroup<Row> {
  key: string
  label: ReactNode
  /**
   * The mark before the label. A list of a collection sets it from the value the group stands for: the icon or
   * tone of a `select` option, the picture of a `person` or of a `reference` that has one.
   */
  mark?: GroupMark
  /**
   * The header is loud: it stands on the soft band of this level of the pressure scale, its label in the level's
   * text colour, e.g. the groups of late and of today's rows of a grouping by a due date. A list of a collection sets
   * it from the field the collection is grouped by.
   */
  pressure?: Pressure
  rows: Row[]
  /** Number of rows the group stands for. Default: `rows.length`; a server that sends one page of a group names the whole. */
  count?: number
  /** The group goes on after the rows there are, e.g. before the next cursor: `count` is a lower bound, shown as "50+". */
  partial?: boolean
  /** Sums shown in the group header, already formatted; `tone` colours the value. */
  aggregates?: {label: string; value: string; tone?: Tone}[]
}

/** What `groupLabel` of a list without field definitions receives: the group's key, its rows and its label. */
export interface RowListGroupLabelContext<Row> {
  key: string
  rows: Row[]
  /** The label the header shows by default: the group's `label`. */
  label: ReactNode
}

/** What the renderer of a row or tile receives besides the row. */
export interface RowListItemContext<Row = unknown> {
  selected: boolean
  /** The entry holds the keyboard focus. */
  focused: boolean
  /** The group the entry stands in; `null` in a list without grouping. An entry may look different from group to group. */
  group: RowListGroup<Row> | null
}

/**
 * The parts of one row (E-08). A wide row shows leading mark, title and meta in one line, the meta at its end; a
 * narrow row, by its own width and not the screen's, gives the title up to two lines and puts the meta under it.
 * Size, type and spacing of each part are the row's; what a part shows is the app's (R-30).
 */
/** The meta of a row, a tile or a flow entry: entries of a `MetaRow`; `false`, `null` and `undefined` leave one out. */
export type MetaParts = MetaRowProps['items']

export interface RowParts {
  /** The name of the record, one line in a wide row and up to two in a narrow one; it names the row's link. */
  title: ReactNode
  /** Before the title, e.g. a round checkbox for "done", the mark of a kind or an avatar. */
  leading?: ReactNode
  /** A muted line under the title, e.g. the first line of a description; cut to one line. */
  description?: ReactNode
  /**
   * Facts at the end of a wide row and under the title of a narrow one, as entries of a `MetaRow` (E-08), e.g. due
   * date, list and area, or bound fields as chips: one height, one type; an entry that does not fit wraps as a whole.
   * `width` gives an entry a column in a wide row; the entries without one stand before the columns, the due date of
   * the collection included.
   */
  meta?: MetaParts
}

/**
 * One entry of a flow, in one line: the leading mark, the title and the meta. The list sets size, type and spacing
 * of each part; the row actions follow the meta.
 */
export interface FlowEntryParts {
  /** The name of the entry, e.g. a tag; it names the entry's link. */
  title: ReactNode
  /** A small mark before the title, e.g. an icon, shown at the size of the text. */
  leading?: ReactNode
  /** After the title, as entries of a `MetaRow`, e.g. how often a tag is used as a `count`. */
  meta?: MetaParts
}

/**
 * The parts of one tile (E-08). The tile lays them out the same in every grid: an optional media edge to edge on
 * top, then the head with checkbox, leading
 * square, meta and the row actions in its first line and the title of up to two lines, as wide as the tile, under
 * them; a tile without leading and meta carries the title in the first line. Under the head the body, at the bottom
 * the footer. Size, type and spacing of each part are the tile's; what a part shows is the app's (R-30).
 */
export interface TileParts extends FlowEntryParts {
  /**
   * A picture of the record above the head, edge to edge, e.g. a preview of a document's first page under a band
   * with its kind and date; the tile clips it at its corners. Its height is the app's.
   */
  media?: ReactNode
  /** The name of the record, at most two lines; it names the tile's link and its heading. */
  title: ReactNode
  /** A square of 40 px before the title, e.g. an icon of the kind, an avatar or a thumbnail; content is centred and clipped. */
  leading?: ReactNode
  /**
   * The line beside the leading square, above the title, as entries of a `MetaRow` (E-08), e.g. kind, source and a
   * short date; it wraps entry by entry and never takes the title's room.
   */
  meta?: MetaParts
  /**
   * The content of the record under the head, e.g. a description, a progress bar or bound fields. It fills the room
   * the tile has left, so a part with `mt-auto` stands at its end, on the footer, in every tile of a row alike.
   */
  body?: ReactNode
  /** A muted line at the bottom of the tile, e.g. counts; across a row of the grid the footers line up. */
  footer?: ReactNode
}

/**
 * Bound fields in the app's own rows and tiles (R-30): every entry the list renders gets a form of its own, so a
 * `RecordField` inside `renderRow` or a part of `renderTile` shows that row's value and saves that row's field. What the
 * definitions mark `editable` edits, quiet as on a record page; the rest reads.
 */
export interface RowFormSpec<Row, Values extends FieldValues = FieldValues, Output = Values> {
  /** The definitions the fields in a row come from. Default in `CollectionList` and `CollectionTiles`: the collection's. */
  fields?: readonly FieldDefinition<Row>[]
  /** Checks a row's values before a field saves, as a record's form does. */
  schema?: StandardSchema<Values, Output>
  /**
   * Saves one field of one row once the user is done with it, e.g. through a server action. It answers as every save
   * does (`FormSaveResult`); a failed result shows its message at the field and keeps the attempted value.
   */
  save(row: Row, change: FieldChange<Values>): FormSaveResult | Promise<FormSaveResult>
}

/**
 * The type under which a dragged entry carries its row id in `dataTransfer`, beside `text/plain`. A drop target of
 * the app tells a dragged entry by it from other drags while the entry is over it, when `getData` is not readable yet.
 */
export const ROW_DRAG_TYPE = 'application/x-row-id'

/** An entry being dragged, as `onRowDragStart` and `onRowDragEnd` report it. */
export interface RowDrag<Row> {
  row: Row
  /** The row's id; the drag carries it as `text/plain` and as `ROW_DRAG_TYPE`. */
  id: string
}

export interface RowDragStart<Row> extends RowDrag<Row> {
  /** The data of the drag, e.g. to add a type of the app's own or to set a drag image. */
  dataTransfer: DataTransfer
}

export interface RowDragEnd<Row> extends RowDrag<Row> {
  /** Whether a target took the entry: a group of the list or a drop target of the app. */
  dropped: boolean
}

/**
 * Entries the app drags onto targets of its own, e.g. a tile onto a folder beside the list. Dragging is a gesture of
 * the pointer; the app offers the same through an action of the entry for the keyboard and assistive technology.
 */
export interface RowDragProps<Row> {
  /**
   * Which entries can be dragged: `true` every entry, a function per row. Whatever the grouping: a drag onto a group
   * of the list moves the entry only where `onRowGroupChange` offers it. Default: only the entries that can change
   * their group.
   */
  rowDraggable?: boolean | ((row: Row) => boolean)
  /** An entry starts to be dragged, e.g. to show the app's drop targets. */
  onRowDragStart?: (drag: RowDragStart<Row>) => void
  /** The drag of an entry ends, dropped or given up. */
  onRowDragEnd?: (drag: RowDragEnd<Row>) => void
}

export interface RowListError {
  title?: string
  description?: string
  onRetry?: () => void
}

/** What a list of records takes, whatever it looks like: rows or tiles. */
export interface RecordListBaseProps<Row> extends RowDragProps<Row> {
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
  /**
   * What an expanded group without rows shows under its header, e.g. how an entry gets there. It shows for a group
   * whose `count` is 0, not for one whose rows stand on another page.
   */
  groupEmpty?: (context: RowListGroupLabelContext<Row>) => ReactNode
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
  /** Bound fields in the rows, each row with a form of its own that saves per field. */
  rowForm?: RowFormSpec<Row> & {fields: readonly FieldDefinition<Row>[]}
  className?: string
}
