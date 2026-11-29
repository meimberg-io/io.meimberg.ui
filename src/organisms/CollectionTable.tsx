'use client'

// CollectionTable — `DataTable` on the collection around it (AA-01). Fields,
// rows, visible columns, sorting, grouping, selection, density and the states
// come from the collection; sorting and selecting in the table write back to
// it. Row actions and how a row opens come from the list page. What is left
// as props is what only a table has: pinned columns, cell renderers, editing.
//
// The table offers selection when the list page has bulk actions (R-11) or
// with `selectable`. Column widths are part of the view: dragging a column
// edge writes them to the state of the collection.
//
// A collection that pages in the client hands out one page; the table then
// shows the counts and sums of the whole groups and of the whole list.
//
// The sums stand under their columns: the table shows its summary row and
// claims the sums from the page around it, whose footer then shows only the
// count and the paging. `showFooter={false}` hands them back to the footer.
//
// `maxHeight="fill"` takes the height of the parent, which needs a definite
// one, and scrolls inside it. Inside a list page that fills its container this
// is the default.
//
// In a list with detail, the columns whose fields have `hideBesideDetail` step
// back while an entry is open beside the list; a primary text field stays.
//
// The empty state tells "nothing there" (`emptyAll`) from "nothing matches"
// (`empty`, by default "No matches" while filters or the search narrow).

import {useCallback, useLayoutEffect, useMemo, type ReactNode} from 'react'
import {useCollectionContext} from '../hooks/collection-context'
import {useListPageDetail} from '../hooks/list-detail-context'
import {useListPageContext} from '../hooks/list-page-context'
import {useLabels} from '../i18n/context'
import {useHasLayout} from '../internal/collection/use-has-layout'
import {defaultLabels as tableLabels} from '../internal/data-table/labels'
import {collectionEmptyState, durationDisplayOf} from '../internal/record-list/use-collection-records'
import {cn} from '../lib/cn'
import {DataTable, type DataTableProps, type DataTableTotals} from './DataTable'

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
  | 'today'
  | 'moreRows'

export interface CollectionTableProps<Row> extends Omit<DataTableProps<Row>, DerivedProps | 'maxHeight'> {
  /** Offers selection also when the list page has no bulk actions. */
  selectable?: boolean
  /**
   * Height of the scroll area; with it rows are virtualised. `fill` takes the height of the parent and is the
   * default inside a list page that fills its container. Without it the table grows with its content.
   */
  maxHeight?: number | string
  /** Replaces the empty state while filters or the search leave no row; default "No matches" then. */
  empty?: ReactNode
  /** The empty state while the collection holds no row at all, e.g. where rows come from; default `empty`. */
  emptyAll?: ReactNode
}

export function CollectionTable<Row extends object>({
  selectable,
  rowActions,
  onRowOpen,
  rowHref,
  linkComponent,
  currentRowId,
  showFooter,
  columnSizes,
  onColumnSizeChange,
  maxHeight,
  totals,
  groups,
  empty,
  emptyAll,
  className,
  ...table
}: CollectionTableProps<Row>) {
  const collection = useCollectionContext<Row>()
  const page = useListPageContext<Row>()
  const {state, setSelection} = collection
  const withSelection = selectable ?? page.bulkActions !== undefined
  const onSelectionChange = useCallback((ids: string[]) => setSelection(ids), [setSelection])
  const hasLayout = useHasLayout()
  const wanted = maxHeight ?? (page.fill ? 'fill' : undefined)
  // Without layout there is no height to fill: the table grows and renders every row.
  const height = wanted === 'fill' && !hasLayout ? undefined : wanted
  const fills = height === 'fill'

  const besideDetail = useListPageDetail()?.besideOpen === true
  const {fields} = collection
  const columns = useMemo(() => {
    if (!besideDetail) return state.columns ?? undefined
    const listed = state.columns ?? fields.map(field => field.id)
    const stepsBack = new Set(fields.filter(field => field.hideBesideDetail === true && !(field.type === 'text' && field.primary)).map(field => field.id))
    return listed.filter(id => !stepsBack.has(id))
  }, [besideDetail, state.columns, fields])

  const showsSums = showFooter !== false
  const {claimSums} = page
  useLayoutEffect(() => (showsSums && claimSums ? claimSums() : undefined), [showsSums, claimSums])
  // Server mode: the sums the page was given stand in the summary row.
  const pageTotals = page.totals
  const labels = useLabels('dataTable', tableLabels, table.labels)
  const serverTotals = useMemo<DataTableTotals | undefined>(
    () => (pageTotals === undefined ? undefined : {count: collection.total, aggregates: pageTotals}),
    [pageTotals, collection.total],
  )

  return (
    <div data-slot="collection-table" data-density={state.density} className={cn(fills && 'md:flex md:h-full md:min-h-0 md:flex-col')}>
      <DataTable<Row>
        {...table}
        // Filling, the frame shrinks to the height it is given and the scroll area inside it with it.
        className={cn(fills && 'md:flex md:max-h-full md:min-h-0 md:flex-col', className)}
        maxHeight={fills ? '100%' : height}
        totals={totals ?? serverTotals ?? collection.summary?.totals}
        groups={groups ?? collection.summary?.groups}
        today={collection.today}
        moreRows={typeof collection.nextCursor === 'string' && collection.nextCursor !== ''}
        fields={collection.fields}
        rows={collection.rows}
        getRowId={collection.getRowId}
        columns={columns}
        columnSizes={columnSizes ?? state.columnSizes}
        onColumnSizeChange={onColumnSizeChange ?? collection.setColumnSizes}
        sort={state.sort}
        onSortChange={collection.setSort}
        grouping={state.grouping}
        selection={withSelection ? collection.selection : undefined}
        onSelectionChange={withSelection ? onSelectionChange : undefined}
        mode={collection.mode}
        loading={collection.loading}
        error={collection.error}
        empty={collectionEmptyState(collection, empty, emptyAll, labels)}
        durationDisplay={durationDisplayOf(state.display)}
        rowActions={rowActions ?? page.rowActions}
        onRowOpen={onRowOpen ?? page.onRowOpen}
        rowHref={rowHref ?? page.rowHref}
        linkComponent={linkComponent ?? page.linkComponent}
        currentRowId={currentRowId !== undefined ? currentRowId : page.openRowId}
        showFooter={showFooter}
      />
    </div>
  )
}
