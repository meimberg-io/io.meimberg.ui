'use client'

// How a ticket shows three of its values.
// What a value looks like is the application's (R-30); the format of number
// and date and the standard cell are the library's (R-14, `FieldValue`).

import {Badge, BadgeDot, FieldValue, type DataTableCellContext} from '../../index'
import {Lock} from '../../particles/icons'
import {Progress} from '../../ui/progress'
import {STATUS_OPTIONS, type Ticket} from './fields'

/** The number of a ticket behind the dot of its status; a lock marks a ticket only the team sees. */
export function TicketNumberCell({field, row}: DataTableCellContext<Ticket>) {
  const status = STATUS_OPTIONS.find(option => option.value === row.status)
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <Badge variant="plain" tone={status?.tone} iconOnly leading={<BadgeDot className="size-2" />}>
        {status?.label}
      </Badge>
      <FieldValue field={field} row={row} />
      {row.internal && <Lock role="img" aria-label="Intern" className="size-3 shrink-0 text-muted-foreground" />}
    </span>
  )
}

/** The open entries of the checklist as "done of all"; nothing for a ticket without a checklist. */
export function TodosCell({row}: DataTableCellContext<Ticket>) {
  if (row.checklist === 0) return null
  const open = row.checklist - row.checklistDone
  return (
    <span className="flex justify-end">
      <Badge compact tone={open > 0 ? 'warning' : 'success'}>
        {row.checklistDone}/{row.checklist}
      </Badge>
    </span>
  )
}

/** The progress as a bar beside the standard cell. */
export function ProgressCell({field, row}: DataTableCellContext<Ticket>) {
  return (
    <span className="flex items-center justify-end gap-2">
      <Progress value={row.progress * 100} aria-hidden className="h-1.5 w-12 shrink-0" />
      <FieldValue field={field} row={row} className="w-10 text-right" />
    </span>
  )
}
