'use client'

// How an order shows its number: behind the mark of a record, with the share
// of its value that is delivered as a bar underneath. What a value looks like
// is the application's (R-30); the standard cell is the library's.

import {FieldValue, type DataTableCellContext} from '../../index'
import {FileText} from '../../particles/icons'
import {Progress} from '../../ui/progress'
import type {Order} from './fields'

export function OrderNumberCell({field, row}: DataTableCellContext<Order>) {
  const delivered = row.value > 0 ? Math.min(row.delivered / row.value, 1) : 0
  return (
    <span className="flex items-center gap-2">
      <FileText aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <FieldValue field={field} row={row} className="whitespace-nowrap" />
        <Progress value={delivered * 100} aria-hidden className="h-0.5" />
      </span>
    </span>
  )
}
