// The shortcut overview in the app frame: `?` opens it over the page in
// front, and it lists the keys of that page type, the app's own actions with
// a shortcut and the keys of the whole app, in the notation of the platform.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect, userEvent, within} from 'storybook/test'
import {de} from '../i18n/de'
import {UiI18nProvider} from '../i18n/context'
import {requestBulkActions, requestRowActions} from '../internal/record-list/story-parts'
import type {Action} from '../lib/actions'
import {AppShell} from '../templates/AppShell'
import {ListDetailPage} from '../templates/ListDetailPage'
import {Download, House, Inbox, Plus} from '../particles/icons'
import {AppSidebar} from './AppSidebar'
import {CollectionTable} from './CollectionTable'
import {serviceRequestFields, serviceRequests, useStoryCollection, type ServiceRequest} from './collection-story-data'
import {DetailPanel} from './DetailPanel'
import {ShortcutOverview} from './ShortcutOverview'

const meta: Meta<typeof ShortcutOverview> = {
  title: '06 Organisms/ShortcutOverview',
  component: ShortcutOverview,
  parameters: {layout: 'fullscreen'},
}
export default meta

type Story = StoryObj<typeof meta>

const ROWS = serviceRequests.slice(0, 8)

const PAGE_ACTIONS: Action[] = [{id: 'create', label: 'New request', icon: Plus, create: true, run: () => {}}]

function RequestsApp() {
  const collection = useStoryCollection({rows: ROWS})
  return (
    <AppShell
      sidebar={
        <AppSidebar
          groups={[{items: [{label: 'Home', href: '/', icon: <House className="size-4" />}, {label: 'Service requests', href: '/requests', icon: <Inbox className="size-4" />}]}]}
          currentPath="/requests"
        />
      }
    >
      <ListDetailPage<ServiceRequest>
        title="Service requests"
        actions={PAGE_ACTIONS}
        collection={collection}
        content={{table: <CollectionTable<ServiceRequest> aria-label="Service requests" pinned={['id', 'title']} />}}
        toolbarActions={[{id: 'export', label: 'Export', icon: Download, shortcut: 'shift+e', run: () => {}}]}
        rowActions={requestRowActions}
        bulkActions={requestBulkActions}
        defaultOpenId={ROWS[0]?.id}
        fullHref={request => `/requests/${request.id}`}
        detail={request => (
          <DetailPanel<ServiceRequest, Record<string, unknown>, Record<string, unknown>>
            title={request.title}
            identifier={request.id}
            fields={serviceRequestFields}
            record={request}
            entries={['status', 'priority', 'owner']}
            actions={[{id: 'assign', label: 'Assign to me', shortcut: 'a', run: () => {}}]}
          />
        )}
      />
    </AppShell>
  )
}

const openOverview = async () => {
  await userEvent.keyboard('?')
  return within(document.body).findByRole('dialog')
}

/** Over a list with an open entry: the keys of the list and the detail, the page's and the panel's actions, the general keys. */
export const OverAList: Story = {
  render: () => <RequestsApp />,
  play: async () => {
    const dialog = await openOverview()
    await expect(within(dialog).getByRole('region', {name: 'This page'})).toBeVisible()
  },
}

/** With the German labels of the language pack. */
export const German: Story = {
  render: () => (
    <UiI18nProvider {...de}>
      <RequestsApp />
    </UiI18nProvider>
  ),
  play: async () => {
    const dialog = await openOverview()
    await expect(within(dialog).getByRole('region', {name: 'Diese Seite'})).toBeVisible()
  },
}
