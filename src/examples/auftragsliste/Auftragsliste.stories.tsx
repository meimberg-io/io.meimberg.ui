// The order list in the frame of the invented application. The stories differ
// in the state the collection starts with; each has its own collection id, so
// views saved in one story do not appear in another.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {startOptions, type ExampleStart} from '../story-support'
import {Auftragsliste} from './Auftragsliste'
import type {Order} from './fields'
import {orderDefaults} from './views'

const meta: Meta = {
  title: '08 Beispiele/Auftragsliste',
  parameters: {layout: 'fullscreen'},
}
export default meta

type Story = StoryObj

const startedWith =
  (id: string, start: ExampleStart = {}): Story['render'] =>
  () => <Auftragsliste options={startOptions<Order>(`story-orders-${id}`, orderDefaults, start)} />

// The default view: my running orders by order type, with the sums of each group and of the list under the columns (R-10).
export const Default: Story = {
  render: startedWith('default'),
}

// Every running order as one list, the largest first. The state deviates from the view (R-07).
export const Ungrouped: Story = {
  render: startedWith('ungrouped', {view: 'running', state: {grouping: null, sort: [{field: 'value', direction: 'desc'}]}}),
}

// A view with a numeric filter, grouped by customer, durations as decimal hours.
export const Unbilled: Story = {
  render: startedWith('unbilled', {view: 'unbilled', state: {display: {duration: 'decimal'}}}),
}
