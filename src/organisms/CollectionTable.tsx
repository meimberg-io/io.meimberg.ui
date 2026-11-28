'use client'

// CollectionTable — `DataTable` on the collection around it (AA-01). Fields,
// rows, visible columns, sorting, grouping, selection, density and the states
// come from the collection; sorting and selecting in the table write back to
// it. Row actions and how a row opens come from the list page. What is left
// as props is what only a table has: pinned columns, cell renderers, editing.
//
// The table offers selection when the list page has bulk actions (R-11) or
// with `selectable`.

import {useCallback, useState} from 'react'
import {useCollectionContext} from '../hooks/collection-context'
import {useListPageContext} from '../hooks/list-page-context'
import {durationDisplayOf} from '../internal/record-list/use-collection-records'
import {DataTable, type DataTableProps} from './DataTable'

type DerivedProps =
  | 'fields'
  | 'rows'
  | 'getRowId'
  | 'columns'
  | 'sort'
  | 'onSortChange'
  | 'grouping'
  | 'selection'
  | 'onSelectionChange'
  | 'mode'
  | 'loading'
  | 'error'
  | 'durationDisplay'

export interface CollectionTableProps<Row> extends Omit<DataTableProps<Row>, DerivedProps> {
  /** Offers selection also when the list page has no bulk actions. */
  selectable?: boolean
}

export function CollectionTable<Row extends object>({selectable, rowActions, onRowOpen, showFooter, columnSizes, onColumnSizeChange, ...table}: CollectionTableProps<Row>) {
  const collection = useCollectionContext<Row>()
  const page = useListPageContext<Row>()
  const {state, setSelection} = collection
  const withSelection = selectable ?? page.bulkActions !== undefined
  const onSelectionChange = useCallback((ids: string[]) => setSelection(ids), [setSelection])
  // Column widths are not part of a view; without a caller that keeps them they live as long as the table.
  const [ownSizes, setOwnSizes] = useState<Record<string, number>>({})

  return (
    <div data-slot="collection-table" data-density={state.density}>
      <DataTable<Row>
        {...table}
        fields={collection.fields}
        rows={collection.rows}
        getRowId={collection.getRowId}
        columns={state.columns ?? undefined}
        columnSizes={columnSizes ?? ownSizes}
        onColumnSizeChange={onColumnSizeChange ?? setOwnSizes}
        sort={state.sort}
        onSortChange={collection.setSort}
        grouping={state.grouping}
        selection={withSelection ? collection.selection : undefined}
        onSelectionChange={withSelection ? onSelectionChange : undefined}
        mode={collection.mode}
        loading={collection.loading}
        error={collection.error}
        durationDisplay={durationDisplayOf(state.display)}
        rowActions={rowActions ?? page.rowActions}
        onRowOpen={onRowOpen ?? page.onRowOpen}
        // The footer of the page shows count and sums; the table repeats them only when asked to.
        showFooter={showFooter ?? (page.footer ? false : undefined)}
      />
    </div>
  )
}
