'use client'

// DataTable — the collection as a table, built from field definitions.
//
// On `md` and wider a table with sortable headers, selection, one level of
// grouping with sums, pinned and resizable columns, row actions and a totals
// row; with `maxHeight` the rows are virtualised. A field with `column: false`
// is no column, and the column of the grouping field is hidden while grouped.
// Below `md` one card per row (rule R-26). The server does not know the width:
// it renders both forms and CSS shows the one that fits (`useScreenForm`).
// Every state (sort, collapsed groups, selection, column sizes) is controlled
// with value and callback, or held inside when only the callback is given. In
// `server` mode the rows arrive sorted and grouped and the sums come from
// `groups` and `totals`.
//
// TanStack Table (column model, sorting, sizes, pinning offsets) and TanStack
// Virtual (row windowing) do the headless work; the markup is the table's own.

import {useMemo, useState} from 'react'
import {useLinkComponent} from '../hooks/link-context'
import type {CellFormatOptions} from '../internal/data-table/cell-format'
import {DesktopTable} from '../internal/data-table/DesktopTable'
import {MobileList} from '../internal/data-table/MobileList'
import type {DataTableProps} from '../internal/data-table/types'
import {useDataTable} from '../internal/data-table/use-data-table'
import {NARROW_FORM_CLASS, WIDE_FORM_CLASS, useScreenForm} from '../internal/screen-form'
import {cn} from '../lib/cn'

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
  const screenForm = useScreenForm()
  // The widths the sums of a column need; the table measures them and no column gets narrower.
  const [sumWidths, setSumWidths] = useState(NO_SUM_WIDTHS)
  const model = useDataTable(props, sumWidths)
  const {locale, labels, today} = model
  const {durationDisplay} = props
  const format = useMemo<CellFormatOptions>(() => ({locale, durationDisplay, labels, today}), [locale, durationDisplay, labels, today])
  const both = screenForm === 'both'
  return (
    <>
      {screenForm !== 'wide' && <MobileList model={model} props={both ? {...props, className: cn(props.className, NARROW_FORM_CLASS)} : props} format={format} />}
      {screenForm !== 'narrow' && (
        <DesktopTable model={model} props={both ? {...props, className: cn(props.className, WIDE_FORM_CLASS)} : props} format={format} onSumWidths={setSumWidths} />
      )}
    </>
  )
}
