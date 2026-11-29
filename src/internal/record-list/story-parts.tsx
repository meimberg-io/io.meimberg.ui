// What an app would bring to a list of the invented service requests: the
// parts of a row and of a tile, and the actions. The stories of the
// row list, the tiles, the collection section and the list page share them.

import {useCallback, useMemo, useState} from 'react'
import {Badge} from '../../atoms/Badge'
import {useUiLocale} from '../../i18n/context'
import type {Action, RowActions} from '../../lib/actions'
import {formatDateValue} from '../../lib/datetime'
import {formatCurrency, formatDuration} from '../../lib/format'
import type {FormSaveResult} from '../../lib/form'
import type {MetaItem} from '../../molecules/MetaRow'
import {PRIORITY_OPTIONS, STATUS_OPTIONS, serviceRequestFields, type ServiceRequest} from '../../organisms/collection-story-data'
import {Archive, Check, DeleteIcon, ExternalLink, Plus, UserPlus} from '../../particles/icons'
import type {RowParts, TileParts} from './types'
import type {RowGroupChange} from './use-collection-records'

const statusOf = (request: ServiceRequest) => STATUS_OPTIONS.find(option => option.value === request.status)
const priorityOf = (request: ServiceRequest) => PRIORITY_OPTIONS.find(option => option.value === request.priority)

function DueDate({request}: {request: ServiceRequest}) {
  const locale = useUiLocale()
  return <>{request.due === null ? 'Unscheduled' : formatDateValue(request.due, locale)}</>
}

const DUE_FIELD = serviceRequestFields.find(field => field.id === 'due')!

/** The owner of a request with the picture, or the words for none. */
const ownerItem = (request: ServiceRequest): MetaItem =>
  request.owner === null ? {kind: 'text', text: 'Unassigned', width: 'md'} : {kind: 'person', person: request.owner, width: 'md'}

/** One service request as the parts of a row: number and title, then status, owner and due date as meta. */
export function requestRow(request: ServiceRequest): RowParts {
  const status = statusOf(request)
  return {
    leading: <span className="caption text-muted-foreground tabular-nums @md/entry:w-16">{request.id}</span>,
    title: request.title,
    meta: [
      {kind: 'badge', label: status?.label ?? request.status, tone: status?.tone, dot: true, width: 'sm'},
      ownerItem(request),
      {kind: 'value', field: DUE_FIELD, row: request, empty: 'Unscheduled', width: 'sm', align: 'end'},
    ],
  }
}

function RequestFigures({request}: {request: ServiceRequest}) {
  const locale = useUiLocale()
  return (
    <span className="ml-auto tabular-nums">
      {formatDuration(request.estimate, {locale})} h · {formatCurrency(request.cost, {locale, currency: 'EUR'})}
    </span>
  )
}

/**
 * One service request as the parts of a tile: number and status under the title, owner and due date in the body,
 * priority, estimate and cost in the footer.
 */
export function requestTile(request: ServiceRequest): TileParts {
  const status = statusOf(request)
  const priority = priorityOf(request)
  return {
    title: request.title,
    meta: [
      {kind: 'text', text: request.id},
      {kind: 'badge', label: status?.label ?? request.status, tone: status?.tone, dot: true},
    ],
    body: (
      <span className="flex items-center justify-between gap-2 text-muted-foreground">
        <span className="truncate">{request.owner?.label ?? 'Unassigned'}</span>
        <span className="shrink-0 tabular-nums">
          <DueDate request={request} />
        </span>
      </span>
    ),
    footer: (
      <>
        <Badge tone={priority?.tone} variant="outline">
          {priority?.label}
        </Badge>
        <RequestFigures request={request} />
      </>
    ),
  }
}

/**
 * One service request as the parts of a row whose status, priority and estimate are bound fields: each is a chip that
 * edits and saves the field of this request (`rowForm` on the list).
 */
export function editableRequestRow(request: ServiceRequest): RowParts {
  return {
    leading: <span className="caption text-muted-foreground tabular-nums @md/entry:w-16">{request.id}</span>,
    title: request.title,
    meta: [
      {kind: 'field', name: 'status'},
      {kind: 'field', name: 'priority'},
      {kind: 'field', name: 'estimate'},
    ],
  }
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
      {id: 'delete', label: 'Delete', icon: DeleteIcon, tone: 'destructive', confirm: true, run: () => {}},
    ],
  }
}

/** What can be done with several requests at once (R-11). */
export function requestBulkActions(requests: ServiceRequest[]): Action[] {
  return [
    {id: 'assign', label: 'Assign to me', icon: UserPlus, run: () => {}},
    {id: 'done', label: 'Mark as done', icon: Check, disabled: requests.every(request => request.status === 'done'), run: () => {}},
    {id: 'delete', label: 'Delete', icon: DeleteIcon, tone: 'destructive', confirm: true, run: () => {}},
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
