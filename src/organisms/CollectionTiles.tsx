'use client'

// CollectionTiles — the collection around it as a grid of tiles (AA-03). It
// reads rows, sorting, grouping, selection and the states from the
// collection and the row actions from the list page, like `CollectionList`
// and the table; a group is a section with heading, count and sums (R-10).
//
// A tile has one anatomy (E-08): an optional media edge to edge on top, e.g. a
// preview of a page; the head holds an optional leading square,
// the title of up to two lines with a muted meta line under it, and the row
// actions at its end; under the head the body, at the bottom the footer. The
// app fills the parts through `renderTile`; size, type and spacing are the
// tile's, so a long date in the meta never takes the room of the title.
//
// A tile may carry a tone (`tileTone`) and stand out as a whole
// (`tileEmphasis`), and each group its own tile width (`groupTileWidth`).
//
// `layout="flow"` lets the entries wrap like words instead of standing in a
// grid, each as large as its `weight` makes it, e.g. a tag cloud.
//
// With `onRowGroupChange` a tile moves into another group by drag and drop or
// through "Move to" in its menu. With `rowDraggable` tiles are dragged onto
// targets of the app, whatever the grouping.
//
// The arrow keys move the focus through the grid: left and right to the
// neighbour, up and down within the column; in a flow up and down to the
// nearest entry of the line above or below. Enter opens a tile, Space selects it.
// With `rowForm` a tile's bound fields edit and save that row.

import type {ReactNode} from 'react'
import {useLabels} from '../i18n/context'
import type {Action, RowActions} from '../lib/actions'
import type {Tone} from '../lib/variants'
import type {AlwaysGroups} from '../internal/data-table/list-model'
import type {DataTableGroupLabelContext, DataTableServerGroup} from '../internal/data-table/types'
import {defaultRowListLabels, type RowListLabels} from '../internal/record-list/labels'
import {RecordList} from '../internal/record-list/RecordList'
import type {FlowEntryParts, RowDragProps, RowFormSpec, RowListGroup, RowListItemContext, TileParts} from '../internal/record-list/types'
import {useCollectionRecords, type RowGroupChange} from '../internal/record-list/use-collection-records'
import {useRowForm} from '../internal/record-list/use-row-form'
import {useEntryRoles} from '../internal/record-list/role-parts'

export type {FlowEntryParts, TileParts} from '../internal/record-list/types'

/** `layout="grid"`: tiles in columns, each with head, body and footer. */
export interface CollectionTilesGridProps<Row> {
  /** `grid` (default): tiles in columns. `flow`: compact entries that wrap like words. */
  layout?: 'grid'
  /**
   * The parts of one tile: `title` (required), `leading`, `meta`, `body`, `footer`. What they show is the app's
   * (R-30); the tile lays them out and adds checkbox and row actions to the head.
   */
  renderTile: (row: Row, context: RowListItemContext<Row>) => TileParts
  weight?: never
}

/** `layout="flow"`: compact entries that wrap like words, as wide as their content and as large as their `weight`. */
export interface CollectionTilesFlowProps<Row> {
  /** Entries wrap like words, e.g. tags; a group is a section as in the grid. */
  layout: 'flow'
  /** The parts of one entry, shown in one line: `title` (required), `leading` and `meta`. */
  renderTile: (row: Row, context: RowListItemContext<Row>) => FlowEntryParts
  /**
   * The weight of an entry, e.g. how often a tag is used. The type size steps in five steps from the lightest entry
   * of the collection to the heaviest; the meaning stays in the content of the entry.
   */
  weight?: (row: Row) => number
}

export type CollectionTilesProps<Row> = CollectionTilesBaseProps<Row> & (CollectionTilesGridProps<Row> | CollectionTilesFlowProps<Row>)

