import type {Meta, StoryObj} from '@storybook/react-vite'
import {Donut} from './Donut'

const meta: Meta<typeof Donut> = {
  title: '04 Atoms/Donut',
  component: Donut,
}

export default meta
type Story = StoryObj<typeof Donut>

export const Default: Story = {
  args: {
    segments: [
      {value: 4, color: 'var(--primary)'},
      {value: 6, color: 'var(--success)'},
      {value: 12, color: 'var(--warning)'},
      {value: 8, color: 'var(--info)'},
    ],
    size: 96,
    strokeWidth: 10,
  },
}

export const Small: Story = {
  args: {
    segments: [
      {value: 1, color: 'var(--primary)'},
      {value: 2, color: 'var(--success)'},
    ],
    size: 48,
    strokeWidth: 6,
  },
}

export const Empty: Story = {
  args: {
    segments: [],
    size: 64,
    strokeWidth: 8,
  },
  render: args => (
    <div className="text-muted-foreground">
      <Donut {...args} />
    </div>
  ),
}

export const SingleSegment: Story = {
  args: {
    segments: [{value: 1, color: 'var(--primary)'}],
    size: 64,
    strokeWidth: 8,
  },
}
