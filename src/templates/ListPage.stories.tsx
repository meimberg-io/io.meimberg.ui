// The list page (ST-01) with every zone on the invented service requests. The
// page reads one collection; the stories differ in the state it starts with.
//
// Every story stands in an area with the height of the viewport, like the main
// area of the app frame: the page fills it and its content scrolls inside. The
// stories "in the app frame" show both layouts inside `AppShell`. Below 768 px
// the page flows in either layout; switch the Storybook viewport to see it.

import type {ReactNode} from 'react'
import type {Decorator, Meta, StoryObj} from '@storybook/react-vite'
import {expect, userEvent, within} from 'storybook/test'
import {InfoBanner} from '../molecules/InfoBanner'
import {requestRow, requestBulkActions, requestRowActions, requestTile} from '../internal/record-list/story-parts'
import type {Action} from '../lib/actions'
import {KpiTile} from '../molecules/KpiTile'
import {AppSidebar, type SidebarNavGroup} from '../organisms/AppSidebar'
import {Breadcrumbs} from '../molecules/Breadcrumbs'
import {CollapsibleSection} from '../molecules/CollapsibleSection'
import {CollectionBreakdown} from '../organisms/CollectionBreakdown'
import {CollectionList} from '../organisms/CollectionList'
import {CollectionTable} from '../organisms/CollectionTable'
import {CollectionTiles} from '../organisms/CollectionTiles'
import {
  chipServiceRequestFields,
  chipServiceRequestViews,
  serviceRequestFields,
  serviceRequestUserViews,
  serviceRequests,
  useStoryCollection,
  type ServiceRequest,
  type StoryCollectionOptions,
} from '../organisms/collection-story-data'
import type {DisplayOption, DisplayViewType} from '../organisms/DisplayMenu'
import {Download, House, Inbox, LayoutGrid, List, Plus, Settings, Table2, Upload} from '../particles/icons'
import {AppShell} from './AppShell'
import {ListPage, type ListPageProps} from './ListPage'

/** An area with a definite height that scrolls, as the main area of `AppShell` is. */
const inMainArea: Decorator = Story => (
  <div className="h-svh overflow-auto">
    <Story />
  </div>
)

const meta: Meta<typeof ListPage> = {
  title: '07 Templates/ListPage',
  component: ListPage,
  parameters: {layout: 'fullscreen'},
  decorators: [inMainArea],
}
export default meta

type Story = StoryObj<typeof meta>

const ROWS = serviceRequests.slice(0, 24)
const countWhere = (test: (request: ServiceRequest) => boolean) => ROWS.filter(test).length

const PAGE_ACTIONS: Action[] = [
  {id: 'create', label: 'New request', icon: Plus, create: true, run: () => {}},
  {id: 'import', label: 'Import', icon: Upload, run: () => {}},
]

const TOOLBAR_ACTIONS: Action[] = [{id: 'export', label: 'Export', icon: Download, run: () => {}}]

const VIEW_TYPES: DisplayViewType[] = [
  {key: 'table', label: 'Table', icon: Table2},
  {key: 'list', label: 'List', icon: List},
  {key: 'tiles', label: 'Tiles', icon: LayoutGrid},
]

// An option of the app's own; the format of durations is built in.
const DISPLAY_OPTIONS: DisplayOption[] = [
  {
    key: 'owner',
    label: 'Owner shown as',
    choices: [
      {value: 'name', label: 'Name'},
      {value: 'initials', label: 'Initials'},
    ],
  },
]

const CONTENT = {
  table: <CollectionTable<ServiceRequest> aria-label="Service requests" pinned={['id', 'title']} />,
  list: <CollectionList<ServiceRequest> aria-label="Service requests" renderRow={requestRow} />,
  tiles: <CollectionTiles<ServiceRequest> aria-label="Service requests" renderTile={requestTile} />,
}

// Each tile is bound to a filter of the collection (R-06): a click sets it in the toolbar and the secondary area of its card shows it.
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

