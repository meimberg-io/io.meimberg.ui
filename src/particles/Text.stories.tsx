import type {Meta, StoryObj} from '@storybook/react-vite'
import {Stack} from './Stack'
import {Text} from './Text'

const meta: Meta<typeof Text> = {
  title: '01 Particles/Text',
  component: Text,
  args: {children: 'The quick brown fox jumps over the lazy dog.'},
  argTypes: {
    as: {control: 'inline-radio', options: ['p', 'span', 'div', 'label']},
    variant: {control: 'inline-radio', options: ['body', 'body-sm', 'caption']},
    tone: {
      control: 'select',
      options: ['default', 'muted', 'primary', 'success', 'warning', 'info', 'destructive'],
    },
    weight: {control: 'inline-radio', options: ['regular', 'medium', 'semibold']},
    align: {control: 'inline-radio', options: ['start', 'center', 'end']},
  },
}

export default meta
type Story = StoryObj<typeof Text>

export const Default: Story = {}

export const Variants: Story = {
  render: () => (
    <Stack gap="sm">
      <Text variant="body">Body text</Text>
      <Text variant="body-sm">Small body text</Text>
      <Text variant="caption">Caption text</Text>
    </Stack>
  ),
}

export const Tones: Story = {
  render: () => (
    <Stack gap="sm">
      <Text tone="default">Default</Text>
      <Text tone="muted">Muted</Text>
      <Text tone="primary">Primary</Text>
      <Text tone="success">Success</Text>
      <Text tone="warning">Warning</Text>
      <Text tone="info">Info</Text>
      <Text tone="destructive">Destructive</Text>
    </Stack>
  ),
}

export const Weights: Story = {
  render: () => (
    <Stack gap="sm">
      <Text weight="regular">Regular</Text>
      <Text weight="medium">Medium</Text>
      <Text weight="semibold">Semibold</Text>
    </Stack>
  ),
}

export const Alignment: Story = {
  render: () => (
    <Stack gap="sm" className="w-80">
      <Text align="start">Start</Text>
      <Text align="center">Center</Text>
      <Text align="end">End</Text>
    </Stack>
  ),
}

export const Truncated: Story = {
  render: () => (
    <div className="w-64">
      <Text truncate>
        A very long line of text that does not fit into the available width and is cut off with an ellipsis.
      </Text>
    </div>
  ),
}

export const Numeric: Story = {
  render: () => (
    <Stack gap="xs" className="w-32">
      <Text numeric align="end">1,111.00</Text>
      <Text numeric align="end">8,888.88</Text>
      <Text numeric align="end">101.10</Text>
    </Stack>
  ),
}