export interface CollectionTilesBaseProps<Row> extends RowDragProps<Row> {
  /** The narrowest a tile gets, as a CSS length; as many columns as fit. Default `18rem`. */
  minTileWidth?: string
  /**
   * `hold`: the tiles fill the row, and while a detail area stands beside the list they keep the width they had as it
   * opened, so they move to new places instead of narrowing with it, the row spread to both ends. Default `fill`: the
   * tiles always share the whole width.
   */
  tileWidth?: 'fill' | 'hold'
  /**
   * The narrowest a tile of one group gets, e.g. wider tiles and fewer columns for the group in focus; `undefined`
   * keeps `minTileWidth` for that group.
   */
  groupTileWidth?: (group: DataTableGroupLabelContext<Row>) => string | undefined
  /** The tone of a tile, shown as a bar on its leading edge, e.g. the tone of its status; in a flow as a dot. */
  tileTone?: (row: Row) => Tone | undefined
  /**
   * The whole tile stands out, e.g. a record marked as a favourite: a surface tinted in the primary colour, without a
   * frame, which belongs to the selection; the meaning stays in the content of the tile.
   */
  tileEmphasis?: (row: Row) => boolean
  /** Renders the label of a group header; default: the option label, reference label or formatted value. */
  groupLabel?: (context: DataTableGroupLabelContext<Row>) => ReactNode
  /** A sentence about one group, shown muted after its label and count; it describes the group for assistive technology. */
  groupDescription?: (context: DataTableGroupLabelContext<Row>) => string | undefined
  /** Passive content of one group header, e.g. small count badges; it stands before the sums and the actions. */
  groupSummary?: (context: DataTableGroupLabelContext<Row>) => ReactNode
  /** Actions of one group at the end of its header, in a menu; the first one marked `primary` is a button. */
  groupActions?: (group: DataTableGroupLabelContext<Row>) => Action[]
  /** Overrides the row actions of the list page. */
  rowActions?: (row: Row) => RowActions
  /** Overrides how the list page opens a row. */
  onRowOpen?: (row: Row) => void
  /** Overrides the address of a row the list page gives (`ListPageProps.rowHref`). */
  rowHref?: (row: Row) => string
  /** Offers selection also when the list page has no bulk actions. */
  selectable?: boolean
  /** Server mode: the groups of the answer with their counts and sums. */
  groups?: DataTableServerGroup[]
  /**
   * Bound fields in the tiles: every rendered tile gets a form of its own, so `<RecordField name="progress" />`
   * inside it shows and saves that tile's field through `save(row, change)`. Its fields default to the collection's.
   */
  rowForm?: RowFormSpec<Row>
  /**
   * Groups that stand also without rows, by key of the grouping field; `true` for every group the field can form
   * without rows (the options of a `select`, yes and no, the `options` of a reference, the `due` groups). By field id,
   * e.g. `{focus: ['true']}`, the keys hold only while the collection is grouped by that field. A missing group takes
   * its place in the order of the field; with the `groups` of a server answer it comes after them.
   */
  alwaysGroups?: AlwaysGroups
  /** What an expanded group without rows shows under its header, e.g. how an entry gets there. */
  groupEmpty?: (context: DataTableGroupLabelContext<Row>) => ReactNode
  /**
   * Moves an entry into another group: dragged onto the group, which the list highlights, or through "Move to" in
   * its menu. Offered while the collection is grouped by a field that is `editable` for the row and whose groups are
   * values of it (select, yes or no, reference, person, text, number, a day); receives the row, the field and its
   * new value. A promise marks the entry busy until it settles; a failure is the app's to report.
   */
  onRowGroupChange?: (change: RowGroupChange<Row>) => void | Promise<void>
  /** Replaces the empty state while filters or the search leave no entry; default "No matches" then. */
  empty?: ReactNode
  /** The empty state while the collection holds no row at all, e.g. where entries come from; default `empty`. */
  emptyAll?: ReactNode
  'aria-label'?: string
  'aria-labelledby'?: string
  className?: string
  labels?: Partial<RowListLabels>
}

export function CollectionTiles<Row>({
  renderTile,
  layout = 'grid',
  weight,
  minTileWidth,
  tileWidth,
  groupTileWidth,
  tileTone,
  tileEmphasis,
  groupLabel,
  groupDescription,
  groupSummary,
  groupActions,
  rowActions,
  onRowOpen,
  rowHref,
  selectable,
  groups,
  alwaysGroups,
  groupEmpty,
  onRowGroupChange,
  rowDraggable,
  onRowDragStart,
  onRowDragEnd,
  empty,
  emptyAll,
  rowForm,
  className,
  labels,
  ...name
}: CollectionTilesProps<Row>) {
  const l = useLabels('rowList', defaultRowListLabels, labels)
  const {groupContext, records} = useCollectionRecords<Row>({
    groups,
    groupLabel,
    groupDescription,
    groupSummary,
    groupActions,
    rowActions,
    onRowOpen,
    rowHref,
    selectable,
    alwaysGroups,
    groupEmpty,
    onRowGroupChange,
    empty,
    emptyAll,
    labels: l,
  })
  const boundTiles = useRowForm(rowForm)
  const entryRoles = useEntryRoles<Row>()
  const tileWidthOf =
    groupTileWidth === undefined || groupContext === undefined ? undefined : (group: RowListGroup<Row>) => groupTileWidth(groupContext(group))
  return (
    <div data-slot="collection-tiles" data-layout={layout} className={className}>
      <RecordList<Row>
        {...records}
        {...name}
        layout={layout === 'flow' ? 'flow' : 'tiles'}
        slot="tiles"
        labels={l}
        renderTile={renderTile}
        minTileWidth={minTileWidth}
        tileWidth={tileWidth}
        groupTileWidth={tileWidthOf}
        tileTone={tileTone}
        tileEmphasis={tileEmphasis}
        weight={weight}
        rowForm={boundTiles}
        entryRoles={entryRoles}
        rowDraggable={rowDraggable}
        onRowDragStart={onRowDragStart}
        onRowDragEnd={onRowDragEnd}
      />
    </div>
  )
}
