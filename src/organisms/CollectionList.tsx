'use client'

// CollectionList — the collection around it as a list of rows (AA-02). It
// reads rows, sorting, grouping, selection, density and the states from the
// collection and the row actions from the list page, so it behaves like the
// table on the same state; the app supplies the content of a row.
//
// `maxHeight="fill"` takes the height of the parent, which needs a definite
// one, and scrolls inside it. Inside a list page that fills its container this
// is the default. With `rowForm` a row's bound fields edit and save that row.

import type {ReactNode} from 'react'
import {useListPageContext} from '../hooks/list-page-context'
import type {Action, RowActions} from '../lib/actions'
import {cn} from '../lib/cn'
import type {DataTableGroupLabelContext, DataTableServerGroup} from '../internal/data-table/types'
import type {RowFormSpec, RowListItemContext} from '../internal/record-list/types'
import {useCollectionRecords} from '../internal/record-list/use-collection-records'
import {useRowForm} from '../internal/record-list/use-row-form'
import {RowList, type RowListLabels} from './RowList'

export interface CollectionListProps<Row> {
  /** The content of one row; domain-specific and therefore the app's. */
  renderRow: (row: Row, context: RowListItemContext<Row>) => ReactNode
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
  /** Replaces the default empty state. */
  empty?: ReactNode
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
  empty,
  rowForm,
  className,
  labels,
  ...name
}: CollectionListProps<Row>) {
  const page = useListPageContext<Row>()
  const {density, ...records} = useCollectionRecords<Row>({groups, groupLabel, groupDescription, groupSummary, groupActions, rowActions, onRowOpen, rowHref, selectable})
  const height = maxHeight ?? (page.fill ? 'fill' : undefined)
  const boundRows = useRowForm(rowForm)
  return (
    <div data-slot="collection-list" data-density={density} className={cn(height === 'fill' && 'flex h-full min-h-0 flex-col', className)}>
      <RowList<Row> {...records} {...name} renderRow={renderRow} maxHeight={height} empty={empty} rowForm={boundRows} labels={labels} />
    </div>
  )
}
