// The loading state of a list page before its collection exists, as the
// `loading.tsx` of a route shows it. Every story stands in an area with the
// height of the viewport, like the main area of the app frame.

import type {Decorator, Meta, StoryObj} from '@storybook/react-vite'
import {ListPageSkeleton} from './ListPageSkeleton'

/** An area with a definite height that scrolls, as the main area of `AppShell` is. */
const inMainArea: Decorator = Story => (
  <div className="h-svh overflow-auto">
    <Story />
  </div>
)

const meta: Meta<typeof ListPageSkeleton> = {
  title: '07 Templates/ListPageSkeleton',
  component: ListPageSkeleton,
  parameters: {layout: 'fullscreen'},
  decorators: [inMainArea],
  args: {title: 'Service requests', description: 'Everything the service desk works on'},
}
export default meta

type Story = StoryObj<typeof meta>

export const Table: Story = {}

export const WithViewTabs: Story = {
  args: {views: 4},
}

export const List: Story = {
  args: {viewType: 'list', views: 3},
}

export const Tiles: Story = {
  args: {viewType: 'tiles', filters: 1},
}

// A flow, e.g. the tags of a tag cloud.
export const Flow: Story = {
  args: {title: 'Tags', description: undefined, viewType: 'flow', filters: 0, footer: false},
}

export const Compact: Story = {
  args: {density: 'compact', views: 3, rows: 12},
}

// The page grows with its placeholders instead of filling its container.
export const GrowsWithContent: Story = {
  args: {layout: 'flow', rows: 4},
}
