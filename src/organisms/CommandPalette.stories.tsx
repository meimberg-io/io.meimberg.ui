// The command palette in the app frame, over a list page of the invented
// service requests. The palette opens on Cmd+K or Ctrl+K; each story opens it
// with the key and shows one state: what it offers from the page, the records
// search, a failed search, the sub-actions of an action.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect, userEvent, within} from 'storybook/test'
import {de} from '../i18n/de'
import {UiI18nProvider} from '../i18n/context'
import {RequestRow, requestBulkActions, requestRowActions} from '../internal/record-list/story-parts'
import type {Action} from '../lib/actions'
import {AppShell} from '../templates/AppShell'
import {ListPage} from '../templates/ListPage'
import {CircleDot, Download, House, Inbox, Plus, Settings, Ticket} from '../particles/icons'
import {AppSidebar, type SidebarNavGroup} from './AppSidebar'
import {CollectionList} from './CollectionList'
import {CollectionTable} from './CollectionTable'
import {serviceRequests, STATUS_OPTIONS, useStoryCollection, type ServiceRequest} from './collection-story-data'
import {CommandPalette, type CommandPaletteProps, type CommandRecord, type CommandSearch} from './CommandPalette'

const meta: Meta<typeof CommandPalette> = {
  title: '04 Organisms/CommandPalette',
  component: CommandPalette,
  parameters: {layout: 'fullscreen'},
}
export default meta

type Story = StoryObj<typeof meta>

const ROWS = serviceRequests.slice(0, 12)

const NAVIGATION: SidebarNavGroup[] = [
  {
    label: 'Workspace',
    items: [
      {label: 'Home', href: '/', icon: <House className="size-4" />},
      {label: 'Service requests', href: '/requests', icon: <Inbox className="size-4" />},
    ],
  },
  {items: [{label: 'Settings', href: '/settings', icon: <Settings className="size-4" />}]},
]

const PAGE_ACTIONS: Action[] = [
  {id: 'create', label: 'New request', icon: Plus, create: true, run: () => {}},
  {
    id: 'status',
    label: 'Set status of all',
    icon: CircleDot,
    children: STATUS_OPTIONS.map(option => ({id: `status-${option.value}`, label: option.label, run: () => {}})),
  },
]

const recordOf = (request: ServiceRequest): CommandRecord => ({
  id: request.id,
  label: request.title,
  description: request.id,
  icon: <Ticket className="size-4" />,
  href: `/requests/${request.id}`,
})

const RECENT: CommandRecord[] = ROWS.slice(0, 2).map(recordOf)

/** Finds requests by title or number in the invented data, as an app's search endpoint would. */
const searchRequests: CommandSearch = async query => {
  const text = query.toLowerCase()
  return serviceRequests.filter(request => request.title.toLowerCase().includes(text) || request.id.toLowerCase().includes(text)).slice(0, 6).map(recordOf)
}

const failingSearch: CommandSearch = () => Promise.reject(new Error('The search service did not answer.'))

function RequestsApp(palette: Omit<CommandPaletteProps, 'open' | 'onOpenChange'>) {
  const collection = useStoryCollection({rows: ROWS, viewTypes: ['table', 'list']})
  return (
    <AppShell sidebar={<AppSidebar groups={NAVIGATION} currentPath="/requests" />} commandPalette={palette}>
      <ListPage<ServiceRequest>
        title="Service requests"
        actions={PAGE_ACTIONS}
        collection={collection}
        content={{
          table: <CollectionTable<ServiceRequest> aria-label="Service requests" pinned={['id', 'title']} />,
          list: <CollectionList<ServiceRequest> aria-label="Service requests" renderRow={request => <RequestRow request={request} />} />,
        }}
        toolbarActions={[{id: 'export', label: 'Export', icon: Download, shortcut: 'shift+e', run: () => {}}]}
        rowActions={requestRowActions}
        bulkActions={requestBulkActions}
        onRowOpen={() => {}}
      />
    </AppShell>
  )
}

const openPalette = async () => {
  await userEvent.keyboard('{Control>}k{/Control}')
  return within(document.body).findByRole('dialog')
}

/** Recent records, the actions of the page and the navigation of the sidebar. */
export const Open: Story = {
  render: () => <RequestsApp search={searchRequests} recent={RECENT} />,
  play: async () => {
    const dialog = await openPalette()
    await expect(within(dialog).getByRole('group', {name: 'Go to'})).toBeVisible()
  },
}

/** Typing filters the actions and navigation and asks the app's search for records. */
export const RecordsSearch: Story = {
  render: () => <RequestsApp search={searchRequests} recent={RECENT} />,
  play: async () => {
    const dialog = await openPalette()
    await userEvent.keyboard('print')
    await expect(await within(dialog).findByRole('group', {name: 'Records'})).toBeVisible()
  },
}

/** The search failed: the palette says so and offers to try again; actions and navigation stay. */
export const SearchFailed: Story = {
  render: () => <RequestsApp search={failingSearch} />,
  play: async () => {
    const dialog = await openPalette()
    await userEvent.keyboard('set')
    await expect(await within(dialog).findByRole('alert')).toBeVisible()
  },
}

/** An action with sub-actions opens them as a page of its own; Backspace in the empty field goes back. */
export const SubActions: Story = {
  render: () => <RequestsApp search={searchRequests} />,
  play: async () => {
    const dialog = await openPalette()
    await userEvent.click(within(dialog).getByRole('option', {name: /Set status of all/}))
    await expect(within(dialog).getByRole('group', {name: 'Set status of all'})).toBeVisible()
  },
}

/** With the German labels of the language pack. */
export const German: Story = {
  render: () => (
    <UiI18nProvider {...de}>
      <RequestsApp search={searchRequests} recent={RECENT} />
    </UiI18nProvider>
  ),
  play: async () => {
    const dialog = await openPalette()
    await expect(within(dialog).getByRole('group', {name: 'Gehe zu'})).toBeVisible()
  },
}
