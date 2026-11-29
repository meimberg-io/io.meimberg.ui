// The ticket record page in the frame of the invented application. It saves
// explicitly: change a field and the save bar appears, Cmd+S or "Speichern"
// sends the ticket to a simulated server that rejects what only it can tell.
// J and K page through "Meine offenen", "Tickets" goes back to the list.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect, fireEvent, userEvent, within} from 'storybook/test'
import {Ticket as TicketPage} from './Ticket'
import {CLOSED_RELEASE} from './fields'
import {ticketRecords} from './data'
import {myOpenTicketIds} from './server'
import {TICKET_LIST_STORY, openStory} from './story-links'

interface TicketStoryArgs {
  /** The ticket the page opens with. */
  ticketId: string
}

const MY_OPEN = myOpenTicketIds()
const recordOf = (id: string) => ticketRecords.find(record => record.id === id)!
const inClosedRelease = (id: string) => recordOf(id).release === CLOSED_RELEASE
/** A ticket in work with booked times, history and a release that is still open. */
const inWork = (id: string) => !inClosedRelease(id) && recordOf(id).status === 'active' && recordOf(id).bookings.length > 1

const meta: Meta<TicketStoryArgs> = {
  title: '06 Beispiele/Ticket',
  parameters: {layout: 'fullscreen'},
  argTypes: {
    ticketId: {control: 'text', description: 'Number of the ticket the page opens with, e.g. TK-4105.'},
  },
  render: ({ticketId}) => <TicketPage key={ticketId} ticketId={ticketId} onBack={() => openStory(TICKET_LIST_STORY)} />,
}
export default meta

type Story = StoryObj<TicketStoryArgs>

/** A ticket of "Meine offenen" in work; "Vollständig öffnen" in the ticket list leads here with its ticket. */
export const Ticket: Story = {
  args: {ticketId: MY_OPEN.find(inWork)!},
}

/**
 * A ticket in the closed release: the server refuses it, and the changed customer reference too. The overview
 * above the sections lists both errors and jumps to each field.
 */
export const WithServerErrors: Story = {
  args: {ticketId: MY_OPEN.find(inClosedRelease)!},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement)
    // `userEvent.type` loses its text when the browser window has no system focus: Chrome then fires no focus event,
    // user-event never wraps the field's value setter, and React's value tracker swallows the input event. The value
    // comes as an input event instead.
    fireEvent.input(await canvas.findByLabelText('Kundenreferenz'), {target: {value: 'ALT-20417'}})
    await userEvent.click(await canvas.findByRole('button', {name: 'Speichern'}))
    const summary = await canvas.findByRole('alert', {}, {timeout: 3000})
    await expect(summary).toHaveTextContent('Das Ticket wurde nicht gespeichert')
    await expect(within(summary).getByRole('button', {name: /Kundenreferenz/})).toBeInTheDocument()
    await expect(within(summary).getByRole('button', {name: /Release/})).toBeInTheDocument()
  },
}
