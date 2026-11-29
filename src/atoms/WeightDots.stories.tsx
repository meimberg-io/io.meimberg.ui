import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {WeightDots} from './WeightDots'

const meta: Meta<typeof WeightDots> = {
  title: '02 Atoms/WeightDots',
  component: WeightDots,
  parameters: {
    docs: {
      description: {
        component:
          'A value from 1 to `max` as dots. With `onChange` a radio group: one tab stop, the arrow keys move and choose, Home and End ' +
          'choose the ends, a click chooses; `onChange(value, via)` tells a click from the keyboard. Without `onChange` or with ' +
          '`readOnly` one image named by its value ("3 of 5"), not a group of disabled radios.',
      },
    },
  },
  args: {
    value: 3,
    max: 5,
  },
}

export default meta
type Story = StoryObj<typeof WeightDots>

function Rating({initial, max, disabled}: {initial: number | null; max?: number; disabled?: boolean}) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <div className="flex flex-col items-start gap-2">
      <WeightDots value={value} max={max} disabled={disabled} aria-label="Weight" onChange={next => setValue(next)} />
      <span className="caption text-muted-foreground">value={String(value)}</span>
    </div>
  )
}

export const Interactive: Story = {
  render: () => <Rating initial={3} />,
}

export const WithoutValue: Story = {
  name: 'Interactive without a value',
  render: () => <Rating initial={null} />,
}

export const ReadOnly: Story = {
  args: {value: 4, readOnly: true},
}

export const CustomMax: Story = {
  render: () => <Rating initial={7} max={10} />,
}

export const Disabled: Story = {
  render: () => <Rating initial={2} disabled />,
}

export const AllValues: Story = {
  name: 'Every value, read-only',
  render: () => (
    <div className="flex items-center gap-6">
      {[0, 1, 2, 3, 4, 5].map(v => (
        <div key={v} className="flex flex-col items-center gap-1">
          <WeightDots value={v} />
          <span className="caption text-muted-foreground">value={v}</span>
        </div>
      ))}
    </div>
  ),
}
