// The ticket list in the frame of the invented application. The stories
// differ in the state the collection starts with; each has its own collection
// id, so views saved in one story do not appear in another.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {exampleArgTypes, startOptions, storyDensity, type ExampleStart, type ExampleStoryArgs} from '../story-support'
import {tickets} from './data'
import {isOpen, type Ticket} from './fields'
import {Ticketliste} from './Ticketliste'
import {ticketDefaults} from './views'

const meta: Meta<ExampleStoryArgs> = {
  title: '06 Beispiele/Ticketliste',
  parameters: {layout: 'fullscreen'},
  argTypes: exampleArgTypes,
}
export default meta

type Story = StoryObj<ExampleStoryArgs>

const startedWith =
  (id: string, start: ExampleStart = {}): Story['render'] =>
  (args, {globals}) => {
    const density = storyDensity(args, globals)
    return <Ticketliste key={density ?? 'own'} options={startOptions<Ticket>(`story-tickets-${id}`, ticketDefaults, {...start, density})} />
  }

// The default view: my open tickets, grouped by the day of the deadline, compact.
export const Default: Story = {
  render: startedWith('default'),
}

// Every open ticket by customer, with sums per group. The state deviates from the view (R-07).
export const Grouped: Story = {
  render: startedWith('grouped', {view: 'open', state: {grouping: 'customer', display: {duration: 'decimal'}}}),
}

// A selection brings up the bulk action bar (R-11).
export const WithSelection: Story = {
  render: startedWith('selection', {
    view: 'overdue',
    selection: tickets
      .filter(ticket => isOpen(ticket) && ticket.deadline !== null && ticket.priority === 'urgent')
      .slice(0, 3)
      .map(ticket => ticket.id),
  }),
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
