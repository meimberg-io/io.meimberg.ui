// A collection inside another page (R-20): a section with heading, an
// optional toolbar, one content component and a footer. The stories use the
// invented service requests as the linked records of a page.

import type {ComponentProps} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {EditableRequestRow, RequestRow, RequestTile, requestBulkActions, requestRowActions, useEditableRequests} from '../internal/record-list/story-parts'
import type {Action} from '../lib/actions'
import {LayoutGrid, Link2, List, Plus} from '../particles/icons'
import {CollectionList} from './CollectionList'
import {CollectionSection} from './CollectionSection'
import {CollectionTable} from './CollectionTable'
import {CollectionTiles} from './CollectionTiles'
import {serviceRequests, useStoryCollection, type ServiceRequest, type StoryCollectionOptions} from './collection-story-data'

const meta: Meta<typeof CollectionSection> = {
  title: '04 Organisms/CollectionSection',
  component: CollectionSection,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const ROWS = serviceRequests.slice(0, 8)
const COLUMNS = ['id', 'title', 'status', 'owner', 'estimate', 'cost']

const ACTIONS: Action[] = [
  {id: 'add', label: 'Add request', icon: Plus, run: () => {}},
  {id: 'link', label: 'Link existing', icon: Link2, run: () => {}},
  {id: 'export', label: 'Export', run: () => {}},
]

interface SectionProps extends Partial<ComponentProps<typeof CollectionSection<ServiceRequest>>> {
  start?: StoryCollectionOptions
}

function Section({start, children, ...props}: SectionProps) {
  const collection = useStoryCollection({rows: ROWS, views: [], initialUserViews: null, defaults: {columns: COLUMNS}, ...start})
  return (
    <CollectionSection<ServiceRequest> title="Requests of this site" collection={collection} {...props}>
      {children ?? <CollectionTable<ServiceRequest> aria-label="Requests" rowActions={requestRowActions} />}
    </CollectionSection>
  )
}

// No toolbar: the section shows the rows, count and sums.
export const Default: Story = {
  render: () => <Section description="Service requests that name this site." actions={ACTIONS.slice(0, 1)} />,
}

// A toolbar only when the rows have to be filtered.
export const WithToolbar: Story = {
  render: () => <Section actions={ACTIONS} toolbar start={{rows: serviceRequests.slice(0, 20)}} />,
}

export const WithFilterSet: Story = {
  render: () => (
    <Section
      toolbar={{searchPlaceholder: 'Search requests'}}
      start={{rows: serviceRequests.slice(0, 20), initialState: {filters: [{field: 'status', operator: 'in', values: ['active', 'waiting']}]}}}
    />
  ),
}

export const AsRowList: Story = {
  render: () => (
    <Section headingLevel={3} actions={ACTIONS.slice(0, 2)}>
      <CollectionList<ServiceRequest> aria-label="Requests" renderRow={request => <RequestRow request={request} />} rowActions={requestRowActions} />
    </Section>
  ),
}

export const WithoutFooter: Story = {
  render: () => <Section footer={false} />,
}

export const Empty: Story = {
  render: () => <Section start={{rows: []}} actions={ACTIONS.slice(0, 1)} />,
}

export const Loading: Story = {
  render: () => <Section start={{rows: [], loading: true}} />,
}

export const Compact: Story = {
  render: () => <Section toolbar start={{defaults: {columns: COLUMNS, density: 'compact'}}} />,
}

const ICON_ACTIONS: Action[] = [
  {id: 'all', label: 'Show all', href: '#requests', link: true},
  {id: 'link', label: 'Link existing', icon: Link2, iconOnly: true, run: () => {}},
  {id: 'add', label: 'Add request', icon: Plus, iconOnly: true, shortcut: 'n', run: () => {}},
  {id: 'export', label: 'Export', run: () => {}},
]

/**
 * Framed (gaps 57 and 65): heading, line under it, actions and rows in one card, the rows running to its edges.
 * Two actions stand as icon buttons named by their label, which shows as a tooltip; "Show all" reads as a link.
 */
export const FramedWithIconActions: Story = {
  render: () => (
    <Section framed description="Service requests that name this site." actions={ICON_ACTIONS.slice(1)}>
      <CollectionList<ServiceRequest> aria-label="Requests" renderRow={request => <RequestRow request={request} />} rowActions={requestRowActions} />
    </Section>
  ),
}

/** Gap 81: in a narrow framed section the link stays at the top right; only title and description break beside it. */
export const FramedNarrowWithLink: Story = {
  name: 'Framed, narrow, with a link',
  render: () => (
    <div className="w-[320px]">
      <Section framed description="Service requests that name this site, newest first." actions={ICON_ACTIONS.filter(action => action.link)}>
        <CollectionList<ServiceRequest> aria-label="Requests" renderRow={request => <RequestRow request={request} />} />
      </Section>
    </div>
  ),
}

export const FramedWithLinkAndTable: Story = {
  render: () => <Section framed headingLevel={3} description="The last eight requests." actions={ICON_ACTIONS.slice(0, 2)} />,
}

export const FramedWithToolbarAndFooter: Story = {
  render: () => (
    <Section framed toolbar actions={ICON_ACTIONS.slice(1, 3)} start={{rows: serviceRequests.slice(0, 20)}}>
      <CollectionList<ServiceRequest> aria-label="Requests" renderRow={request => <RequestRow request={request} />} />
    </Section>
  ),
}

export const FramedTiles: Story = {
  render: () => (
    <Section framed actions={ICON_ACTIONS.slice(2, 3)} start={{rows: serviceRequests.slice(0, 6), viewTypes: ['tiles']}} footer={false}>
      <CollectionTiles<ServiceRequest> aria-label="Requests" minTileWidth="16rem" renderTile={request => <RequestTile request={request} />} />
    </Section>
  ),
}

function EditableSection() {
  const {rows, rowForm} = useEditableRequests(ROWS.slice(0, 5))
  return (
    <Section framed actions={ICON_ACTIONS.slice(2, 3)} start={{rows}} footer={false}>
      <CollectionList<ServiceRequest> aria-label="Requests" renderRow={request => <EditableRequestRow request={request} />} rowForm={rowForm} />
    </Section>
  )
}

/** A framed section whose rows edit their status, priority and estimate in place (gap 63). */
export const FramedWithEditableRows: Story = {
  render: () => <EditableSection />,
}

// With bulk actions the rows offer selection, and the bulk action bar stands under them while some are selected.
export const BulkActions: Story = {
  render: () => <Section toolbar bulkActions={requestBulkActions} start={{initialSelection: ['SR-2002', 'SR-2004']}} />,
}

// The same bulk action bar inside the card of a framed section.
export const FramedBulkActions: Story = {
  render: () => <Section framed bulkActions={requestBulkActions} start={{initialSelection: ['SR-2003']}} />,
}

// One content per view type, as on a list page: the display menu of the toolbar switches between tiles and rows.
export const ContentPerViewType: Story = {
  render: () => (
    <Section
      toolbar
      start={{viewTypes: ['tiles', 'list']}}
      viewTypes={[
        {key: 'tiles', label: 'Tiles', icon: LayoutGrid},
        {key: 'list', label: 'List', icon: List},
      ]}
      bulkActions={requestBulkActions}
      content={{
        tiles: <CollectionTiles<ServiceRequest> aria-label="Requests" minTileWidth="14rem" renderTile={request => <RequestTile request={request} />} />,
        list: <CollectionList<ServiceRequest> aria-label="Requests" renderRow={request => <RequestRow request={request} />} />,
      }}
    />
  ),
}
