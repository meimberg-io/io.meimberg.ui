'use client'

// DataTable — the collection as a table, built from field definitions.
//
// On `md` and wider a table with sortable headers, selection, one level of
// grouping with sums, pinned and resizable columns, row actions and a totals
// row; with `maxHeight` the rows are virtualised. A field with `column: false`
// is no column, and the column of the grouping field is hidden while grouped. Below `md` one card per row
// (rule R-26). Every state (sort, collapsed groups, selection, column sizes)
// is controlled with value and callback, or held inside when only the callback
// is given. In `server` mode the rows arrive sorted and grouped and the sums
// come from `groups` and `totals`.
//
// TanStack Table (column model, sorting, sizes, pinning offsets) and TanStack
// Virtual (row windowing) do the headless work; the markup is the table's own.

import {useMemo, useState} from 'react'
import {useLinkComponent} from '../hooks/link-context'
import {useIsMobile} from '../hooks/use-mobile'
import type {CellFormatOptions} from '../internal/data-table/cell-format'
import {DesktopTable} from '../internal/data-table/DesktopTable'
import {MobileList} from '../internal/data-table/MobileList'
import type {DataTableProps} from '../internal/data-table/types'
import {useDataTable} from '../internal/data-table/use-data-table'

export type {DataTableLabels} from '../internal/data-table/labels'
export type {
  DataTableCellCommitContext,
  DataTableCellContext,
  DataTableCellEditMove,
  DataTableCellEditorContext,
  DataTableError,
  DataTableGroupLabelContext,
  DataTableProps,
  DataTableServerGroup,
  DataTableSort,
  DataTableTotals,
} from '../internal/data-table/types'

const NO_SUM_WIDTHS: Readonly<Record<string, number>> = {}

export function DataTable<Row extends object>(given: DataTableProps<Row>) {
  // Row links render with the app's link component: the prop, else the one the providers set.
  const linkComponent = useLinkComponent(given.linkComponent)
  const props = {...given, linkComponent}
  const isMobile = useIsMobile()
  // The widths the sums of a column need; the table measures them and no column gets narrower.
  const [sumWidths, setSumWidths] = useState(NO_SUM_WIDTHS)
  const model = useDataTable(props, sumWidths)
  const {locale, labels} = model
  const {durationDisplay} = props
  const format = useMemo<CellFormatOptions>(() => ({locale, durationDisplay, labels}), [locale, durationDisplay, labels])
  return isMobile ? <MobileList model={model} props={props} format={format} /> : <DesktopTable model={model} props={props} format={format} onSumWidths={setSumWidths} />
}
