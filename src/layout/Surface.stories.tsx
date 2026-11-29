import type {Meta, StoryObj} from '@storybook/react-vite'
import {Stack} from './Stack'
import {Surface} from './Surface'
import {Text} from '../particles/Text'

const meta: Meta<typeof Surface> = {
  title: '02 Layout/Surface',
  component: Surface,
  args: {level: 1, padding: 'md', bordered: true, children: 'Surface content'},
  argTypes: {
    level: {control: 'inline-radio', options: [0, 1, 2, 3]},
    radius: {control: 'inline-radio', options: ['none', 'sm', 'md', 'lg', 'xl']},
    elevation: {control: 'inline-radio', options: ['none', 'card', 'floating', 'modal']},
    padding: {control: 'inline-radio', options: ['none', 'sm', 'md', 'lg']},
  },
}

export default meta
type Story = StoryObj<typeof Surface>

export const Default: Story = {}

export const Levels: Story = {
  render: () => (
    <Stack direction="horizontal" gap="lg">
      {([0, 1, 2, 3] as const).map((level) => (
        <Surface key={level} level={level} bordered padding="md" className="w-32">
          <Text>Level {level}</Text>
        </Surface>
      ))}
    </Stack>
  ),
}

export const Radii: Story = {
  render: () => (
    <Stack direction="horizontal" gap="lg">
      {(['none', 'sm', 'md', 'lg', 'xl'] as const).map((radius) => (
        <Surface key={radius} radius={radius} bordered padding="md" className="w-24">
          <Text>{radius}</Text>
        </Surface>
      ))}
    </Stack>
  ),
}

export const Elevations: Story = {
  render: () => (
    <Stack direction="horizontal" gap="xl">
      {(['none', 'card', 'floating', 'modal'] as const).map((elevation) => (
        <Surface key={elevation} elevation={elevation} padding="md" className="w-28">
          <Text>{elevation}</Text>
        </Surface>
      ))}
    </Stack>
  ),
}

export const Paddings: Story = {
  render: () => (
    <Stack direction="horizontal" gap="lg" align="start">
      {(['none', 'sm', 'md', 'lg'] as const).map((padding) => (
        <Surface key={padding} bordered padding={padding}>
          <Text>{padding}</Text>
        </Surface>
      ))}
    </Stack>
  ),
}
