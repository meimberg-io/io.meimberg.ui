import type {Meta, StoryObj} from '@storybook/react-vite'
import {Breadcrumbs} from './Breadcrumbs'

const meta: Meta<typeof Breadcrumbs> = {
  title: '05 Molecules/Breadcrumbs',
  component: Breadcrumbs,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

export const RootOnly: Story = {
  render: () => <Breadcrumbs rootLabel="Home" items={[]} />,
}

export const TwoLevels: Story = {
  render: () => (
    <Breadcrumbs rootLabel="Home" items={[{label: 'Settings', href: '/settings'}, {label: 'Team'}]} />
  ),
}

export const WithoutRoot: Story = {
  render: () => (
    <Breadcrumbs items={[{label: 'Projects', href: '/projects'}, {label: 'Q3 Roadmap'}]} />
  ),
}

/**
 * Below `md` the trail is a back link to the parent and the current page;
 * switch the Storybook viewport to see it.
 */
export const ThreeLevels: Story = {
  render: () => (
    <Breadcrumbs
      rootLabel="Home"
      items={[{label: 'Projects', href: '/projects'}, {label: 'Website relaunch', href: '/projects/7'}, {label: 'Tasks'}]}
    />
  ),
}

/** In a top bar: in the narrow form a long label ends with an ellipsis instead of wrapping. */
export const InTopBar: Story = {
  name: 'In a top bar',
  render: () => (
    <div className="flex h-14 items-center gap-3 rounded-md border border-border bg-surface-1 px-4">
      <Breadcrumbs
        rootLabel="Home"
        items={[
          {label: 'Projects', href: '/projects'},
          {label: 'Website relaunch', href: '/projects/7'},
          {label: 'Tasks and milestones of the second quarter'},
        ]}
      />
    </div>
  ),
}
