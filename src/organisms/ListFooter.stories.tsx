// The footer of a list page. All stories share the invented service requests
// of collection-story-data.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {serviceRequests, StoryCollection, type StoryCollectionOptions} from './collection-story-data'
import {ListFooter, type ListFooterProps} from './ListFooter'

const meta: Meta<typeof ListFooter> = {
  title: '04 Organisms/ListFooter',
  component: ListFooter,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

function Footer({footer, ...options}: StoryCollectionOptions & {footer?: ListFooterProps}) {
  return (
    <StoryCollection {...options}>
      <ListFooter {...footer} />
    </StoryCollection>
  )
}

/** The number of rows and the sums of the fields that declare an aggregate. */
export const Default: Story = {
  render: () => <Footer />,
}

/** Filters reduce the rows: the count names both numbers, the sums follow the filter. */
export const Filtered: Story = {
  render: () => <Footer initialView="open" />,
}

export const Paged: Story = {
  render: () => <Footer initialPage={2} footer={{pageSize: 25}} />,
}

/** Server mode: the rows are one page, the count and the sums come from the server. */
export const ServerMode: Story = {
  render: () => (
    <Footer
      mode="server"
      rows={serviceRequests.slice(0, 25)}
      total={1284}
      footer={{pageSize: 25, totals: {estimate: 312_480, cost: 1_604_317.5}}}
    />
  ),
}

export const WithoutAggregates: Story = {
  render: () => <Footer footer={{showAggregates: false, pageSize: 25}} />,
}
