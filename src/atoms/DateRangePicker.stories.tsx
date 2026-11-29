import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {DateRangePicker} from './DateRangePicker'
import type {FieldDateRange} from '../lib/fields'

const meta: Meta<typeof DateRangePicker> = {
  title: '04 Atoms/DateRangePicker',
  component: DateRangePicker,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Date range via popover: presets on the left, a two-month range calendar on the right (one month, presets above, on narrow screens). ' +
          'A preset sets both dates and closes; in the calendar the first click sets `from`, the second sets `to` and closes. ' +
          '`referenceDate` sets "today" for the presets.',
      },
    },
  },
}
export default meta

type Story = StoryObj<typeof meta>

// A fixed reference keeps the stories independent of today's date.
const REFERENCE = new Date(2026, 4, 20)

function Demo({
  initial = {from: null, to: null},
  ...props
}: {initial?: FieldDateRange; defaultOpen?: boolean; disabled?: boolean}) {
  const [value, setValue] = useState<FieldDateRange>(initial)
  return (
    <div className="h-[420px] w-[320px]">
      <DateRangePicker value={value} onChange={setValue} referenceDate={REFERENCE} {...props} />
    </div>
  )
}

export const Default: Story = {
  render: () => <Demo />,
}

export const WithValue: Story = {
  render: () => <Demo initial={{from: '2026-05-04', to: '2026-05-15'}} />,
}

export const WithPresets: Story = {
  name: 'With presets (open)',
  render: () => <Demo initial={{from: '2026-05-01', to: '2026-05-31'}} defaultOpen />,
}

export const Disabled: Story = {
  render: () => <Demo initial={{from: '2026-05-04', to: '2026-05-15'}} disabled />,
}
