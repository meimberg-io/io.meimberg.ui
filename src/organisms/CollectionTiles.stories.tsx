// The collection as a grid of tiles: rows, sorting, grouping, selection and
// states come from the collection, the content of a tile from the app. All
// stories share the invented service requests.

import type {ComponentProps} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {RequestTile, requestGroupActions, requestRowActions} from '../internal/record-list/story-parts'
import {CollectionTiles} from './CollectionTiles'
import {StoryCollection, serviceRequests, type ServiceRequest, type StoryCollectionOptions} from './collection-story-data'

const meta: Meta<typeof CollectionTiles> = {
  title: '04 Organisms/CollectionTiles',
  component: CollectionTiles,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const FIRST_ROWS = serviceRequests.slice(0, 12)

function Tiles({collection, ...props}: Partial<ComponentProps<typeof CollectionTiles<ServiceRequest>>> & {collection?: StoryCollectionOptions}) {
  return (
    <StoryCollection rows={FIRST_ROWS} {...collection}>
      <CollectionTiles<ServiceRequest> aria-label="Service requests" renderTile={request => <RequestTile request={request} />} {...props} />
    </StoryCollection>
  )
}

export const Default: Story = {
  render: () => <Tiles />,
}

// A group is a section with heading, count and sums (R-10).
export const Grouped: Story = {
  render: () => <Tiles collection={{initialState: {grouping: 'status'}}} />,
}

export const Selection: Story = {
  render: () => <Tiles selectable collection={{initialSelection: ['SR-2002', 'SR-2006']}} />,
}

export const RowActions: Story = {
  render: () => <Tiles rowActions={requestRowActions} onRowOpen={() => {}} />,
}

export const WideTiles: Story = {
  render: () => <Tiles minTileWidth="24rem" />,
}

export const Compact: Story = {
  render: () => <Tiles selectable rowActions={requestRowActions} collection={{initialState: {density: 'compact', grouping: 'team'}}} />,
}

export const Loading: Story = {
  render: () => <Tiles collection={{rows: [], loading: true}} />,
}

export const Error: Story = {
  render: () => <Tiles collection={{error: {title: 'The requests could not be loaded', description: 'The service did not answer.', onRetry: () => {}}}} />,
}

// The filters match nothing.
export const Empty: Story = {
  render: () => <Tiles collection={{initialState: {search: 'no request has this text'}}} />,
}

// A group header takes a label of the app and actions, like the row list and the table.
export const GroupLabelAndActions: Story = {
  render: () => (
    <Tiles
      collection={{initialState: {grouping: 'team'}}}
      groupLabel={({field, key, rows}) => `${field.label}: ${key === '' ? 'none' : key} · ${rows.filter(row => row.billable).length} billable`}
      groupActions={({key}) => requestGroupActions(key)}
    />
  ),
}
