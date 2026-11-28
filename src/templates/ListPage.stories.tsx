// The list page (ST-01) with every zone on the invented service requests. The
// page reads one collection; the stories differ in the state it starts with.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect, userEvent, within} from 'storybook/test'
import {InfoBanner} from '../atoms/InfoBanner'
import {RequestRow, RequestTile, requestBulkActions, requestRowActions} from '../internal/record-list/story-parts'
import type {Action} from '../lib/actions'
import {KpiTile} from '../molecules/KpiTile'
import {CollectionBreakdown} from '../organisms/CollectionBreakdown'
import {CollectionList} from '../organisms/CollectionList'
import {CollectionTable} from '../organisms/CollectionTable'
import {CollectionTiles} from '../organisms/CollectionTiles'
import {
  serviceRequestUserViews,
  serviceRequests,
  useStoryCollection,
  type ServiceRequest,
  type StoryCollectionOptions,
} from '../organisms/collection-story-data'
import type {DisplayOption, DisplayViewType} from '../organisms/DisplayMenu'
import {Download, LayoutGrid, List, Plus, Table2, Upload} from '../particles/icons'
import {ListPage, type ListPageProps} from './ListPage'

const meta: Meta<typeof ListPage> = {
  title: '05 Templates/ListPage',
  component: ListPage,
  parameters: {layout: 'fullscreen'},
}
export default meta

type Story = StoryObj<typeof meta>

const ROWS = serviceRequests.slice(0, 24)
const countWhere = (test: (request: ServiceRequest) => boolean) => ROWS.filter(test).length

const PAGE_ACTIONS: Action[] = [
  {id: 'create', label: 'New request', icon: Plus, shortcut: 'c', run: () => {}},
  {id: 'import', label: 'Import', icon: Upload, run: () => {}},
]

const TOOLBAR_ACTIONS: Action[] = [{id: 'export', label: 'Export', icon: Download, run: () => {}}]

const VIEW_TYPES: DisplayViewType[] = [
  {key: 'table', label: 'Table', icon: Table2},
  {key: 'list', label: 'List', icon: List},
  {key: 'tiles', label: 'Tiles', icon: LayoutGrid},
]

const DISPLAY_OPTIONS: DisplayOption[] = [
  {
    key: 'duration',
    label: 'Durations',
    choices: [
      {value: 'hm', label: 'Hours and minutes'},
      {value: 'decimal', label: 'Decimal hours'},
    ],
  },
]

const CONTENT = {
  table: <CollectionTable<ServiceRequest> aria-label="Service requests" pinned={['id', 'title']} />,
  list: <CollectionList<ServiceRequest> aria-label="Service requests" renderRow={request => <RequestRow request={request} />} />,
  tiles: <CollectionTiles<ServiceRequest> aria-label="Service requests" renderTile={request => <RequestTile request={request} />} />,
}

// Each tile is bound to a filter of the collection (R-06): a click sets it in the toolbar and the filter row shows it.
const KPIS = (
  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
    <KpiTile label="New" value={countWhere(request => request.status === 'new')} filter={{field: 'status', value: 'new'}} />
    <KpiTile label="In progress" value={countWhere(request => request.status === 'active')} filter={{field: 'status', value: 'active'}} />
    <KpiTile label="Waiting" value={countWhere(request => request.status === 'waiting')} tone="warning" filter={{field: 'status', value: 'waiting'}} />
    <KpiTile label="Urgent" value={countWhere(request => request.priority === 'urgent')} tone="destructive" filter={{field: 'priority', value: 'urgent'}} />
  </div>
)

interface RequestsPageProps extends Partial<ListPageProps<ServiceRequest>> {
  /** The state the collection of the story starts with. */
  start?: StoryCollectionOptions
}

