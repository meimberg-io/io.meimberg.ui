'use client'

// CollectionList — the collection around it as a list of rows (AA-02). It
// reads rows, sorting, grouping, selection, density and the states from the
// collection and the row actions from the list page, so it behaves like the
// table on the same state; the app supplies the content of a row.
//
// `maxHeight="fill"` takes the height of the parent, which needs a definite
// one, and scrolls inside it. Inside a list page that fills its container this
// is the default. With `rowForm` a row's bound fields edit and save that row.
//
// With `onRowGroupChange` a row moves into another group by drag and drop or
// through "Move to" in its menu. With `rowDraggable` rows are dragged onto
// targets of the app, whatever the grouping.

import type {ReactNode} from 'react'
import {useListPageContext} from '../hooks/list-page-context'
import type {Action, RowActions} from '../lib/actions'
import {cn} from '../lib/cn'
import {useLabels} from '../i18n/context'
import type {AlwaysGroups} from '../internal/data-table/list-model'
import type {DataTableGroupLabelContext, DataTableServerGroup} from '../internal/data-table/types'
import {defaultRowListLabels} from '../internal/record-list/labels'
import type {RowDragProps, RowFormSpec, RowListItemContext, RowParts} from '../internal/record-list/types'
import {useCollectionRecords, type RowGroupChange} from '../internal/record-list/use-collection-records'
import {RecordList} from '../internal/record-list/RecordList'
import {useRowForm} from '../internal/record-list/use-row-form'
import {useEntryRoles} from '../internal/record-list/role-parts'
import type {RowListLabels} from './RowList'

export type {AlwaysGroups} from '../internal/data-table/list-model'
export type {RowGroupChange} from '../internal/record-list/use-collection-records'
export {ROW_DRAG_TYPE} from '../internal/record-list/types'
export type {RowParts} from '../internal/record-list/types'
export type {RowDrag, RowDragEnd, RowDragProps, RowDragStart} from '../internal/record-list/types'

export interface CollectionListProps<Row> extends RowDragProps<Row> {
  /**
   * The parts of one row: `title` (required), `leading`, `description`, `meta`. What they show is the app's (R-30);
   * the row lays them out by its own width and adds checkbox and row actions.
   */
  renderRow: (row: Row, context: RowListItemContext<Row>) => RowParts
  /**
   * Height of the scroll area; with it only the rows in view are in the DOM. `fill` takes the height of the
   * parent and is the default inside a list page that fills its container.
   */
  maxHeight?: number | string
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
   * Bound fields in the rows: every rendered row gets a form of its own, so `<RecordField name="progress" />`
   * inside it shows and saves that row's field through `save(row, change)`. Its fields default to the collection's.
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

export function CollectionList<Row>({
  renderRow,
  maxHeight,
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
}: CollectionListProps<Row>) {
  const page = useListPageContext<Row>()
  const l = useLabels('rowList', defaultRowListLabels, labels)
  const {density, records} = useCollectionRecords<Row>({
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
  const height = maxHeight ?? (page.fill ? 'fill' : undefined)
  const boundRows = useRowForm(rowForm)
  const entryRoles = useEntryRoles<Row>()
  return (
    <div data-slot="collection-list" data-density={density} className={cn(height === 'fill' && 'flex h-full min-h-0 flex-col', className)}>
      <RecordList<Row>
        {...records}
        {...name}
        layout="rows"
        slot="row-list"
        labels={l}
        renderRow={renderRow}
        maxHeight={height}
        rowForm={boundRows}
        entryRoles={entryRoles}
        rowDraggable={rowDraggable}
        onRowDragStart={onRowDragStart}
        onRowDragEnd={onRowDragEnd}
      />
    </div>
  )
}