/** Facets as a column beside the whole page from `xl` on, one framed section per field; below `xl` a sheet from the toolbar. */
export const WithFacets: Story = {
  render: () => (
    <RequestsPage
      layout="flow"
      facetsDescription="Status and team."
      facets={
        <>
          <CollapsibleSection framed title="Status">
            <CollectionBreakdown field="status" />
          </CollapsibleSection>
          <CollapsibleSection framed title="Team">
            <CollectionBreakdown field="team" />
          </CollapsibleSection>
        </>
      }
    />
  ),
}

/** Facets as one white panel on the page's right edge, narrower, the sections unframed and divided by hairlines. */
export const WithFacetPanel: Story = {
  render: () => (
    <RequestsPage
      layout="flow"
      facetsSurface="panel"
      facetsDescription="Status and team."
      facets={
        <>
          <CollapsibleSection title="Status">
            <CollectionBreakdown field="status" />
          </CollapsibleSection>
          <CollapsibleSection title="Team">
            <CollectionBreakdown field="team" />
          </CollapsibleSection>
        </>
      }
    />
  ),
}

/** View types as a segment group and named sortings as a menu above the list, in place of the display menu. */
export const DisplayControls: Story = {
  render: () => (
    <RequestsPage
      viewTypeControl
      displayMenu={false}
      sortOptions={[
        {id: 'title-asc', label: 'Title A–Z', sort: [{field: 'title', direction: 'asc'}]},
        {id: 'title-desc', label: 'Title Z–A', sort: [{field: 'title', direction: 'desc'}]},
      ]}
      start={{defaults: {viewType: 'tiles', sort: [{field: 'title', direction: 'asc'}]}}}
    />
  ),
}

