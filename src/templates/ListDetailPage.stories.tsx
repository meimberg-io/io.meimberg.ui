// The list with detail (ST-02) on the invented service requests: every zone of
// the list page, and beside it the open request. Below 1024 px the request
// opens as a sheet from the side; switch the Storybook viewport to see it.
//
// Every story stands in an area with the height of the viewport, like the
// main area of the app frame: the page fills it, list and detail scroll inside.

import type {MetaItem} from '../organisms/MetaRow'
import {useState} from 'react'
import type {Decorator, Meta, StoryObj} from '@storybook/react-vite'
import {useRecordForm} from '../hooks/use-record-form'
import {requestRow, requestBulkActions} from '../internal/record-list/story-parts'
import type {Action} from '../lib/actions'
import type {FieldDefinition} from '../lib/fields'
import type {FieldEntry, FormSaveResult} from '../lib/form'
import {CollectionList} from '../organisms/CollectionList'
import {CollectionTable} from '../organisms/CollectionTable'
import {
  STATUS_OPTIONS,
  serviceRequestFields,
  serviceRequests,
  useStoryCollection,
  type ServiceRequest,
  type StoryCollectionOptions,
} from '../organisms/collection-story-data'
import {DetailPanel} from '../organisms/DetailPanel'
import type {DisplayViewType} from '../organisms/DisplayMenu'
import {Archive, Check, Clock, List, Plus, Table2, UserPlus, X} from '../particles/icons'
import {ListDetailPage, type ListDetailPageProps} from './ListDetailPage'

/** An area with a definite height that scrolls, as the main area of `AppShell` is. */
const inMainArea: Decorator = Story => (
  <div className="h-svh overflow-auto">
    <Story />
  </div>
)

const meta: Meta<typeof ListDetailPage> = {
  title: '07 Templates/ListDetailPage',
  component: ListDetailPage,
  parameters: {layout: 'fullscreen'},
  decorators: [inMainArea],
}
export default meta

type Story = StoryObj<typeof meta>

const ROWS = serviceRequests.slice(0, 24)

const VIEW_TYPES: DisplayViewType[] = [
  {key: 'table', label: 'Table', icon: Table2},
  {key: 'list', label: 'List', icon: List},
]

const CONTENT = {
  table: <CollectionTable<ServiceRequest> aria-label="Service requests" pinned={['id', 'title']} />,
  list: <CollectionList<ServiceRequest> aria-label="Service requests" renderRow={requestRow} />,
}

const PAGE_ACTIONS: Action[] = [{id: 'create', label: 'New request', icon: Plus, create: true, run: () => {}}]

const DETAIL_ENTRIES: FieldEntry[] = ['priority', 'team', 'owner', 'due', 'estimate', 'cost', 'billable']

/** The status of a request as the entry of a meta row. */
function statusItems(request: ServiceRequest): MetaItem[] {
  const status = STATUS_OPTIONS.find(option => option.value === request.status)
  return [{kind: 'badge', label: status?.label ?? request.status, tone: status?.tone, dot: true}]
}

/** The request as the detail shows it without editing; its actions are the record's. */
function RequestDetail({request}: {request: ServiceRequest}) {
  return (
    <DetailPanel<ServiceRequest, Record<string, unknown>, Record<string, unknown>>
      title={request.title}
      identifier={request.id}
      status={statusItems(request)}
      fields={serviceRequestFields}
      record={request}
      entries={DETAIL_ENTRIES}
      actions={[
        {id: 'assign', label: 'Assign to me', icon: UserPlus, run: () => {}},
        {id: 'done', label: 'Mark as done', icon: Check, run: () => {}},
      ]}
    />
  )
}

interface RequestsPageProps extends Partial<Omit<ListDetailPageProps<ServiceRequest>, 'collection'>> {
  start?: StoryCollectionOptions
}

function RequestsPage({start, ...props}: RequestsPageProps) {
  const collection = useStoryCollection({rows: ROWS, viewTypes: ['table', 'list'], ...start})
  return (
    <ListDetailPage<ServiceRequest>
      title="Service requests"
      description="Requests of all teams."
      actions={PAGE_ACTIONS}
      collection={collection}
      content={CONTENT}
      viewTypes={VIEW_TYPES}
      searchPlaceholder="Search requests"
      detail={request => <RequestDetail request={request} />}
      fullHref={request => `#/requests/${request.id}`}
      {...props}
    />
  )
}

/** The table with the detail beside it: a click on a row, or Enter on it, opens the request. */
export const TableWithDetail: Story = {
  render: () => <RequestsPage defaultOpenId="SR-2003" />,
}

/** Nothing is open yet: the list takes the whole width; a click on a row opens the area beside it. */
export const NothingOpen: Story = {
  render: () => <RequestsPage />,
}

/** Beside the open request the columns with `hideBesideDetail` step back, so the title stays readable. */
const STEP_BACK = new Set(['team', 'owner', 'estimate', 'cost', 'billable'])
const CONTENT_BESIDE_DETAIL = {
  table: <CollectionTable<ServiceRequest> aria-label="Service requests" pinned={['id']} />,
}

export const ColumnsStepBesideTheDetail: Story = {
  render: () => (
    <RequestsPage
      start={{fields: serviceRequestFields.map(field => (STEP_BACK.has(field.id) ? {...field, hideBesideDetail: true} : field))}}
      content={CONTENT_BESIDE_DETAIL}
      defaultOpenId="SR-2003"
    />
  ),
}

