// The cards of an overview page on the invented service requests: every
// dashlet has the same head, body, loading and empty state, whatever it shows.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {requestRow, requestRowActions} from '../internal/record-list/story-parts'
import {Grid} from '../layout/Grid'
import {Inbox, ListPlus, PenLine, Plus, RefreshCw, Sparkles} from '../particles/icons'
import {KpiTile} from '../molecules/KpiTile'
import {Dashlet} from './Dashlet'
import {RowList} from './RowList'
import {getServiceRequestId, serviceRequests} from './collection-story-data'

const meta: Meta<typeof Dashlet> = {
  title: '06 Organisms/Dashlet',
  component: Dashlet,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof Dashlet>

/** One dashlet stands in a column of an overview, not across the whole page. */
const inColumn: Story['decorators'] = [
  Story => (
    <div className="max-w-[720px]">
      <Story />
    </div>
  ),
]

const DUE = serviceRequests.slice(0, 5)

/**
 * A list in a flush body runs to the card's edges. The head holds title, count, description, the actions as data and
 * "Show all" as a link of its own.
 */
export const WithRows: Story = {
  name: 'With rows',
  decorators: inColumn,
  render: () => (
    <Dashlet
      title="Due today"
      count={DUE.length}
      description="Requests of your team"
      allHref="#requests"
      actions={[{id: 'new', label: 'New request', icon: Plus, iconOnly: true, run: () => {}}]}
      flush
    >
      <RowList aria-label="Due today" rows={DUE} getRowId={getServiceRequestId} renderRow={requestRow} rowActions={requestRowActions} />
    </Dashlet>
  ),
}

/** Facts about the dashlet stand under the title as entries of a meta row; actions beyond two move into the menu. */
export const MetaAndActions: Story = {
  name: 'Meta and actions',
  decorators: inColumn,
  render: () => (
    <Dashlet
      title="Linked lists"
      meta={[
        {kind: 'text', text: 'Synced 5 min ago', icon: RefreshCw},
        {kind: 'badge', label: '2 failing', tone: 'destructive', dot: true},
      ]}
      actions={[
        {id: 'sync', label: 'Synchronise', icon: RefreshCw, run: () => {}},
        {id: 'link', label: 'Link a list', icon: ListPlus, run: () => {}},
        {id: 'settings', label: 'Settings', href: '#settings'},
      ]}
    >
      <p className="caption text-muted-foreground">Four lists of three tools.</p>
    </Dashlet>
  ),
}

/** In a narrow card, e.g. on a phone, the actions take the line under the title instead of squeezing it. */
export const NarrowHead: Story = {
  name: 'Narrow head',
  decorators: [
    Story => (
      <div className="w-[340px]">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <Dashlet
      title="Seed / Intake"
      actions={[
        {id: 'sharpen', label: 'Sharpen', icon: Sparkles, tone: 'ai', run: () => {}},
        {id: 'revise', label: 'Revise the text', icon: PenLine, tone: 'ai', run: () => {}},
      ]}
    >
      <p className="caption text-muted-foreground">The raw idea in a few words.</p>
    </Dashlet>
  ),
}

/** While the body loads it shows placeholder lines and the region is busy. */
export const Loading: Story = {
  decorators: inColumn,
  args: {title: 'Activity', loading: true},
}

/** In place of the body, the empty state of the dashlet with one way out. */
export const Empty: Story = {
  decorators: inColumn,
  args: {
    title: 'Inbox',
    count: 0,
    allHref: '#inbox',
    empty: {
      title: 'Nothing new',
      description: 'New mails of this area show here.',
      icon: Inbox,
      action: {id: 'compose', label: 'Write a mail', run: () => {}},
    },
  },
}

/** Dashlets in the grid of an overview page: each one sets its place with `className`. */
export const Overview: Story = {
  decorators: [
    Story => (
      <div className="w-[960px]">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <Grid columns={{base: 1, lg: 3}} gap="md">
      <Dashlet title="Due today" count={DUE.length} allHref="#requests" flush className="lg:col-span-2">
        <RowList aria-label="Due today" rows={DUE} getRowId={getServiceRequestId} renderRow={requestRow} />
      </Dashlet>
      <Dashlet title="Throughput" description="Closed in the last 14 days">
        <KpiTile label="Closed" value={38} sparklineValues={[2, 3, 1, 4, 3, 5, 2, 4, 3, 2, 5, 4, 3, 6]} tone="success" className="border-0 p-0 shadow-none" />
      </Dashlet>
      <Dashlet title="Backlog" empty={{title: 'No open requests', description: 'Everything is planned.'}} />
      <Dashlet title="Activity" loading className="lg:col-span-2" />
    </Grid>
  ),
}
