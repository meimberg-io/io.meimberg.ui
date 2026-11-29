// The collection as a grid of tiles: rows, sorting, grouping, selection and
// states come from the collection, the content of a tile from the app. All
// stories share the invented service requests.

import type {ComponentProps} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {Badge} from '../atoms/Badge'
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

// A group is a section: heading, count, a muted description, a passive summary, sums and actions above a rule.
export const GroupDescriptionAndSummary: Story = {
  render: () => (
    <Tiles
      collection={{initialState: {grouping: 'status'}}}
      groupDescription={({key}) => (key === 'waiting' ? 'Waiting for an answer of the requester' : key === 'done' ? 'Closed in the last 30 days' : undefined)}
      groupSummary={({rows}) => {
        const urgent = rows.filter(row => row.priority === 'urgent').length
        return urgent > 0 ? (
          <Badge compact tone="warning">
            {urgent} urgent
          </Badge>
        ) : null
      }}
      groupActions={({key}) => requestGroupActions(key)}
    />
  ),
}

// `renderTile` learns the group a tile stands in: the tiles of the group "Done" show the title alone.
export const TilesByGroup: Story = {
  render: () => (
    <Tiles
      collection={{initialState: {grouping: 'status'}}}
      renderTile={(request, {group}) =>
        group?.key === 'done' ? (
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-muted-foreground">{request.title}</span>
            <span className="caption shrink-0 tabular-nums text-muted-foreground">{request.id}</span>
          </div>
        ) : (
          <RequestTile request={request} />
        )
      }
    />
  ),
}

// The tiles stay and stay operable while the collection reloads; a thin line at the top says so.
export const LoadingMore: Story = {
  render: () => <Tiles collection={{loading: true}} />,
}

// Each tile carries the tone of its priority as a bar on its leading edge, and the urgent requests stand in wider tiles.
export const TonesAndWidthByGroup: Story = {
  render: () => (
    <Tiles
      collection={{rows: serviceRequests.slice(0, 18), initialState: {grouping: 'priority'}}}
      tileTone={request => (request.priority === 'urgent' ? 'destructive' : request.priority === 'high' ? 'warning' : undefined)}
      groupTileWidth={({key}) => (key === 'urgent' ? '24rem' : undefined)}
    />
  ),
}