export const RowListWithDetail: Story = {
  render: () => <RequestsPage start={{defaults: {viewType: 'list'}}} defaultOpenId="SR-2005" />,
}

// The detail under views and toolbar, beside the content only: the toolbar keeps its width when an entry opens.
export const DetailBesideContent: Story = {
  render: () => <RequestsPage detailBeside="content" defaultOpenId="SR-2005" />,
}

// --- Explicit save ---------------------------------------------------------------

const EDITABLE = new Set(['title', 'priority', 'due', 'estimate', 'billable'])
const editableFields: FieldDefinition<ServiceRequest>[] = serviceRequestFields.map(field => (EDITABLE.has(field.id) ? {...field, editable: true} : field))

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

function EditableRequestDetail({request, onSave}: {request: ServiceRequest; onSave: (request: ServiceRequest) => void}) {
  const form = useRecordForm<ServiceRequest, Record<string, unknown>>({
    fields: editableFields,
    record: request,
    recordKey: request.id,
    save: {
      mode: 'explicit',
      submit: async (values): Promise<FormSaveResult> => {
        await wait(400)
        const saved = {...request, ...values} as ServiceRequest
        onSave(saved)
        return {ok: true, record: saved}
      },
    },
  })
  return (
    <DetailPanel
      title={request.title}
      identifier={request.id}
      status={statusItems(request)}
      form={form}
      entries={['title', 'priority', 'due', 'estimate', 'billable', 'team', 'owner']}
      layout="stacked"
    />
  )
}

function EditablePage() {
  const [rows, setRows] = useState(ROWS)
  const collection = useStoryCollection({rows, viewTypes: ['table', 'list']})
  const save = (saved: ServiceRequest) => setRows(current => current.map(row => (row.id === saved.id ? saved : row)))
  return (
    <ListDetailPage<ServiceRequest>
      title="Service requests"
      collection={collection}
      content={CONTENT}
      viewTypes={VIEW_TYPES}
      defaultOpenId="SR-2002"
      detail={request => <EditableRequestDetail request={request} onSave={save} />}
    />
  )
}

/**
 * The request saves as a whole, with the save bar at the bottom of the detail. Change a field, then open another
 * request or close the detail: the page asks before the changes are lost.
 */
export const ExplicitSaveWithLeaveConfirmation: Story = {
  render: () => <EditablePage />,
}

// --- Several selected ------------------------------------------------------------

/** Several requests are selected: the detail shows a hint instead of fields, the bulk bar acts on all of them. */
export const SeveralSelected: Story = {
  render: () => <RequestsPage bulkActions={requestBulkActions} defaultOpenId="SR-2002" start={{initialSelection: ['SR-2002', 'SR-2003', 'SR-2007']}} />,
}

// --- Work through ----------------------------------------------------------------

const INBOX = serviceRequests.filter(request => request.status === 'new' || request.status === 'waiting').slice(0, 12)

function InboxPage() {
  const [rows, setRows] = useState(INBOX)
  const collection = useStoryCollection({rows, viewTypes: ['table', 'list'], defaults: {viewType: 'list'}})
  const decide = (request: ServiceRequest) => async () => {
    await wait(250)
    setRows(current => current.filter(row => row.id !== request.id))
  }
  const actions = (request: ServiceRequest): Action[] => [
    {id: 'accept', label: 'Accept', icon: Check, shortcut: 'a', run: decide(request)},
    {id: 'decline', label: 'Decline', icon: X, shortcut: 'x', tone: 'destructive', run: decide(request)},
    {id: 'defer', label: 'Defer', icon: Clock, shortcut: 'd', run: () => {}},
    {id: 'archive', label: 'Archive', icon: Archive, shortcut: 'e', run: decide(request)},
  ]
  return (
    <ListDetailPage<ServiceRequest>
      title="Inbox"
      description="New and waiting requests, one decision each."
      collection={collection}
      content={CONTENT}
      viewTypes={VIEW_TYPES}
      workThrough
      defaultOpenId={INBOX[0]?.id}
      detail={request => (
        <DetailPanel<ServiceRequest, Record<string, unknown>, Record<string, unknown>>
          title={request.title}
          identifier={request.id}
          status={statusItems(request)}
          fields={serviceRequestFields}
          record={request}
          entries={DETAIL_ENTRIES}
          actions={actions(request)}
        />
      )}
    />
  )
}

/**
 * The work-through variant: Accept (A), Decline (X) and Archive (E) take the request out of the inbox, Defer (D)
 * keeps it; after each the next request opens and the list stays where it is.
 */
export const WorkThroughInbox: Story = {
  render: () => <InboxPage />,
}

// --- States ----------------------------------------------------------------------

/** The open request is not among the rows, e.g. it was deleted since the address was shared. */
export const NotFound: Story = {
  render: () => <RequestsPage defaultOpenId="SR-9999" />,
}

export const Loading: Story = {
  render: () => <RequestsPage start={{rows: [], loading: true}} defaultOpenId="SR-2003" />,
}

// --- Narrow ----------------------------------------------------------------------

/** Below 1024 px the open request is a sheet from the side; Escape or the close button returns to the list. */
export const NarrowSheet: Story = {
  globals: {viewport: {value: 'mobile1', isRotated: false}},
  render: () => <RequestsPage defaultOpenId="SR-2003" />,
}
