// The view bar of a list page. All stories share the invented service
// requests of collection-story-data.

import {useState} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {userEvent, within} from 'storybook/test'
import {serviceRequestUserViews, serviceRequestViews, StoryCollection, type StoryCollectionOptions} from '../organisms/collection-story-data'
import {ViewTabs} from './ViewTabs'

const meta: Meta<typeof ViewTabs> = {
  title: '05 Molecules/ViewTabs',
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

/** With `viewCounts` the collection counts the rows of every view; the number is part of the name of its tab. */
export const WithCounts: Story = {
  render: () => <Bar initialView="open" viewCounts />,
}

/** A view keeps its number while the state deviates from it: the number says what the saved view shows. */
export const WithCountsDirty: Story = {
  render: () => <Bar initialView="open" viewCounts initialState={{search: 'printer'}} initialUserViews={serviceRequestUserViews} />,
}

/** In server mode the app passes the numbers by view id; a view without one shows none. */
export const CountsFromTheServer: Story = {
  render: () => <Bar mode="server" total={1240} viewCounts={{all: 1240, open: 318, 'due-this-week': 1}} />,
}

/** The bar follows the density of the state of the collection: the view "Billable" is compact. */
export const Compact: Story = {
  render: () => <Bar initialView="billable" viewCounts />,
}

/** The tabs that do not fit keep their numbers in the menu. */
export const OverflowWithCounts: Story = {
  render: () => <Bar width={420} initialView="due-this-week" viewCounts initialUserViews={serviceRequestUserViews} />,
  play: async ({canvasElement}) => {
    await userEvent.click(within(canvasElement).getByRole('button', {name: 'More'}))
  },
}

/** The views with a default the user chose; "Default view" in the menu of the active tab moves it. */
function WithUserDefault() {
  const [userDefaultView, setUserDefaultView] = useState<string | null>('open')
  return <Bar initialView="open" userDefaultView={userDefaultView} onUserDefaultViewChange={setUserDefaultView} />
}

/** With a place to store the user's default view, the active tab of every view opens a menu with "Default view", checked on the default. */
export const DefaultViewOfTheUser: Story = {
  render: () => <WithUserDefault />,
  play: async ({canvasElement}) => {
    await userEvent.click(within(canvasElement).getByRole('tab', {name: 'Open'}))
  },
}
