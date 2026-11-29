import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {formatPercent} from '../lib/format'
import {SliderField} from './SliderField'

const meta: Meta<typeof SliderField> = {
  title: '02 Atoms/SliderField',
  component: SliderField,
  parameters: {
    docs: {
      description: {
        component:
          'A number between two bounds on a slider, its value as text beside it and announced as `aria-valuetext`. The arrow keys move ' +
          'one step, Page Up and Down and Shift with an arrow ten, Home and End go to the bounds. `onCommit` reports the pointer letting ' +
          'go of the thumb after moving it; keys are committed by the caller, e.g. on Enter or on leaving. `FieldInput` shows a ' +
          '`number` or `percent` field with `input: \'slider\'` through it.',
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof SliderField>

function Demo({initial, ...props}: {initial: number | null} & Partial<Parameters<typeof SliderField>[0]>) {
  const [value, setValue] = useState<number | null>(initial)
  const [commits, setCommits] = useState(0)
  return (
    <div className="flex w-80 flex-col gap-2">
      <SliderField aria-label="Progress" {...props} value={value} onChange={setValue} onCommit={() => setCommits(count => count + 1)} />
      <span className="caption text-muted-foreground">
        value={String(value)} · commits by the pointer: {commits}
      </span>
    </div>
  )
}

export const Percent: Story = {
  render: () => <Demo initial={40} step={5} formatValue={value => formatPercent(value, {locale: 'en-US', basis: 'percent'})} />,
}

export const NumberWithUnit: Story = {
  name: 'Number with unit and bounds',
  render: () => <Demo initial={11} min={8} max={24} formatValue={value => `${value} pt`} />,
}

export const WithoutValue: Story = {
  render: () => <Demo initial={null} />,
}

export const Invalid: Story = {
  render: () => <Demo initial={90} invalid />,
}

export const Disabled: Story = {
  render: () => <Demo initial={30} disabled />,
}
