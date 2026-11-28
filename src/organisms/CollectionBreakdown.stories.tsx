// The breakdown of a collection by one field. All stories share the invented
// service requests of collection-story-data.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {CollectionBreakdown} from './CollectionBreakdown'
import {StoryCollection, type StoryCollectionOptions} from './collection-story-data'

const meta: Meta<typeof CollectionBreakdown> = {
  title: '04 Organisms/CollectionBreakdown',
  component: CollectionBreakdown,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

function Breakdown({field, ...options}: StoryCollectionOptions & {field: string}) {
  return (
    <StoryCollection {...options}>
      <div className="w-72">
        <CollectionBreakdown field={field} />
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

/** A value that is part of the filter is pressed; a click removes it again. */
export const WithActiveValues: Story = {
  render: () => <Breakdown field="priority" initialState={{filters: [{field: 'priority', operator: 'in', values: ['high', 'urgent']}]}} />,
}
