// The order list in the frame of the invented application. The stories differ
// in the state the collection starts with; each has its own collection id, so
// views saved in one story do not appear in another.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {exampleArgTypes, startOptions, storyDensity, type ExampleStart, type ExampleStoryArgs} from '../story-support'
import {Auftragsliste} from './Auftragsliste'
import type {Order} from './fields'
import {orderDefaults} from './views'

const meta: Meta<ExampleStoryArgs> = {
  title: '06 Beispiele/Auftragsliste',
  parameters: {layout: 'fullscreen'},
  argTypes: exampleArgTypes,
}
export default meta

type Story = StoryObj<ExampleStoryArgs>

const startedWith =
  (id: string, start: ExampleStart = {}): Story['render'] =>
  (args, {globals}) => {
    const density = storyDensity(args, globals)
    return <Auftragsliste key={density ?? 'own'} options={startOptions<Order>(`story-orders-${id}`, orderDefaults, {...start, density})} />
  }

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
