// The order list in the frame of the invented application. The stories differ
// in the state the collection starts with; each has its own collection id, so
// views saved in one story do not appear in another.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {exampleArgTypes, storyDensity, useStartOptions, type ExampleStart, type ExampleStoryArgs} from '../story-support'
import {Auftragsliste} from './Auftragsliste'
import type {Order} from './fields'
import {orderDefaults, orderViews} from './views'

const meta: Meta<ExampleStoryArgs> = {
  title: '06 Beispiele/Auftragsliste',
  parameters: {layout: 'fullscreen'},
  argTypes: exampleArgTypes,
}
export default meta

type Story = StoryObj<ExampleStoryArgs>

function Started({id, start}: {id: string; start: ExampleStart}) {
  const options = useStartOptions<Order>(id, orderViews, orderDefaults, start)
  return <Auftragsliste options={options} />
}

const startedWith =
  (id: string, start: ExampleStart = {}): Story['render'] =>
  (args, {globals}) => {
    const density = storyDensity(args, globals)
    return <Started key={density ?? 'own'} id={`story-orders-${id}`} start={{...start, density}} />
  }

// The default view: running orders by order type, with sums per group and in the footer (R-10).
export const Default: Story = {
  render: startedWith('default'),
}

// The same orders as one list, the largest order first. The state deviates from the view (R-07).
export const Ungrouped: Story = {
  render: startedWith('ungrouped', {state: {grouping: null, sort: [{field: 'value', direction: 'desc'}]}}),
}

// A view with a numeric filter, grouped by customer, durations as decimal hours.
export const Unbilled: Story = {
  render: startedWith('unbilled', {view: 'unbilled', state: {display: {duration: 'decimal'}}}),
}
