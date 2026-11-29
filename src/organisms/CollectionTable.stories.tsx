// The table bound to a collection: columns, sorting, grouping, selection and
// states come from the collection; sorting and selecting write back to it. All
// stories share the invented service requests.

import type {ComponentProps} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {requestRowActions} from '../internal/record-list/story-parts'
import {CollectionTable} from './CollectionTable'
import {format, subDays} from 'date-fns'
import {defineFields} from '../lib/fields'
import {STORY_TODAY, StoryCollection, serviceRequestFields, serviceRequests, type ServiceRequest, type StoryCollectionOptions} from './collection-story-data'

const meta: Meta<typeof CollectionTable> = {
  title: '06 Organisms/CollectionTable',
  component: CollectionTable,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const FIRST_ROWS = serviceRequests.slice(0, 14)

function Table({collection, ...props}: Partial<ComponentProps<typeof CollectionTable<ServiceRequest>>> & {collection?: StoryCollectionOptions}) {
  return (
    <StoryCollection rows={FIRST_ROWS} {...collection}>
      <CollectionTable<ServiceRequest> aria-label="Service requests" pinned={['id', 'title']} {...props} />
    </StoryCollection>
  )
}

export const Default: Story = {
  render: () => <Table />,
}

export const SortedAndGrouped: Story = {
  render: () => <Table collection={{initialState: {grouping: 'status', sort: [{field: 'due', direction: 'asc'}]}}} />,
}

// The view names the visible columns and their order.
export const ColumnsOfTheView: Story = {
  render: () => <Table collection={{initialState: {columns: ['id', 'title', 'owner', 'due', 'cost']}}} />,
}

export const Selection: Story = {
  render: () => <Table selectable collection={{initialSelection: ['SR-2002', 'SR-2003', 'SR-2008']}} />,
}

export const RowActions: Story = {
  render: () => <Table rowActions={requestRowActions} onRowOpen={() => {}} />,
}

// The display option `duration` of the view sets the format of duration fields.
export const DurationAsDecimal: Story = {
  render: () => <Table collection={{initialState: {display: {duration: 'decimal'}, grouping: 'team'}}} />,
}

export const Compact: Story = {
  render: () => <Table selectable rowActions={requestRowActions} collection={{initialState: {density: 'compact'}}} />,
}

export const Loading: Story = {
  render: () => <Table collection={{rows: [], loading: true}} />,
}

export const Error: Story = {
  render: () => <Table collection={{error: {title: 'The requests could not be loaded', description: 'The service did not answer.', onRetry: () => {}}}} />,
}

// The filters match nothing.
export const Empty: Story = {
  render: () => <Table collection={{initialState: {search: 'no request has this text'}}} />,
}

export const Virtualised: Story = {
  render: () => <Table maxHeight={480} collection={{rows: serviceRequests}} />,
}

// `maxHeight="fill"`: the table takes the height of its parent, here a box of 420 px, and scrolls inside it; the
// summary row sticks to the bottom. Inside a `ListPage` that fills its container this is the default.
export const FillsItsParent: Story = {
  render: () => (
    <div className="h-[420px]">
      <Table maxHeight="fill" collection={{rows: serviceRequests}} />
    </div>
  ),
}

// A parent that is higher than the rows need: the table ends with its rows.
export const FillsWithFewRows: Story = {
  render: () => (
    <div className="h-[420px]">
      <Table maxHeight="fill" collection={{rows: FIRST_ROWS.slice(0, 4)}} />
    </div>
  ),
}

// The collection pages in the client: the table shows one page, group headers and summary row speak for every page.
export const OnePageOfAPagingCollection: Story = {
  render: () => <Table collection={{rows: serviceRequests, pageSize: 8, initialPage: 2, initialState: {grouping: 'status'}}} />,
}

/** The story fields with the day a request came in, grouped by its age against the story's today. */
const receivedFields = defineFields<ServiceRequest>([
  ...serviceRequestFields.filter(field => field.id === 'id' || field.id === 'title' || field.id === 'status'),
  {
    id: 'received',
    label: 'Received',
    type: 'date',
    groupBy: 'age',
    value: row => format(subDays(STORY_TODAY, (Number(row.id.slice(3)) * 3) % 17), 'yyyy-MM-dd'),
  },
])

// `groupBy: 'age'`: today, yesterday, earlier this week and older; sorted newest first, today leads.
export const GroupedByAge: Story = {
  render: () => <Table collection={{fields: receivedFields, initialState: {grouping: 'received', sort: [{field: 'received', direction: 'desc'}]}}} />,
}

// Grouped by status, every status stands, also one no request has; an empty group says so in a row of its own.
export const GroupsWithoutRows: Story = {
  render: () => (
    <Table
      alwaysGroups
      groupEmpty={({label}) => `No request is ${label.toLowerCase()} at the moment.`}
      collection={{rows: FIRST_ROWS.filter(request => request.status !== 'waiting'), initialState: {grouping: 'status'}}}
    />
  ),
}

// The collection holds no request at all: `emptyAll` stands in place of "No matches".
export const NothingThere: Story = {
  render: () => (
    <Table
      collection={{rows: []}}
      emptyAll={
        <div className="py-10 text-center">
          <p className="font-medium">No requests yet</p>
          <p className="body-sm text-muted-foreground">Requests arrive by mail to the service desk.</p>
        </div>
      }
    />
  ),
}
