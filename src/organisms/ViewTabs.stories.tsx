// The view bar of a list page. All stories share the invented service
// requests of collection-story-data.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {userEvent, within} from 'storybook/test'
import {serviceRequestUserViews, serviceRequestViews, StoryCollection, type StoryCollectionOptions} from './collection-story-data'
import {ViewTabs} from './ViewTabs'

const meta: Meta<typeof ViewTabs> = {
  title: '04 Organisms/ViewTabs',
  component: ViewTabs,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

function Bar({width, ...options}: StoryCollectionOptions & {width?: number}) {
  return (
    <StoryCollection {...options}>
      <div style={width === undefined ? undefined : {width}}>
        <ViewTabs />
      </div>
    </StoryCollection>
  )
}

/** One view and an unchanged state: the bar renders nothing (resting state, R-21). */
export const SingleView: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <p className="body-sm text-muted-foreground">With a single view and an unchanged state the view bar renders nothing.</p>
      <Bar views={serviceRequestViews.slice(0, 1)} />
    </div>
  ),
}

export const SeveralViews: Story = {
  render: () => <Bar initialView="open" />,
}

/** The state deviates from a shipped view: the tab is marked, "Reset" and "Save as…" are offered. */
export const Dirty: Story = {
  render: () => <Bar initialView="open" initialState={{search: 'printer'}} />,
}

/** A view of the user that was changed can be saved in place. */
export const DirtyUserView: Story = {
  render: () => <Bar initialView="view-urgent" initialUserViews={serviceRequestUserViews} initialState={{density: 'compact'}} />,
}

/** Without a place to save views only "Reset" is offered. */
export const DirtyWithoutSaving: Story = {
  render: () => <Bar initialView="open" initialUserViews={null} initialState={{search: 'printer'}} />,
}

/** The active tab of a view of the user opens its menu. */
export const UserViewWithMenu: Story = {
  render: () => <Bar initialView="view-urgent" initialUserViews={serviceRequestUserViews} />,
  play: async ({canvasElement}) => {
    await userEvent.click(within(canvasElement).getByRole('tab', {name: 'Urgent and high'}))
  },
}

/** Deleting a view asks first; the view cannot be brought back. */
export const DeleteQuestion: Story = {
  render: () => <Bar initialView="view-urgent" initialUserViews={serviceRequestUserViews} />,
  play: async ({canvasElement}) => {
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(within(canvasElement).getByRole('tab', {name: 'Urgent and high'}))
    await userEvent.click(await body.findByRole('menuitem', {name: 'Delete'}))
    // The question opens once the menu has closed.
    await body.findByRole('alertdialog', undefined, {timeout: 5000})
  },
}

export const SaveAsForm: Story = {
  render: () => <Bar initialView="open" initialState={{search: 'printer'}} />,
  play: async ({canvasElement}) => {
    await userEvent.click(within(canvasElement).getByRole('button', {name: 'Save as…'}))
  },
}

/** Tabs that do not fit move into the "More" menu; the active tab stays visible. */
export const Overflow: Story = {
  render: () => <Bar width={360} initialView="billable" initialUserViews={serviceRequestUserViews} />,
}
