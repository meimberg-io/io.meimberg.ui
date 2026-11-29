// The collection as a grid of tiles: rows, sorting, grouping, selection and
// states come from the collection, the content of a tile from the app. All
// stories share the invented service requests.

import {useState, type ComponentProps} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {Badge} from '../atoms/Badge'
import {CollectionProvider} from '../hooks/collection-context'
import {useCollection} from '../hooks/use-collection'
import {RequestTile, movableRequestFields, requestGroupActions, requestRowActions, useMovableRequests} from '../internal/record-list/story-parts'
import {cn} from '../lib/cn'
import {defineFields} from '../lib/fields'
import {ROW_DRAG_TYPE} from './CollectionList'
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

// The urgent requests stand out as whole tiles: a tinted surface and an outline. The selection keeps its own look.
export const Emphasis: Story = {
  render: () => <Tiles selectable tileEmphasis={request => request.priority === 'urgent'} collection={{initialSelection: ['SR-2003']}} />,
}

// Grouped by status, every status stands, also one no request has; an empty group says how a request gets there.
export const GroupsWithoutRows: Story = {
  render: () => (
    <Tiles
      alwaysGroups
      groupEmpty={({label}) => `No request is ${label.toLowerCase()} at the moment.`}
      collection={{rows: FIRST_ROWS.filter(request => request.status !== 'waiting'), initialState: {grouping: 'status'}}}
    />
  ),
}

function MovableTiles() {
  const {rows, onRowGroupChange, log} = useMovableRequests(FIRST_ROWS)
  return (
    <div className="flex flex-col gap-4">
      <StoryCollection rows={rows} fields={movableRequestFields} initialState={{grouping: 'status'}}>
        <CollectionTiles<ServiceRequest>
          aria-label="Service requests"
          renderTile={request => <RequestTile request={request} />}
          rowActions={requestRowActions}
          alwaysGroups
          groupEmpty={() => 'Drop a request here.'}
          onRowGroupChange={onRowGroupChange}
        />
      </StoryCollection>
      <ul aria-label="Saved moves" className="body-sm text-muted-foreground">
        {log.map(entry => (
          <li key={entry}>{entry}</li>
        ))}
      </ul>
    </div>
  )
}

// A tile moves into another status: drag it onto the group, which lights up while the tile is over it, or choose
// "Move to" in its menu. The move saves after a moment; the tile is marked busy until then.
export const MoveBetweenGroups: Story = {
  render: () => <MovableTiles />,
}

const QUEUES = [
  {id: 'second-level', label: 'Second level'},
  {id: 'supplier', label: 'Supplier'},
]

function DragOntoQueues() {
  const [dragged, setDragged] = useState<ServiceRequest | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const [handedOver, setHandedOver] = useState<Record<string, string>>({})
  const handOver = (requestId: string, queue: string) => setHandedOver(current => ({...current, [requestId]: queue}))
  const rows = FIRST_ROWS.filter(request => handedOver[request.id] === undefined)
  // The same as dragging, for the keyboard and assistive technology.
  const rowActions = (request: ServiceRequest) => ({
    menu: QUEUES.map(queue => ({id: `hand-over:${queue.id}`, label: `Hand over to ${queue.label}`, run: () => handOver(request.id, queue.id)})),
  })
  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Queues" className="grid grid-cols-2 gap-3">
        {QUEUES.map(queue => {
          const count = Object.values(handedOver).filter(entry => entry === queue.id).length
          return (
            <div
              key={queue.id}
              data-over={over === queue.id || undefined}
              className={cn(
                'body-sm flex items-center justify-between rounded-md border border-dashed px-4 py-3 text-muted-foreground transition-colors',
                dragged !== null && 'border-primary text-foreground',
                'data-[over]:bg-primary/5',
              )}
              onDragOver={event => {
                if (!event.dataTransfer.types.includes(ROW_DRAG_TYPE)) return
                event.preventDefault()
                setOver(queue.id)
              }}
              onDragLeave={() => setOver(current => (current === queue.id ? null : current))}
              onDrop={event => {
                event.preventDefault()
                handOver(event.dataTransfer.getData(ROW_DRAG_TYPE), queue.id)
                setOver(null)
              }}
            >
              <span>{dragged === null ? queue.label : `Hand over ${dragged.id} to ${queue.label}`}</span>
              <Badge compact>{count}</Badge>
            </div>
          )
        })}
      </div>
      <StoryCollection rows={rows}>
        <CollectionTiles<ServiceRequest>
          aria-label="Service requests"
          renderTile={request => <RequestTile request={request} />}
          rowActions={rowActions}
          rowDraggable={request => request.status !== 'done'}
          onRowDragStart={({row}) => setDragged(row)}
          onRowDragEnd={() => setDragged(null)}
        />
      </StoryCollection>
    </div>
  )
}

