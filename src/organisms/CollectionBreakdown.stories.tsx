// The breakdown of a collection by one field. All stories share the invented
// service requests of collection-story-data.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {defineFields} from '../lib/fields'
import {CollectionBreakdown} from './CollectionBreakdown'
import {ViewTabs} from '../molecules/ViewTabs'
import {serviceRequestFields, serviceRequests, StoryCollection, type ServiceRequest, type StoryCollectionOptions} from './collection-story-data'

const meta: Meta<typeof CollectionBreakdown> = {
  title: '06 Organisms/CollectionBreakdown',
  component: CollectionBreakdown,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

function Breakdown({field, counts, ...options}: StoryCollectionOptions & {field: string; counts?: Record<string, number>}) {
  return (
    <StoryCollection {...options}>
      <div className="w-72">
        <CollectionBreakdown field={field} counts={counts} />
      </div>
    </StoryCollection>
  )
}

/** A choice field: the options in the order of their definition, with their tones. */
export const ByStatus: Story = {
  render: () => <Breakdown field="status" />,
}

/** A person field: the most frequent value first, rows without a value last. */
export const ByOwner: Story = {
  render: () => <Breakdown field="owner" />,
}

export const ByBillable: Story = {
  render: () => <Breakdown field="billable" />,
}

/**
 * A value that is part of the filter is pressed; a click removes it again. The breakdown counts without the filter
 * on its own field, so the other values stay listed with their counts.
 */
export const WithActiveValues: Story = {
  render: () => <Breakdown field="priority" initialState={{filters: [{field: 'priority', operator: 'in', values: ['high', 'urgent']}]}} />,
}

/** A filter on another field narrows the counts; the filter on the field itself does not. */
export const NarrowedByAnotherFilter: Story = {
  render: () => (
    <Breakdown
      field="status"
      initialState={{
        filters: [
          {field: 'status', operator: 'in', values: ['waiting']},
          {field: 'priority', operator: 'in', values: ['urgent']},
        ],
      }}
    />
  ),
}

/** Server mode: the loaded rows are one page, so the app hands in the counts of the whole result. */
export const ServerCounts: Story = {
  render: () => (
    <Breakdown
      field="status"
      mode="server"
      rows={serviceRequests.slice(0, 25)}
      total={1284}
      counts={{new: 412, planned: 208, active: 371, waiting: 96, done: 185, '': 12}}
      initialState={{filters: [{field: 'status', operator: 'in', values: ['active']}]}}
    />
  ),
}

const labelFields = defineFields<ServiceRequest>([
  {
    id: 'labels',
    label: 'Labels',
    type: 'multiSelect',
    groupable: true,
    // The server answers only "contains all": a click adds a label the requests must all carry.
    operators: ['all'],
    value: request => [request.priority === 'urgent' ? 'urgent' : 'routine', ...(request.billable ? ['billable'] : [])],
    options: [
      {value: 'urgent', label: 'Urgent', tone: 'destructive'},
      {value: 'routine', label: 'Routine'},
      {value: 'billable', label: 'Billable', tone: 'success'},
    ],
  },
])

/** A field whose filter offers only "contains all": the breakdown toggles its values with that operator. */
export const ContainsAll: Story = {
  render: () => <Breakdown field="labels" fields={labelFields} views={[]} initialState={{filters: [{field: 'labels', operator: 'all', values: ['billable']}]}} />,
}

/** The fields of a page about the requests of some labels: the label filter is what the page is about. */
const pageFields = [...serviceRequestFields, {...labelFields[0]!, operators: undefined, filterScope: 'page' as const}]

/**
 * The labels are the subject of the page (`filterScope: 'page'`): choosing them does not mark the view as changed,
 * and they stay while the user switches views. Any other change still marks it.
 */
export const SubjectOfThePage: Story = {
  render: () => (
    <StoryCollection fields={pageFields} initialState={{filters: [{field: 'labels', operator: 'in', values: ['urgent']}]}}>
      <div className="flex flex-col gap-4">
        <ViewTabs />
        <div className="w-72">
          <CollectionBreakdown field="labels" />
        </div>
      </div>
    </StoryCollection>
  ),
}
