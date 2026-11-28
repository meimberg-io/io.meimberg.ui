import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {DatePicker} from './DatePicker'

const meta: Meta<typeof DatePicker> = {
  title: '02 Atoms/DatePicker',
  component: DatePicker,
  parameters: {layout: 'centered'},
}
export default meta

type Story = StoryObj<typeof meta>

// A fixed "today": the shortcuts, the today marker and the month of an empty picker do not follow the clock.
const TODAY = new Date(2026, 4, 12)

function Demo({
  initial,
  allowClear,
  disabled,
  min,
  max,
}: {
  initial?: string | null
  allowClear?: boolean
  disabled?: boolean
  min?: string
  max?: string
}) {
  const [value, setValue] = useState<string | null>(initial ?? null)
  return (
    <div className='w-[260px]'>
      <DatePicker
        value={value}
        onChange={setValue}
        referenceDate={TODAY}
        allowClear={allowClear}
        disabled={disabled}
        min={min}
        max={max}
      />
    </div>
  )
}

export const Empty: Story = {
  render: () => <Demo initial={null} />,
}

export const Filled: Story = {
  render: () => <Demo initial="2026-05-19" />,
}

export const WithClear: Story = {
  render: () => <Demo initial="2026-06-01" allowClear />,
}

export const Disabled: Story = {
  render: () => <Demo initial="2026-05-19" disabled />,
}

export const WithMinMax: Story = {
  render: () => <Demo initial="2026-05-19" min="2026-05-01" max="2026-05-31" />,
}

// Compact property-bar variant: 32 px, w-auto — aligned with Chip/Select size 'sm'.
function SmDemo({initial, placeholder}: {initial: string | null; placeholder?: string}) {
  const [value, setValue] = useState<string | null>(initial)
  return (
    <div className='flex items-center gap-2 bg-card p-3 rounded-md border border-border'>
      <DatePicker
        value={value}
        onChange={setValue}
        referenceDate={TODAY}
        size='sm'
        placeholder={placeholder}
        allowClear
      />
    </div>
  )
}

export const SmCompact: Story = {
  name: "size='sm' (property bar)",
  render: () => <SmDemo initial='2026-05-19' />,
}

export const SmCompactEmpty: Story = {
  name: "size='sm' empty",
  render: () => <SmDemo initial={null} placeholder='No due date' />,
}

function CustomLabelsDemo() {
  const [value, setValue] = useState<string | null>(null)
  return (
    <div className='w-[260px]'>
      <DatePicker
        value={value}
        onChange={setValue}
        referenceDate={TODAY}
        allowClear
        labels={{placeholder: 'Set a deadline…', today: 'Right now'}}
      />
    </div>
  )
}

export const CustomLabels: Story = {
  name: 'Custom labels',
  render: () => <CustomLabelsDemo />,
}

function OpenDemo() {
  const [value, setValue] = useState<string | null>(null)
  return (
    <div className='w-[260px]'>
      <DatePicker value={value} onChange={setValue} referenceDate={TODAY} allowClear />
    </div>
  )
}

/**
 * `referenceDate` is the day that counts as today: the open picker shows its
 * month, marks it in the calendar and derives the shortcuts from it.
 */
export const OpenWithReferenceDate: Story = {
  name: 'Open, fixed reference date',
  render: () => <OpenDemo />,
  play: async ({canvasElement}) => {
    canvasElement.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')?.click()
  },
}
