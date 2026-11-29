// The ticket list in the frame of the invented application. The stories
// differ in the state the collection starts with; each has its own collection
// id, so views saved in one story do not appear in another. A click on a row
// opens its preview beside the list; "Vollständig öffnen" and "Bearbeiten"
// lead to the story of the ticket's record page, and a Cmd-click on the title
// opens that story in a new tab.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {TICKET_STORY, openStory, storyHref} from '../ticket/story-links'
import {exampleArgTypes, startOptions, storyDensity, type ExampleStart, type ExampleStoryArgs} from '../story-support'
import {CURRENT_USER} from '../directory'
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

const openFull = (ticket: Ticket) => openStory(TICKET_STORY, {ticketId: ticket.id})
const recordHref = (ticket: Ticket) => storyHref(TICKET_STORY, {ticketId: ticket.id})

const startedWith =
  (id: string, start: ExampleStart = {}, defaultOpenId?: string): Story['render'] =>
  (args, {globals}) => {
    const density = storyDensity(args, globals)
    return (
      <Ticketliste
        key={density ?? 'own'}
        options={startOptions<Ticket>(`story-tickets-${id}`, ticketDefaults, {...start, density})}
        defaultOpenId={defaultOpenId}
        onOpenFull={openFull}
        rowHref={recordHref}
      />
    )
  }

// The default view: my open tickets, grouped by the day of the deadline, compact.
export const Default: Story = {
  render: startedWith('default'),
}

// The first of my open tickets as a preview beside the list (ST-02): its fields read only, the actions of its row,
// "Vollständig öffnen" to its record page. Another row opens in its place; Escape closes it.
export const WithPreview: Story = {
  render: startedWith('preview', {}, tickets.find(ticket => isOpen(ticket) && ticket.assignee?.id === CURRENT_USER.id)?.id),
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
