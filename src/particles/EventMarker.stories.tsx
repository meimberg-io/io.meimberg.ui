import type {Meta, StoryObj} from '@storybook/react-vite'
import {CalendarDays, Mail, Ticket} from './icons'
import {EventMarker} from './EventMarker'

const meta: Meta<typeof EventMarker> = {
  title: '03 Particles/EventMarker',
  component: EventMarker,
  parameters: {
    docs: {
      description: {
        component:
          'Who an event comes from, as a circle of one size: a person with picture or initials, coloured as `Avatar` colours them, ' +
          'or the system with the glyph of its origin on a quiet surface, never a lone letter. 24 beside an event, 20 in running text.',
      },
    },
  },
  args: {person: {id: 'p-1', label: 'Ben Okafor'}, label: 'Ben Okafor'},
}

export default meta
type Story = StoryObj<typeof EventMarker>

export const Person: Story = {}

export const System: Story = {
  args: {person: undefined, icon: Mail, label: 'Aus einer Mail erstellt'},
}

/** People and origins side by side: one shape, one size. */
export const Mixed: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <EventMarker person={{id: 'p-1', label: 'Ben Okafor'}} label="Ben Okafor" />
      <EventMarker person={{id: 'p-2', label: 'Ana Lopez'}} label="Ana Lopez" />
      <EventMarker icon={Mail} label="Mail" />
      <EventMarker icon={Ticket} label="Tickets" />
      <EventMarker icon={CalendarDays} label="Kalender" />
      <EventMarker person={{id: 'p-2', label: 'Ana Lopez'}} label="Ana Lopez" size={20} />
    </div>
  ),
}

/** In a history the marker stands beside the name it stands for. */
export const InHistory: Story = {
  render: () => (
    <div className="flex max-w-md flex-col gap-3.5">
      <div className="grid grid-cols-[24px_minmax(0,1fr)] gap-3">
        <EventMarker person={{id: 'p-1', label: 'Ben Okafor'}} label="Ben Okafor" decorative />
        <p className="body-sm text-muted-foreground">
          <b className="text-foreground">Ben Okafor</b> · vor 1 Std.
        </p>
      </div>
      <div className="grid grid-cols-[24px_minmax(0,1fr)] gap-3">
        <EventMarker icon={Mail} label="Mail" decorative />
        <p className="body-sm text-muted-foreground">Aus einer Mail erstellt · vor 2 Tagen</p>
      </div>
    </div>
  ),
}
