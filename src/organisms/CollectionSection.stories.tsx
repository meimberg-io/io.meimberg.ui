// A collection inside another page (R-20): a section with heading, an
// optional toolbar, one content component and a footer. The stories use the
// invented service requests as the linked records of a page.

import type {ComponentProps} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {RequestRow, requestRowActions} from '../internal/record-list/story-parts'
import type {Action} from '../lib/actions'
import {Link2, Plus} from '../particles/icons'
import {CollectionList} from './CollectionList'
import {CollectionSection} from './CollectionSection'
import {CollectionTable} from './CollectionTable'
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
