// The ticket list in the frame of the invented application. The stories
// differ in the state the collection starts with; each has its own collection
// id, so views saved in one story do not appear in another.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect, userEvent, within} from 'storybook/test'
import {exampleArgTypes, storyDensity, useStartOptions, type ExampleStart, type ExampleStoryArgs} from '../story-support'
import type {Ticket} from './fields'
import {Ticketliste} from './Ticketliste'
import {ticketDefaults, ticketViews} from './views'

const meta: Meta<ExampleStoryArgs> = {
  title: '06 Beispiele/Ticketliste',
  parameters: {layout: 'fullscreen'},
  argTypes: exampleArgTypes,
}
export default meta

type Story = StoryObj<ExampleStoryArgs>

function Started({id, start}: {id: string; start: ExampleStart}) {
  const options = useStartOptions<Ticket>(id, ticketViews, ticketDefaults, start)
  return <Ticketliste options={options} />
}

const startedWith =
  (id: string, start: ExampleStart = {}): Story['render'] =>
  (args, {globals}) => {
    const density = storyDensity(args, globals)
    return <Started key={density ?? 'own'} id={`story-tickets-${id}`} start={{...start, density}} />
  }

// The default view: my open tickets, grouped by deadline, compact.
export const Default: Story = {
  render: startedWith('default'),
}

// Every open ticket by customer, with sums per group, durations as decimal hours. The state deviates from the view (R-07).
export const Grouped: Story = {
  render: startedWith('grouped', {view: 'open', state: {grouping: 'customer', display: {duration: 'decimal'}}}),
}

// A selection brings up the bulk action bar (R-11).
export const WithSelection: Story = {
  render: startedWith('selection', {view: 'overdue'}),
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement)
    const boxes = await canvas.findAllByRole('checkbox', {name: 'Zeile auswählen'})
    await userEvent.click(boxes[0]!)
    await userEvent.click(boxes[1]!)
    await userEvent.click(boxes[2]!)
    await expect(canvas.getByRole('group', {name: 'Sammelaktionen'})).toBeVisible()
  },
}

// Filters and search match nothing: the table shows its empty state, the zones stay (R-21, R-25).
export const FilteredEmpty: Story = {
  render: startedWith('empty', {
    view: 'overdue',
    state: {
      filters: [
        {field: 'status', operator: 'in', values: ['feedback']},
        {field: 'priority', operator: 'in', values: ['urgent']},
      ],
      search: 'Jahresabschluss',
    },
  }),
}

// Finished tickets with their own columns: booked against planned effort, coloured by threshold (R-14).
export const Finished: Story = {
  render: startedWith('finished', {view: 'done'}),
}
