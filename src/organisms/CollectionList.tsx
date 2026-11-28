'use client'

// CollectionList — the collection around it as a list of rows (AA-02). It
// reads rows, sorting, grouping, selection, density and the states from the
// collection and the row actions from the list page, so it behaves like the
// table on the same state; the app supplies the content of a row.

import type {ReactNode} from 'react'
import type {RowActions} from '../lib/actions'
import type {DataTableServerGroup} from '../internal/data-table/types'
import type {RowListItemContext} from '../internal/record-list/types'
import {useCollectionRecords} from '../internal/record-list/use-collection-records'
import {RowList, type RowListLabels} from './RowList'

export interface CollectionListProps<Row> {
  /** The content of one row; domain-specific and therefore the app's. */
  renderRow: (row: Row, context: RowListItemContext) => ReactNode
  /** Height of the scroll area; with it only the rows in view are in the DOM. */
  maxHeight?: number | string
  /** Overrides the row actions of the list page. */
  rowActions?: (row: Row) => RowActions
  /** Overrides how the list page opens a row. */
  onRowOpen?: (row: Row) => void
  /** Offers selection also when the list page has no bulk actions. */
  selectable?: boolean
  /** Server mode: the groups of the answer with their counts and sums. */
  groups?: DataTableServerGroup[]
  /** Replaces the default empty state. */
  empty?: ReactNode
  'aria-label'?: string
  'aria-labelledby'?: string
  className?: string
  labels?: Partial<RowListLabels>
}

export function CollectionList<Row>({renderRow, maxHeight, rowActions, onRowOpen, selectable, groups, empty, className, labels, ...name}: CollectionListProps<Row>) {
  const {density, ...records} = useCollectionRecords<Row>({groups, rowActions, onRowOpen, selectable})
  return (
    <div data-slot="collection-list" data-density={density} className={className}>
      <RowList<Row> {...records} {...name} renderRow={renderRow} maxHeight={maxHeight} empty={empty} labels={labels} />
    </div>
  )
}
