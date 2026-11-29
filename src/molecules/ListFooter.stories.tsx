// The footer of a list page. All stories share the invented service requests
// of collection-story-data.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {ListPageProvider} from '../hooks/list-page-context'
import {serviceRequests, StoryCollection, type StoryCollectionOptions} from '../organisms/collection-story-data'
import {ListFooter, type ListFooterProps} from './ListFooter'

const meta: Meta<typeof ListFooter> = {
  title: '05 Molecules/ListFooter',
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

/** The collection pages (`pageSize` of `useCollection`): the footer names the page, the sums stay those of every page. */
export const Paged: Story = {
  render: () => <Footer initialPage={2} pageSize={25} />,
}

/** The content shows the sums itself, as the table does in its summary row: the footer keeps count and paging. */
export const SumsInTheContent: Story = {
  render: () => (
    <StoryCollection initialPage={2} pageSize={25}>
      <ListPageProvider value={{sumsInContent: true}}>
        <ListFooter />
      </ListPageProvider>
    </StoryCollection>
  ),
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
  render: () => <Footer pageSize={25} footer={{showAggregates: false}} />,
}

/** In the compact density of the collection the gaps are narrower and the paging buttons one step smaller. */
export const Compact: Story = {
  render: () => <Footer initialPage={2} pageSize={25} initialState={{density: 'compact'}} />,
}

/** Cursor paging in server mode (`nextCursor`): no pages and no total, the footer counts what is loaded and offers "Load more". */
export const LoadMore: Story = {
  render: () => <Footer mode="server" views={[]} rows={serviceRequests.slice(0, 25)} nextCursor="SR-2025" />,
}

/** The address named a cursor (`after=`): the rows start further on, and "Show from the start" goes back to the first row. */
export const StartsAfterACursor: Story = {
  render: () => <Footer mode="server" views={[]} rows={serviceRequests.slice(25, 50)} nextCursor="SR-2050" initialAfter="SR-2025" />,
}