// The number of matches stands in the toolbar before the search, and the footer of the tiles keeps only the sums.
export const CountInToolbar: Story = {
  render: () => <RequestsPage countIn="toolbar" start={{defaults: {viewType: 'tiles'}, initialView: 'open'}} />,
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

// The tabs count the rows of their views; the pinned filters of status, due date and billable are chips with counts.
export const CountsAndChips: Story = {
  render: () => (
    <RequestsPage
      start={{fields: chipServiceRequestFields, views: chipServiceRequestViews, initialUserViews: [], initialView: 'open', viewCounts: true, filterCounts: true}}
      content={{
        ...CONTENT,
        tiles: (
          <CollectionTiles<ServiceRequest>
            aria-label="Service requests"
            renderTile={requestTile}
            groupDescription={({key}) => (key === 'waiting' ? 'Waiting for an answer of the requester' : undefined)}
          />
        ),
      }}
    />
  ),
}

// The views stand at the left as a segment group with the rows behind each, the grouping at the right as a second one
// with an icon per field the rows may be grouped by. Under them the filter card holds the set conditions and, once the
// magnifier is pressed, the search in its secondary area.
const GROUPED_BY = ['team', 'status', 'priority']
export const ViewsAndGrouping: Story = {
  render: () => (
    <RequestsPage
      start={{
        fields: serviceRequestFields.map(field => (GROUPED_BY.includes(field.id) ? field : {...field, groupable: false})),
        views: chipServiceRequestViews,
        initialUserViews: [],
        initialView: 'open',
        viewCounts: true,
        filterCounts: true,
        initialState: {grouping: 'status', filters: [{field: 'status', operator: 'in', values: ['new', 'active']}, {field: 'team', operator: 'in', values: ['workplace']}]},
      }}
    />
  ),
}

// Without views, intro, filters, selection and aside only header, toolbar, content and footer are left (R-21).
export const RestingState: Story = {
  render: () => <RequestsPage start={{views: [], initialUserViews: null}} actions={PAGE_ACTIONS.slice(0, 1)} toolbarActions={undefined} />,
}

const MANY_ROWS: ServiceRequest[] = Array.from({length: 10000}, (_, index) => ({
  ...serviceRequests[index % serviceRequests.length],
  id: `SR-${String(10000 + index)}`,
}))

const NAVIGATION: SidebarNavGroup[] = [
  {
    label: 'Service',
    items: [
      {label: 'Home', href: '/', icon: <House className="h-4 w-4" />},
      {label: 'Requests', href: '/requests', icon: <Inbox className="h-4 w-4" />},
    ],
  },
  {items: [{label: 'Settings', href: '/settings', icon: <Settings className="h-4 w-4" />}]},
]

function InAppFrame({children}: {children: ReactNode}) {
  return (
    <AppShell
      sidebar={<AppSidebar groups={NAVIGATION} currentPath="/requests" header={({collapsed}) => <span className="body font-semibold">{collapsed ? 'S' : 'Service desk'}</span>} />}
      headerStart={<Breadcrumbs className="hidden md:block" rootLabel="Home" items={[{label: 'Requests'}]} />}
    >
      {children}
    </AppShell>
  )
}

// `layout="fill"` (default) in the app frame: header, tabs, toolbar and footer stay, the table takes the rest of
// the height and scrolls inside; its summary row sticks to the bottom. 10,000 rows, only the ones in view are rendered.
export const FillInAppFrame: Story = {
  name: 'Fill, in the app frame (10,000 rows)',
  render: () => (
    <InAppFrame>
      <RequestsPage
        intro={KPIS}
        bulkActions={requestBulkActions}
        aside={<CollectionBreakdown field="status" />}
        asideTitle="By status"
        start={{rows: MANY_ROWS, initialSelection: ['SR-10001', 'SR-10002']}}
      />
    </InAppFrame>
  ),
}

// The row list fills the same way; the sums stand in the footer of the page.
export const FillRowListInAppFrame: Story = {
  name: 'Fill, row list in the app frame (10,000 rows)',
  render: () => (
    <InAppFrame>
      <RequestsPage start={{rows: MANY_ROWS, defaults: {viewType: 'list'}, initialState: {grouping: 'status'}}} />
    </InAppFrame>
  ),
}

// Tiles are not virtualised: the content area of the page scrolls.
export const FillTilesInAppFrame: Story = {
  name: 'Fill, tiles in the app frame',
  render: () => (
    <InAppFrame>
      <RequestsPage start={{rows: serviceRequests, defaults: {viewType: 'tiles'}}} />
    </InAppFrame>
  ),
}

// Few rows: the table ends with its rows, the footer stays at the bottom of the page.
export const FillWithFewRows: Story = {
  name: 'Fill, few rows',
  render: () => (
    <InAppFrame>
      <RequestsPage start={{rows: ROWS.slice(0, 5)}} />
    </InAppFrame>
  ),
}

// `layout="flow"`: the page grows with its rows and the main area of the frame scrolls.
export const FlowInAppFrame: Story = {
  name: 'Flow, in the app frame',
  render: () => (
    <InAppFrame>
      <RequestsPage layout="flow" intro={KPIS} start={{rows: serviceRequests}} />
    </InAppFrame>
  ),
}

// The collection pages in the client (`pageSize` of `useCollection`): the table shows one page, its summary row
// the sums of every page, the footer the count and the pages.
export const WithPaging: Story = {
  render: () => <RequestsPage start={{rows: serviceRequests, pageSize: 10, initialPage: 2, initialState: {grouping: 'status'}}} />,
}

// An element of the app stands over the lower edge of the content while the table scrolls beneath it, e.g. a drop
// target while a row is dragged.
export const WithOverlay: Story = {
  render: () => (
    <RequestsPage
      overlay={
        <div className="flex items-center gap-2 rounded-lg border bg-popover px-3 py-2 shadow-lg caption">
          <Inbox className="size-4 text-muted-foreground" aria-hidden />
          Drop here to move to the inbox
        </div>
      }
    />
  ),
}

// A list without search, e.g. a server that cannot search: the toolbar keeps filters, display and actions. Without
// a searchable field the search is left out by itself.
export const WithoutSearch: Story = {
  render: () => <RequestsPage search={false} />,
}
