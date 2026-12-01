// The overview of an area in the frame of the invented application. The
// stories differ in the area they open with.

import type {Meta, StoryObj} from '@storybook/react-vite'
import type {ContextId} from '../contexts'
import {Uebersicht} from './Uebersicht'

const meta: Meta = {
  title: '08 Beispiele/Übersicht',
  parameters: {layout: 'fullscreen'},
}
export default meta

type Story = StoryObj

const area =
  (context: ContextId): Story['render'] =>
  () => <Uebersicht context={context} />

// The first area: undertakings, overdue tasks and a week with tasks on several days, which the panel groups day by day.
export const Default: Story = {
  render: area('clients'),
}

// An area without a backlog and without waiting tasks: two panels say that they are empty.
export const EmptyPanels: Story = {
  render: area('sales'),
}

// An area with no overdue task and nothing left to sort: those figures carry no tone.
export const QuietArea: Story = {
  render: area('team'),
}
