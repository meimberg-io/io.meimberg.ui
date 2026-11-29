// The side panel of a list page with a breakdown of the invented service
// requests of collection-story-data.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {CollectionBreakdown} from './CollectionBreakdown'
import {StoryCollection} from './collection-story-data'
import {ListAside} from './ListAside'

const meta: Meta<typeof ListAside> = {
  title: '06 Organisms/ListAside',
  component: ListAside,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

/** Resting state: the panel is closed and shows only its toggle (R-21). */
export const Closed: Story = {
  render: () => (
    <StoryCollection>
      <div className="flex justify-end">
        <ListAside title="By status">
          <CollectionBreakdown field="status" />
        </ListAside>
      </div>
    </StoryCollection>
  ),
}

export const Open: Story = {
  render: () => (
    <StoryCollection>
      <div className="flex justify-end">
        <ListAside title="By status" defaultOpen>
          <CollectionBreakdown field="status" />
        </ListAside>
      </div>
    </StoryCollection>
  ),
}

/** Inside a collection the panel follows the density of its state. */
export const Compact: Story = {
  render: () => (
    <StoryCollection initialState={{density: 'compact'}}>
      <div className="flex justify-end">
        <ListAside title="By status" defaultOpen>
          <CollectionBreakdown field="status" />
        </ListAside>
      </div>
    </StoryCollection>
  ),
}
