// The filter row below the toolbar. All stories share the invented service
// requests of collection-story-data.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {userEvent, within} from 'storybook/test'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import type {CollectionState} from '../lib/collection'
import {StoryCollection, type StoryCollectionOptions} from '../organisms/collection-story-data'
import {FilterRow} from './FilterRow'

const meta: Meta<typeof FilterRow> = {
  title: '05 Molecules/FilterRow',
  component: FilterRow,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const FILTERS: CollectionState['filters'] = [
  {field: 'status', operator: 'in', values: ['new', 'active']},
  {field: 'owner', operator: 'notIn', values: ['p-03']},
  {field: 'due', operator: 'between', values: ['@thisWeek']},
  {field: 'cost', operator: 'between', values: ['250', '1200']},
  {field: 'estimate', operator: 'gte', values: ['90']},
  {field: 'billable', operator: 'is', values: ['true']},
  {field: 'title', operator: 'contains', values: ['printer']},
]

function Row(options: StoryCollectionOptions) {
  return (
    <StoryCollection {...options}>
      <div className="min-h-[96px]">
        <FilterRow />
      </div>
    </StoryCollection>
  )
}

/** Nothing is set: the row renders nothing (resting state, R-21). */
export const Empty: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <p className="body-sm text-muted-foreground">Without a filter, a sorting and a search term the filter row renders nothing.</p>
      <Row />
    </div>
  ),
}

/** One chip per condition, in words. */
export const WithFilters: Story = {
  render: () => <Row initialState={{filters: FILTERS}} />,
}

/** The active sorting and the search term have a chip of their own (R-09). */
export const WithSortAndSearch: Story = {
  render: () => (
    <Row
      initialView="open"
      initialState={{
        sort: [
          {field: 'due', direction: 'asc'},
          {field: 'cost', direction: 'desc'},
        ],
        search: 'printer',
      }}
    />
  ),
}

/** The text of a chip reopens the editor of its condition. */
export const EditorOpen: Story = {
  render: () => (
    <StoryCollection initialView="open">
      <div className="min-h-[360px]">
        <FilterRow />
      </div>
    </StoryCollection>
  ),
  play: async ({canvasElement}) => {
    await userEvent.click(within(canvasElement).getByRole('button', {name: /^Status is one of/}))
  },
}

export const German: Story = {
  render: () => (
    <UiI18nProvider {...de}>
      <Row initialState={{filters: FILTERS, sort: [{field: 'due', direction: 'desc'}], search: 'drucker'}} />
    </UiI18nProvider>
  ),
}

/** In the compact density of the collection the chips stand closer together. */
export const Compact: Story = {
  render: () => <Row initialState={{filters: FILTERS, density: 'compact'}} />,
}
