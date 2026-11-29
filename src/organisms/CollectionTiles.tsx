'use client'

// CollectionTiles — the collection around it as a grid of tiles (AA-03). It
// reads rows, sorting, grouping, selection, density and the states from the
// collection and the row actions from the list page, like `CollectionList`
// and the table; a group is a section with heading, count and sums (R-10).
// The app supplies the content of a tile.
//
// The arrow keys move the focus through the grid: left and right to the
// neighbour, up and down within the column. Enter opens a tile, Space selects it.
// With `rowForm` a tile's bound fields edit and save that row.

import type {ReactNode} from 'react'
import {useLabels} from '../i18n/context'
import type {Action, RowActions} from '../lib/actions'
import type {DataTableGroupLabelContext, DataTableServerGroup} from '../internal/data-table/types'
import {defaultRowListLabels, type RowListLabels} from '../internal/record-list/labels'
import {RecordList} from '../internal/record-list/RecordList'
import type {RowFormSpec, RowListItemContext} from '../internal/record-list/types'
import {useCollectionRecords} from '../internal/record-list/use-collection-records'
import {useRowForm} from '../internal/record-list/use-row-form'

export interface CollectionTilesProps<Row> {
  /** The content of one tile; domain-specific and therefore the app's. */
  renderTile: (row: Row, context: RowListItemContext<Row>) => ReactNode
  /** The narrowest a tile gets, as a CSS length; as many columns as fit. Default `16rem`. */
  minTileWidth?: string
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
  /** Replaces the default empty state. */
  empty?: ReactNode
  'aria-label'?: string
  'aria-labelledby'?: string
  className?: string
  labels?: Partial<RowListLabels>
}

export function CollectionTiles<Row>({
  renderTile,
  minTileWidth,
  groupLabel,
  groupDescription,
  groupSummary,
  groupActions,
  rowActions,
  onRowOpen,
  rowHref,
  selectable,
  groups,
  empty,
  rowForm,
  className,
  labels,
  ...name
}: CollectionTilesProps<Row>) {
  const {density, ...records} = useCollectionRecords<Row>({groups, groupLabel, groupDescription, groupSummary, groupActions, rowActions, onRowOpen, rowHref, selectable})
  const l = useLabels('rowList', defaultRowListLabels, labels)
  const boundTiles = useRowForm(rowForm)
  return (
    <div data-slot="collection-tiles" data-density={density} className={className}>
      <RecordList<Row> {...records} {...name} layout="tiles" slot="tiles" labels={l} renderItem={renderTile} minTileWidth={minTileWidth} empty={empty} rowForm={boundTiles} />
    </div>
  )
}
