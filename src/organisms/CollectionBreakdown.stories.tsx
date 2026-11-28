// The breakdown of a collection by one field. All stories share the invented
// service requests of collection-story-data.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {CollectionBreakdown} from './CollectionBreakdown'
import {serviceRequests, StoryCollection, type StoryCollectionOptions} from './collection-story-data'

const meta: Meta<typeof CollectionBreakdown> = {
  title: '04 Organisms/CollectionBreakdown',
  component: CollectionBreakdown,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

function Breakdown({field, counts, ...options}: StoryCollectionOptions & {field: string; counts?: Record<string, number>}) {
  return (
    <StoryCollection {...options}>
      <div className="w-72">
        <CollectionBreakdown field={field} counts={counts} />
      </div>
    </StoryCollection>
  )
}

/** A choice field: the options in the order of their definition, with their tones. */
export const ByStatus: Story = {
  render: () => <Breakdown field="status" />,
}

/** A person field: the most frequent value first, rows without a value last. */
export const ByOwner: Story = {
  render: () => <Breakdown field="owner" />,
}

export const ByBillable: Story = {
  render: () => <Breakdown field="billable" />,
}

/**
 * A value that is part of the filter is pressed; a click removes it again. The breakdown counts without the filter
 * on its own field, so the other values stay listed with their counts.
 */
export const WithActiveValues: Story = {
  render: () => <Breakdown field="priority" initialState={{filters: [{field: 'priority', operator: 'in', values: ['high', 'urgent']}]}} />,
}

/** A filter on another field narrows the counts; the filter on the field itself does not. */
export const NarrowedByAnotherFilter: Story = {
  render: () => (
    <Breakdown
      field="status"
      initialState={{
        filters: [
          {field: 'status', operator: 'in', values: ['waiting']},
          {field: 'priority', operator: 'in', values: ['urgent']},
        ],
      }}
    />
  ),
}

/** Server mode: the loaded rows are one page, so the app hands in the counts of the whole result. */
export const ServerCounts: Story = {
  render: () => (
    <Breakdown
      field="status"
      mode="server"
      rows={serviceRequests.slice(0, 25)}
      total={1284}
      counts={{new: 412, planned: 208, active: 371, waiting: 96, done: 185, '': 12}}
      initialState={{filters: [{field: 'status', operator: 'in', values: ['active']}]}}
    />
  ),
}
