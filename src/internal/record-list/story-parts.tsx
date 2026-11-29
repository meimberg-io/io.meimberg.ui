// What an app would bring to a list of the invented service requests: the
// content of a row, the content of a tile and the actions. The stories of the
// row list, the tiles, the collection section and the list page share them.

import {useCallback, useMemo, useState} from 'react'
import {Badge} from '../../atoms/Badge'
import {useUiLocale} from '../../i18n/context'
import type {Action, RowActions} from '../../lib/actions'
import {formatDateValue} from '../../lib/datetime'
import {formatCurrency, formatDuration} from '../../lib/format'
import type {FormSaveResult} from '../../lib/form'
import {RecordField} from '../../molecules/RecordField'
import {PRIORITY_OPTIONS, STATUS_OPTIONS, serviceRequestFields, type ServiceRequest} from '../../organisms/collection-story-data'
import {Archive, Check, DeleteIcon, ExternalLink, Plus, UserPlus} from '../../particles/icons'
import type {RowGroupChange} from './use-collection-records'

const statusOf = (request: ServiceRequest) => STATUS_OPTIONS.find(option => option.value === request.status)
const priorityOf = (request: ServiceRequest) => PRIORITY_OPTIONS.find(option => option.value === request.priority)

function DueDate({request}: {request: ServiceRequest}) {
  const locale = useUiLocale()
  return <>{request.due === null ? 'Unscheduled' : formatDateValue(request.due, locale)}</>
}

/** One service request as a row: number, title, status, owner and due date. */
export function RequestRow({request}: {request: ServiceRequest}) {
  const status = statusOf(request)
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="caption hidden w-16 shrink-0 text-muted-foreground tabular-nums sm:block">{request.id}</span>
      <span className="min-w-0 flex-1 truncate font-medium">{request.title}</span>
      <Badge tone={status?.tone}>{status?.label}</Badge>
      <span className="body-sm hidden w-32 shrink-0 truncate text-muted-foreground md:block">{request.owner?.label ?? 'Unassigned'}</span>
      <span className="body-sm hidden w-24 shrink-0 text-right text-muted-foreground tabular-nums sm:block">
        <DueDate request={request} />
      </span>
    </div>
  )
}

/** One service request as a tile: the same facts, stacked, with estimate and cost. */
export function RequestTile({request}: {request: ServiceRequest}) {
  const locale = useUiLocale()
  const status = statusOf(request)
  const priority = priorityOf(request)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="caption shrink-0 whitespace-nowrap text-muted-foreground tabular-nums">{request.id}</span>
        <Badge tone={status?.tone}>{status?.label}</Badge>
      </div>
      <p className="font-medium">{request.title}</p>
      <div className="body-sm flex items-center justify-between gap-2 text-muted-foreground">
        <span className="truncate">{request.owner?.label ?? 'Unassigned'}</span>
        <span className="shrink-0 tabular-nums">
          <DueDate request={request} />
        </span>
      </div>
      <div className="body-sm flex items-center justify-between gap-2">
        <Badge tone={priority?.tone} variant="outline">
          {priority?.label}
        </Badge>
        <span className="tabular-nums text-muted-foreground">
          {formatDuration(request.estimate, {locale})} h · {formatCurrency(request.cost, {locale, currency: 'EUR'})}
        </span>
      </div>
    </div>
  )
}

/**
 * One service request as a row whose status, priority and estimate are bound fields: each is a chip that edits and
 * saves the field of this request (`rowForm` on the list).
 */
export function EditableRequestRow({request}: {request: ServiceRequest}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      <span className="caption hidden w-16 shrink-0 text-muted-foreground tabular-nums sm:block">{request.id}</span>
      <span className="min-w-0 flex-1 truncate font-medium">{request.title}</span>
      <RecordField name="status" appearance="chip" />
      <RecordField name="priority" appearance="chip" />
      <RecordField name="estimate" appearance="chip" />
    </div>
  )
}

/** The requests as an app keeps them, a list's `rowForm` that saves a field after a moment, and the saved changes. */
export function useEditableRequests(initial: ServiceRequest[]) {
  const [rows, setRows] = useState(initial)
  const [log, setLog] = useState<string[]>([])
  const rowForm = useMemo(
    () => ({
      fields: serviceRequestFields.map(field => (['status', 'priority', 'estimate'].includes(field.id) ? {...field, editable: true} : field)),
      save: async (row: ServiceRequest, change: {name: string; value: unknown}): Promise<FormSaveResult> => {
        await new Promise(resolve => setTimeout(resolve, 400))
        setRows(current => current.map(entry => (entry.id === row.id ? {...entry, [change.name]: change.value} : entry)))
        setLog(current => [`${row.id} · ${change.name} = ${JSON.stringify(change.value)}`, ...current].slice(0, 5))
        return {ok: true}
      },
    }),
    [],
  )
  return {rows, rowForm, log}
}

/** The fields of the requests with an editable status: a request changes its status group by moving. */
export const movableRequestFields = serviceRequestFields.map(field => (field.id === 'status' ? {...field, editable: true} : field))

/** The requests as an app keeps them and a move into another status group that saves after a moment. */
export function useMovableRequests(initial: ServiceRequest[]) {
  const [rows, setRows] = useState(initial)
  const [log, setLog] = useState<string[]>([])
  const onRowGroupChange = useCallback(async ({row, field, value}: RowGroupChange<ServiceRequest>) => {
    await new Promise(resolve => setTimeout(resolve, 400))
    setRows(current => current.map(entry => (entry.id === row.id ? {...entry, [field.id]: value} : entry)))
    setLog(current => [`${row.id} · ${field.id} = ${JSON.stringify(value)}`, ...current].slice(0, 5))
  }, [])
  return {rows, onRowGroupChange, log}
}

/** One direct action and a menu per request (R-12). */
export function requestRowActions(request: ServiceRequest): RowActions {
  return {
    primary: {id: 'open', label: `Open ${request.id}`, icon: ExternalLink, run: () => {}},
    menu: [
      {id: 'assign', label: 'Assign to me', icon: UserPlus, run: () => {}},
      {id: 'done', label: 'Mark as done', icon: Check, disabled: request.status === 'done' ? 'Already done' : false, run: () => {}},
      {id: 'delete', label: 'Delete', icon: DeleteIcon, tone: 'destructive', run: () => {}},
    ],
  }
}

/** What can be done with several requests at once (R-11). */
export function requestBulkActions(requests: ServiceRequest[]): Action[] {
  return [
    {id: 'assign', label: 'Assign to me', icon: UserPlus, run: () => {}},
    {id: 'done', label: 'Mark as done', icon: Check, disabled: requests.every(request => request.status === 'done'), run: () => {}},
    {id: 'delete', label: 'Delete', icon: DeleteIcon, tone: 'destructive', run: () => {}},
  ]
}

/** What can be done with one group of requests: adding one is the direct action, the rest sits in the menu. */
export function requestGroupActions(groupKey: string): Action[] {
  return [
    {id: `add-${groupKey}`, label: 'Add request', icon: Plus, primary: true, run: () => {}},
    {
      id: `status-${groupKey}`,
      label: 'Set status of all',
      children: STATUS_OPTIONS.map(option => ({id: `status-${groupKey}-${option.value}`, label: option.label, run: () => {}})),
    },
    {id: `archive-${groupKey}`, label: 'Archive all', icon: Archive, run: () => {}},
  ]
}
