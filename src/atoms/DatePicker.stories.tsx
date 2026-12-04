import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {DatePicker} from './DatePicker'
import {Select} from './Select'
import {FormField} from '../molecules/FormField'

const meta: Meta<typeof DatePicker> = {
  title: '04 Atoms/DatePicker',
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

/** A due day, today or late: the field in amber with how far it is from today, as `FieldInput` sets it for `role: 'due'`. */
export const Due: Story = {
  render: () => (
    <div className="flex w-[260px] flex-col gap-2">
      <DatePicker value="2026-05-12" onChange={() => {}} referenceDate={TODAY} due note="today" />
      <DatePicker value="2026-05-09" onChange={() => {}} referenceDate={TODAY} due note="3 days ago" />
    </div>
  ),
}

export const WithMinMax: Story = {
  render: () => <Demo initial="2026-05-19" min="2026-05-01" max="2026-05-31" />,
}

// Compact property-bar variant: 30 px, w-auto — aligned with Chip/Select size 'md'.
function SmDemo({initial, placeholder}: {initial: string | null; placeholder?: string}) {
  const [value, setValue] = useState<string | null>(initial)
  return (
    <div className='flex items-center gap-2 bg-card p-3 rounded-md border border-border'>
      <DatePicker
        value={value}
        onChange={setValue}
        referenceDate={TODAY}
        size='md'
        placeholder={placeholder}
        allowClear
      />
    </div>
  )
}

export const SmCompact: Story = {
  name: "size='md' (property bar)",
  render: () => <SmDemo initial='2026-05-19' />,
}

export const SmCompactEmpty: Story = {
  name: "size='md' empty",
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

/** Beside a `Select`: both triggers read in the same text step (`body-sm`, as `field-shell` sets it). */
export const BesideSelect: Story = {
  name: 'Beside a Select',
  render: function Render() {
    const [due, setDue] = useState<string | null>('2026-05-19')
    const [status, setStatus] = useState<string | null>('open')
    return (
      <div className="grid w-[520px] grid-cols-2 gap-3">
        <FormField label="Status">
          <Select value={status} onChange={setStatus} options={[{value: 'open', label: 'Open'}, {value: 'done', label: 'Done'}]} />
        </FormField>
        <FormField label="Due">
          <DatePicker value={due} onChange={setDue} referenceDate={TODAY} />
        </FormField>
      </div>
    )
  },
}
