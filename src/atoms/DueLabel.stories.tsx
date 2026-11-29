import type {Meta, StoryObj} from '@storybook/react-vite'
import {DueLabel} from './DueLabel'

// The day the stories count as today: Sunday, 29 November 2026.
const TODAY = new Date(2026, 10, 29)

const meta: Meta<typeof DueLabel> = {
  title: '04 Atoms/DueLabel',
  component: DueLabel,
  parameters: {
    docs: {
      description: {
        component:
          'A due date as a clock and its distance to today, coloured on the pressure scale: late red and bold, today amber and ' +
          'bold, tomorrow and the day after in plain text, later muted with the date. No date shows nothing. ' +
          '`display="date"` always shows the date, coloured the same.',
      },
    },
  },
  args: {date: '2026-11-27', today: TODAY},
}

export default meta
type Story = StoryObj<typeof DueLabel>

export const Default: Story = {}

/** Every step, from late to later. */
export const Steps: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      {['2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-11', '2027-01-04'].map(date => (
        <DueLabel key={date} date={date} today={TODAY} />
      ))}
    </div>
  ),
}

/** The date itself, e.g. in a property, still coloured by its pressure. */
export const AsDate: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      {['2026-11-27', '2026-11-29', '2026-12-11'].map(date => (
        <DueLabel key={date} date={date} today={TODAY} display="date" />
      ))}
    </div>
  ),
}
