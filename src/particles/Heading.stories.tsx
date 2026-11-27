import type {Meta, StoryObj} from '@storybook/react-vite'
import {Heading} from './Heading'
import {Stack} from './Stack'

const meta: Meta<typeof Heading> = {
  title: '01 Particles/Heading',
  component: Heading,
  args: {level: 1, children: 'Project overview'},
  argTypes: {
    level: {control: 'inline-radio', options: [1, 2, 3]},
    tone: {control: 'inline-radio', options: ['default', 'muted']},
  },
}

export default meta
type Story = StoryObj<typeof Heading>

export const Default: Story = {}

export const Levels: Story = {
  render: () => (
    <Stack gap="sm">
      <Heading level={1}>Level 1</Heading>
      <Heading level={2}>Level 2</Heading>
      <Heading level={3}>Level 3</Heading>
    </Stack>
  ),
}

export const Tones: Story = {
  render: () => (
    <Stack gap="sm">
      <Heading level={2} tone="default">Default</Heading>
      <Heading level={2} tone="muted">Muted</Heading>
    </Stack>
  ),
}

export const ElementOverride: Story = {
  render: () => (
    <Heading level={2} as="h3">
      Visual level 2 on an h3
    </Heading>
  ),
}

export const Truncated: Story = {
  render: () => (
    <div className="w-64">
      <Heading level={2} truncate>
        A very long heading that does not fit into the available width
      </Heading>
    </div>
  ),
}
