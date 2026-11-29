// "Ticket anlegen" in the frame of the invented application: a new ticket on a
// form page (ST-04). The server is simulated: uploads show their progress, new
// tags and the ticket search answer after a moment, and goodwill beyond eight
// hours is refused on save.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {userEvent, within} from 'storybook/test'
import {DRAFT_WITH_ERRORS} from './data'
import {TicketAnlegen} from './TicketAnlegen'

const meta: Meta<typeof TicketAnlegen> = {
  title: '06 Beispiele/Ticket anlegen',
  component: TicketAnlegen,
  parameters: {layout: 'fullscreen'},
}
export default meta

type Story = StoryObj<typeof meta>

/** An empty ticket: every field kind of the form, the dependent fields locked until the customer is chosen. */
export const Default: Story = {
  name: 'Leer',
  render: () => <TicketAnlegen />,
}

/** A draft saved once: four rules of the schema fail in three sections; the overview jumps to each field. */
export const WithErrors: Story = {
  name: 'Mit Fehlern',
  render: () => <TicketAnlegen draft={DRAFT_WITH_ERRORS} />,
  play: async ({canvasElement}) => {
    await userEvent.click(await within(canvasElement).findByRole('button', {name: 'Ticket anlegen'}))
  },
}

/** The empty ticket on a phone: the sections stack and the footer buttons share its width. */
export const Narrow: Story = {
  name: 'Schmal',
  render: () => <TicketAnlegen />,
  globals: {viewport: {value: 'mobile2', isRotated: false}},
}