function RequestsPage({start, ...props}: RequestsPageProps) {
  const collection = useStoryCollection({rows: ROWS, viewTypes: ['table', 'list', 'tiles'], initialUserViews: serviceRequestUserViews, ...start})
  return (
    <ListPage<ServiceRequest>
      title="Service requests"
      description="Requests of all teams."
      actions={PAGE_ACTIONS}
      collection={collection}
      content={CONTENT}
      viewTypes={VIEW_TYPES}
      displayOptions={DISPLAY_OPTIONS}
      toolbarActions={TOOLBAR_ACTIONS}
      rowActions={requestRowActions}
      onRowOpen={() => {}}
      searchPlaceholder="Search requests"
      {...props}
    />
  )
}

export const TableView: Story = {
  render: () => <RequestsPage />,
}

// The row list with the row an app would bring: the same collection, the same row actions.
export const ListView: Story = {
  render: () => <RequestsPage start={{defaults: {viewType: 'list'}}} />,
}

export const TilesView: Story = {
  render: () => <RequestsPage start={{defaults: {viewType: 'tiles'}}} />,
}

export const GroupedList: Story = {
  render: () => <RequestsPage start={{defaults: {viewType: 'list'}, initialView: 'due-this-week'}} />,
}

// The KPI tiles filter through the collection; one filter is set at the start.
export const WithIntroKpisThatFilter: Story = {
  render: () => <RequestsPage intro={KPIS} start={{initialState: {filters: [{field: 'status', operator: 'in', values: ['waiting']}]}}} />,
}

// With bulk actions the content offers selection; the bar appears for the selected rows (R-11).
export const WithBulkActions: Story = {
  render: () => <RequestsPage bulkActions={requestBulkActions} start={{initialSelection: ['SR-2002', 'SR-2003', 'SR-2007']}} />,
}

// The aside is closed in the resting state (R-21); the story opens it.
export const WithAsideOpen: Story = {
  render: () => <RequestsPage aside={<CollectionBreakdown field="status" />} asideTitle="By status" />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', {name: 'Show By status'}))
    await expect(canvas.getByRole('complementary', {name: 'By status'})).toHaveAttribute('data-state', 'open')
  },
}

export const WithAsideClosed: Story = {
  render: () => <RequestsPage aside={<CollectionBreakdown field="status" />} asideTitle="By status" />,
}

// The state deviates from the saved view: the tab is marked and offers to save (R-07).
export const DirtyView: Story = {
  render: () => (
    <RequestsPage
      start={{
        initialView: 'view-urgent',
        initialState: {
          filters: [
            {field: 'priority', operator: 'in', values: ['urgent', 'high']},
            {field: 'team', operator: 'in', values: ['infrastructure']},
          ],
          sort: [{field: 'cost', direction: 'desc'}],
          grouping: 'status',
        },
      }}
    />
  ),
}

// A state of the page stands as a banner under the header (R-23).
export const WithBanner: Story = {
  render: () => <RequestsPage banner={<InfoBanner italic={false}>The list is read only during the inventory until Friday.</InfoBanner>} />,
}

// The filters match nothing: the content shows its empty state, the zones stay (R-21, R-25).
export const EmptyResult: Story = {
  render: () => <RequestsPage start={{initialState: {search: 'no request has this text', filters: [{field: 'status', operator: 'in', values: ['done']}]}}} />,
}

export const Loading: Story = {
  render: () => <RequestsPage start={{rows: [], loading: true}} />,
}

export const Error: Story = {
  render: () => (
    <RequestsPage start={{rows: [], error: {title: 'The requests could not be loaded', description: 'The service did not answer.', onRetry: () => {}}}} />
  ),
}

// The density belongs to the view (R-22): the view "Billable" is compact.
export const CompactDensity: Story = {
  render: () => <RequestsPage bulkActions={requestBulkActions} start={{initialView: 'billable'}} />,
}

// Without views, intro, filters, selection and aside only header, toolbar, content and footer are left (R-21).
export const RestingState: Story = {
  render: () => <RequestsPage start={{views: [], initialUserViews: null}} actions={PAGE_ACTIONS.slice(0, 1)} toolbarActions={undefined} />,
}
