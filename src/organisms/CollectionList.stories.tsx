// The row list bound to a collection: rows, sorting, grouping, selection and
// states come from the collection. All stories share the invented service
// requests.

import type {ComponentProps} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {RequestRow, requestRowActions} from '../internal/record-list/story-parts'
import {CollectionList} from './CollectionList'
import {StoryCollection, serviceRequests, type ServiceRequest, type StoryCollectionOptions} from './collection-story-data'

const meta: Meta<typeof CollectionList> = {
  title: '04 Organisms/CollectionList',
  component: CollectionList,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const FIRST_ROWS = serviceRequests.slice(0, 14)

function List({collection, ...props}: Partial<ComponentProps<typeof CollectionList<ServiceRequest>>> & {collection?: StoryCollectionOptions}) {
  return (
    <StoryCollection rows={FIRST_ROWS} {...collection}>
      <CollectionList<ServiceRequest> aria-label="Service requests" renderRow={request => <RequestRow request={request} />} {...props} />
    </StoryCollection>
  )
}

export const Default: Story = {
  render: () => <List />,
}

// Groups, their order, their labels and the sums come from the fields of the collection.
export const Grouped: Story = {
  render: () => <List collection={{initialState: {grouping: 'status'}}} />,
}

export const GroupedByOwnerSorted: Story = {
  render: () => <List collection={{initialState: {grouping: 'owner', sort: [{field: 'due', direction: 'asc'}]}}} />,
}

export const Selection: Story = {
  render: () => <List selectable collection={{initialState: {grouping: 'team'}, initialSelection: ['SR-2002', 'SR-2003', 'SR-2008']}} />,
}

export const RowActions: Story = {
  render: () => <List rowActions={requestRowActions} onRowOpen={() => {}} />,
}

// The density is part of the view and reaches the list through the collection.
export const Compact: Story = {
  render: () => <List selectable rowActions={requestRowActions} collection={{initialState: {density: 'compact', grouping: 'status'}}} />,
}

export const Loading: Story = {
  render: () => <List collection={{rows: [], loading: true}} />,
}

export const Error: Story = {
  render: () => <List collection={{error: {title: 'The requests could not be loaded', description: 'The service did not answer.', onRetry: () => {}}}} />,
}

// The filters match nothing.
export const Empty: Story = {
  render: () => <List collection={{initialState: {search: 'no request has this text'}}} />,
}

export const Virtualised: Story = {
  render: () => <List maxHeight={480} collection={{rows: serviceRequests, initialState: {grouping: 'status'}}} />,
}
