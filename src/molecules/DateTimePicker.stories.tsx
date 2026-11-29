import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {Button} from '../atoms/Button'
import {DateTimePicker, type DateTimePickerProps} from './DateTimePicker'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'

const meta: Meta<typeof DateTimePicker> = {
  title: '05 Molecules/DateTimePicker',
  component: DateTimePicker,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'An instant as a day and a time of day: a `DatePicker` and a `TimeField` side by side. The value is ISO 8601 ' +
          '(`2026-05-20T14:30:00Z`); day and time are shown and entered in `timeZone`, else in the zone of `UiI18nProvider`, ' +
          'else in the runtime\'s. A day keeps the time, a time keeps the day.',
      },
    },
  },
}
export default meta

type Story = StoryObj<typeof meta>

// A fixed "today": the today marker and the month of an empty calendar do not follow the clock.
const TODAY = new Date(2026, 4, 12)

function Demo({initial = null, width = 'w-[320px]', ...props}: Partial<DateTimePickerProps> & {initial?: string | null; width?: string}) {
  const [value, setValue] = useState<string | null>(initial)
  return (
    <div className={`flex flex-col gap-2 ${width}`}>
      <DateTimePicker aria-label="Starts" referenceDate={TODAY} timeZone="Europe/Berlin" {...props} value={value} onChange={setValue} />
      <code className="caption text-muted-foreground">{value ?? 'null'}</code>
    </div>
  )
}

export const Empty: Story = {
  render: () => <Demo />,
}

export const Filled: Story = {
  render: () => <Demo initial="2026-05-20T14:30:00Z" />,
}

/** The same instant in two zones: 16:30 in Berlin is 10:30 in New York. */
export const TimeZones: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Demo initial="2026-05-20T14:30:00Z" timeZone="Europe/Berlin" />
      <Demo initial="2026-05-20T14:30:00Z" timeZone="America/New_York" />
    </div>
  ),
}

export const WithClear: Story = {
  render: () => <Demo initial="2026-05-20T14:30:00Z" allowClear />,
}

function FooterDemo() {
  const [value, setValue] = useState<string | null>('2026-05-20T14:30:00Z')
  return (
    <div className="w-[320px]">
      <DateTimePicker
        aria-label="Starts"
        referenceDate={TODAY}
        timeZone="Europe/Berlin"
        value={value}
        onChange={setValue}
        footer={close => (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setValue(`${new Date().toISOString().slice(0, 16)}:00Z`)
                close()
              }}
            >
              Now
            </Button>
          </div>
        )}
      />
    </div>
  )
}

/** Content below the calendar, here a button that sets the current minute and closes it. */
export const WithFooter: Story = {
  render: () => <FooterDemo />,
}

export const Disabled: Story = {
  render: () => <Demo initial="2026-05-20T14:30:00Z" disabled />,
}

export const Invalid: Story = {
  render: () => <Demo initial="2026-05-20T14:30:00Z" aria-invalid />,
}

/** 32 px, as wide as the content: beside chips in a property row. */
export const Small: Story = {
  render: () => (
    <div className="flex items-center gap-2 rounded-md border border-border bg-card p-3">
      <Demo initial="2026-05-20T14:30:00Z" size="sm" allowClear width="w-auto" />
    </div>
  ),
}

export const German: Story = {
  render: () => (
    <UiI18nProvider {...de} timeZone="Europe/Berlin">
      <Demo initial="2026-05-20T14:30:00Z" timeZone={undefined} />
    </UiI18nProvider>
  ),
}