// Every open request can be dragged onto a queue of the app, whatever the grouping; a closed one cannot. The queues
// light up while a request is dragged and name it. The row menu hands a request over the same way without a mouse.
export const DragOntoTargetsOfTheApp: Story = {
  render: () => <DragOntoQueues />,
}

// The collection holds no request at all: `emptyAll` says where requests come from. With rows, filters that match
// nothing show "No matches" (see `Empty`).
export const NothingThere: Story = {
  render: () => (
    <Tiles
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

interface Tag {
  id: string
  label: string
  /** How many requests carry the tag. */
  uses: number
  kind: 'topic' | 'system'
}

const TAGS: Tag[] = [
  ['printer', 42, 'system'],
  ['vpn', 31, 'system'],
  ['onboarding', 27, 'topic'],
  ['licence', 18, 'topic'],
  ['backup', 15, 'system'],
  ['network', 12, 'system'],
  ['mail', 9, 'system'],
  ['hardware', 8, 'topic'],
  ['access rights', 6, 'topic'],
  ['phone', 5, 'system'],
  ['monitor', 3, 'topic'],
  ['label printer', 2, 'system'],
  ['offboarding', 1, 'topic'],
].map(([label, uses, kind]) => ({id: String(label), label: String(label), uses: Number(uses), kind: kind as Tag['kind']}))

const tagFields = defineFields<Tag>([
  {id: 'label', label: 'Tag', type: 'text', primary: true},
  {id: 'uses', label: 'Uses', type: 'number'},
  {
    id: 'kind',
    label: 'Kind',
    type: 'select',
    options: [
      {value: 'topic', label: 'Topic'},
      {value: 'system', label: 'System'},
    ],
  },
])

function TagCloud({grouped = false, loading = false}: {grouped?: boolean; loading?: boolean}) {
  const collection = useCollection<Tag>({
    id: 'tags',
    fields: tagFields,
    rows: loading ? [] : TAGS,
    getRowId: tag => tag.id,
    loading,
    defaults: {sort: [{field: 'label', direction: 'asc'}], grouping: grouped ? 'kind' : null},
  })
  return (
    <CollectionProvider collection={collection}>
      <CollectionTiles<Tag>
        aria-label="Tags"
        layout="flow"
        weight={tag => tag.uses}
        selectable
        rowHref={tag => `#tag-${tag.id}`}
        renderTile={tag => (
          <span>
            {tag.label} <span className="caption text-muted-foreground tabular-nums">{tag.uses}</span>
          </span>
        )}
      />
    </CollectionProvider>
  )
}

// The tags as a cloud: entries wrap like words, each as large as its number of uses. The arrow keys move through
// the cloud, up and down to the nearest tag of the line above or below; Enter opens a tag, Space selects it.
export const Flow: Story = {
  render: () => <TagCloud />,
}

// A group of a flow is a section with heading and count, as in the grid.
export const FlowGrouped: Story = {
  render: () => <TagCloud grouped />,
}

export const FlowLoading: Story = {
  render: () => <TagCloud loading />,
}
