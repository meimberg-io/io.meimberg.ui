import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {MonthPicker} from './MonthPicker'

const meta: Meta<typeof MonthPicker> = {
  title: '04 Atoms/MonthPicker',
  component: MonthPicker,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Month (`YYYY-MM`) via popover: a year header and a 4×3 grid of month names from the date locale. ' +
          'Arrows move in the grid, PageUp/PageDown change the year, Enter selects. `referenceDate` sets "today".',
      },
    },
  },
}
export default meta

type Story = StoryObj<typeof meta>

// A fixed reference keeps the stories independent of today's date.
const REFERENCE = new Date(2026, 4, 20)

function Demo({
  initial = null,
  open,
  ...props
}: {initial?: string | null; open?: boolean; min?: string; max?: string; disabled?: boolean}) {
  const [value, setValue] = useState<string | null>(initial)
  return (
    <div className="h-80 w-[260px]">
      <MonthPicker value={value} onChange={setValue} referenceDate={REFERENCE} defaultOpen={open} {...props} />
    </div>
  )
}

export const Default: Story = {
  render: () => <Demo open />,
}

export const WithValue: Story = {
  render: () => <Demo initial="2026-03" />,
}

export const MinMax: Story = {
  name: 'Min/Max',
  render: () => <Demo initial="2026-05" min="2026-03" max="2026-08" open />,
}

export const Disabled: Story = {
  render: () => <Demo initial="2026-03" disabled />,
}
