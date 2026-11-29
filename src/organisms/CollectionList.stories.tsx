// The row list bound to a collection: rows, sorting, grouping, selection and
// states come from the collection. All stories share the invented service
// requests.

import type {ComponentProps} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {
  editableRequestRow,
  requestRow,
  movableRequestFields,
  requestGroupActions,
  requestRowActions,
  useEditableRequests,
  useMovableRequests,
} from '../internal/record-list/story-parts'
import {Badge} from '../atoms/Badge'
import {CollectionList} from './CollectionList'
import {STATUS_OPTIONS, StoryCollection, serviceRequests, type ServiceRequest, type StoryCollectionOptions} from './collection-story-data'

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
      <CollectionList<ServiceRequest> aria-label="Service requests" renderRow={requestRow} {...props} />
    </StoryCollection>
  )
}

export const Default: Story = {
  render: () => <List />,
}

// Groups, their order, their labels and the sums come from the fields of the collection. The header puts the mark of
// the value before the label by itself (E-08): the icon or the dot of an option, the picture of a person.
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

// A row follows its own width, not the screen's (A-19): in a narrow column the title takes up to two lines, the
// meta stands under it, and the direct action moves into the menu.
export const NarrowRows: Story = {
  render: () => (
    <div className="max-w-[24rem] rounded-lg border">
      <List rowActions={requestRowActions} onRowOpen={() => {}} />
    </div>
  ),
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

// A group header takes a label of the app and actions: one marked primary as a button, the rest in a menu.
export const GroupLabelAndActions: Story = {
  render: () => (
    <List
      collection={{initialState: {grouping: 'status'}}}
      groupLabel={({field, key, rows}) => (
        <span className="inline-flex items-center gap-2">
          {field.type === 'select' ? (field.options.find(option => option.value === key)?.label ?? key) : key}
          <Badge tone="warning" compact>
            {rows.filter(row => row.priority === 'urgent').length} urgent
          </Badge>
        </span>
      )}
      groupActions={({key}) => requestGroupActions(key)}
    />
  ),
}

// `maxHeight="fill"`: the list takes the height of its parent, here a box of 420 px, and scrolls inside it.
export const FillsItsParent: Story = {
  render: () => (
    <div className="h-[420px]">
      <List maxHeight="fill" collection={{rows: serviceRequests, initialState: {grouping: 'status'}}} />
    </div>
  ),
}

// A group says more than its label: a muted description after the count and a passive summary before sums and actions.
export const GroupDescriptionAndSummary: Story = {
  render: () => (
    <List
      collection={{initialState: {grouping: 'status'}}}
      groupDescription={({key}) => (key === 'waiting' ? 'Waiting for an answer of the requester' : key === 'done' ? 'Closed in the last 30 days' : undefined)}
      groupSummary={({rows}) => {
        const unassigned = rows.filter(row => row.owner === null).length
        return unassigned > 0 ? <Badge compact>{unassigned} unassigned</Badge> : null
      }}
      groupActions={({key}) => requestGroupActions(key)}
    />
  ),
}

// The rows stay and stay operable while the collection reloads; a thin line at the top edge of the frame says so.
export const LoadingMore: Story = {
  render: () => <List collection={{loading: true}} />,
}

function EditableList() {
  const {rows, rowForm, log} = useEditableRequests(FIRST_ROWS.slice(0, 8))
  return (
    <div className="flex flex-col gap-3">
      <StoryCollection rows={rows}>
        <CollectionList<ServiceRequest> aria-label="Service requests" renderRow={editableRequestRow} rowForm={rowForm} rowActions={requestRowActions} />
      </StoryCollection>
      <ul aria-label="Saved" className="caption text-muted-foreground">
        {log.map(entry => (
          <li key={entry}>{entry}</li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Bound fields in the app's own row (gap 63): with `rowForm` every row has a form of its own, and status, priority
 * and estimate are `RecordField`s as chips that save the field of their request.
 */
export const EditableCustomRow: Story = {
  render: () => <EditableList />,
}

// Grouped by status, every status stands, also one no request has; an empty group says so under its header.
export const GroupsWithoutRows: Story = {
  render: () => (
    <List
      alwaysGroups
      groupEmpty={({label}) => `No request is ${label.toLowerCase()} at the moment.`}
      collection={{rows: FIRST_ROWS.filter(request => request.status !== 'waiting' && request.status !== 'planned'), initialState: {grouping: 'status'}}}
    />
  ),
}

function MovableList() {
  const {rows, onRowGroupChange, log} = useMovableRequests(FIRST_ROWS)
  return (
    <div className="flex flex-col gap-4">
      <StoryCollection rows={rows} fields={movableRequestFields} initialState={{grouping: 'status'}}>
        <CollectionList<ServiceRequest>
          aria-label="Service requests"
          renderRow={requestRow}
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

// A row moves into another status: drag it onto the group, which lights up while the row is over it, or choose
// "Move to" in its menu, where the focus follows the row into its new group. The move saves after a moment.
export const MoveBetweenGroups: Story = {
  render: () => <MovableList />,
}

// The collection holds no request at all: `emptyAll` says where requests come from. With rows, a search that matches
// nothing shows "No matches" (see `Empty`).
export const NothingThere: Story = {
  render: () => (
    <List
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

const statusRank = (request: ServiceRequest) => STATUS_OPTIONS.findIndex(option => option.value === request.status)
const BY_STATUS = [...serviceRequests.slice(0, 20)].sort((a, b) => statusRank(a) - statusRank(b))

// Cursor paging in server mode: the rows arrive group after group and more follow. The group of the last row may go
// on after them, so its header counts at least the rows loaded, e.g. "4+"; the others count exactly.
export const GroupsBeforeTheNextCursor: Story = {
  render: () => <List collection={{mode: 'server', views: [], rows: BY_STATUS, nextCursor: 'SR-2020', initialState: {grouping: 'status'}}} />,
}
