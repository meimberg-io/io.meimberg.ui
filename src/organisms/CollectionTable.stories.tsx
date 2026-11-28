// The table bound to a collection: columns, sorting, grouping, selection and
// states come from the collection; sorting and selecting write back to it. All
// stories share the invented service requests.

import type {ComponentProps} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {requestRowActions} from '../internal/record-list/story-parts'
import {CollectionTable} from './CollectionTable'
import {StoryCollection, serviceRequests, type ServiceRequest, type StoryCollectionOptions} from './collection-story-data'

const meta: Meta<typeof CollectionTable> = {
  title: '04 Organisms/CollectionTable',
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
