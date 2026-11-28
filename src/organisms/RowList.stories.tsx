// A list of rows, not bound to a collection: the caller hands in rows, groups
// and selection. All stories share the invented service requests.

import {useState, type ComponentProps} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {Badge} from '../atoms/Badge'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {RequestRow, requestGroupActions, requestRowActions} from '../internal/record-list/story-parts'
import {formatCurrency, formatDuration} from '../lib/format'
import {RowList, type RowListGroup} from './RowList'
import {STATUS_OPTIONS, getServiceRequestId, serviceRequests, type ServiceRequest} from './collection-story-data'

const meta: Meta<typeof RowList> = {
  title: '04 Organisms/RowList',
  component: RowList,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const FIRST_ROWS = serviceRequests.slice(0, 12)
const MANY_ROWS = Array.from({length: 2000}, (_, index) => ({
  ...serviceRequests[index % serviceRequests.length],
  id: `SR-${10_000 + index}`,
}))

function groupByStatus(rows: ServiceRequest[]): RowListGroup<ServiceRequest>[] {
  return STATUS_OPTIONS.map(option => {
    const groupRows = rows.filter(row => row.status === option.value)
    return {
      key: option.value,
      label: option.label,
      rows: groupRows,
      aggregates: [
        {label: 'Estimate', value: formatDuration(groupRows.reduce((sum, row) => sum + row.estimate, 0), {locale: 'en-US'})},
        {label: 'Cost', value: formatCurrency(groupRows.reduce((sum, row) => sum + row.cost, 0), {locale: 'en-US', currency: 'EUR'})},
      ],
    }
  }).filter(group => group.rows.length > 0)
}

type ListProps = Partial<ComponentProps<typeof RowList<ServiceRequest>>>

function List(props: ListProps) {
  return (
    <RowList<ServiceRequest>
      aria-label="Service requests"
      rows={FIRST_ROWS}
      getRowId={getServiceRequestId}
      renderRow={request => <RequestRow request={request} />}
      {...props}
    />
  )
}

function SelectableList(props: ListProps) {
  const [selection, setSelection] = useState<string[]>(['SR-2002', 'SR-2005'])
  return (
    <div className="flex flex-col gap-3">
      <p className="body-sm text-muted-foreground">{selection.length} selected. Shift+click selects a range; Space toggles the focused row.</p>
      <List selection={selection} onSelectionChange={setSelection} {...props} />
    </div>
  )
}

export const Default: Story = {
  render: () => <List />,
}

export const Selection: Story = {
  render: () => <SelectableList />,
}

// One level of grouping: header with count and sums, collapsible (R-10).
export const Grouped: Story = {
  render: () => <List groups={groupByStatus(FIRST_ROWS)} />,
}

export const GroupedCollapsed: Story = {
  render: () => <List groups={groupByStatus(FIRST_ROWS)} collapsedGroups={['planned', 'done']} />,
}

export const GroupedSelection: Story = {
  render: () => <SelectableList groups={groupByStatus(FIRST_ROWS)} />,
}

// One direct action on hover or focus and a menu; a right click opens the same actions.
export const RowActions: Story = {
  render: () => <List rowActions={requestRowActions} onRowOpen={() => {}} />,
}

export const Loading: Story = {
  render: () => <List rows={[]} loading />,
}

// The rows stay and stay operable; a thin line at the top edge of the frame says that the list reloads.
export const LoadingMore: Story = {
  render: () => <List loading />,
}

export const Error: Story = {
  render: () => <List error={{title: 'The requests could not be loaded', description: 'The service did not answer.', onRetry: () => {}}} />,
}

export const Empty: Story = {
  render: () => <List rows={[]} />,
}

export const Compact: Story = {
  render: () => (
    <div data-density="compact">
      <SelectableList groups={groupByStatus(FIRST_ROWS)} rowActions={requestRowActions} />
    </div>
  ),
}

// With `maxHeight` only the rows in view are in the DOM.
export const Virtualised: Story = {
  render: () => <List rows={MANY_ROWS} maxHeight={480} rowActions={requestRowActions} />,
}

export const VirtualisedGrouped: Story = {
  render: () => <SelectableList groups={groupByStatus(MANY_ROWS)} maxHeight={480} />,
}

export const GermanLocale: Story = {
  render: () => (
    <UiI18nProvider {...de}>
      <SelectableList groups={groupByStatus(FIRST_ROWS)} rowActions={requestRowActions} />
    </UiI18nProvider>
  ),
}

// The header of a group takes its own label and actions: one marked primary as a button, the rest in a menu.
export const GroupLabelAndActions: Story = {
  render: () => (
    <List
      groups={groupByStatus(FIRST_ROWS)}
      groupLabel={({key, rows}) => `${STATUS_OPTIONS.find(option => option.value === key)?.label ?? key}, ${rows.filter(row => row.owner === null).length} unassigned`}
      groupActions={group => requestGroupActions(group.key)}
    />
  ),
}

// `maxHeight="fill"`: the list takes the height of its parent, here a box of 360 px, and scrolls inside it.
export const FillsItsParent: Story = {
  render: () => (
    <div className="h-[360px]">
      <List rows={MANY_ROWS} maxHeight="fill" />
    </div>
  ),
}

// A group says more than its label: a muted description after the count and a passive summary before the sums.
export const GroupDescriptionAndSummary: Story = {
  render: () => (
    <List
      groups={groupByStatus(FIRST_ROWS)}
      groupDescription={({key}) => (key === 'waiting' ? 'Waiting for an answer of the requester' : key === 'done' ? 'Closed in the last 30 days' : undefined)}
      groupSummary={({rows}) => {
        const urgent = rows.filter(row => row.priority === 'urgent').length
        return urgent > 0 ? (
          <Badge compact tone="warning">
            {urgent} urgent
          </Badge>
        ) : null
      }}
      groupActions={group => requestGroupActions(group.key)}
    />
  ),
}
