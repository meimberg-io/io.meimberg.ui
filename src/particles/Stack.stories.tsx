import type {Meta, StoryObj} from '@storybook/react-vite'
import {Stack} from './Stack'
import {Surface} from './Surface'

const meta: Meta<typeof Stack> = {
  title: '01 Particles/Stack',
  component: Stack,
  args: {direction: 'vertical', gap: 'md'},
  argTypes: {
    direction: {control: 'inline-radio', options: ['vertical', 'horizontal']},
    gap: {
      control: 'select',
      options: ['none', 'xs', 'sm', 'md', 'lg', 'xl', 'density', 'section'],
    },
    align: {control: 'inline-radio', options: ['start', 'center', 'end', 'stretch', 'baseline']},
    justify: {control: 'inline-radio', options: ['start', 'center', 'end', 'between']},
  },
}

export default meta
type Story = StoryObj<typeof Stack>

const Box = ({children, tall}: {children: string; tall?: boolean}) => (
  <Surface level={2} bordered padding="sm" className={tall ? 'h-16' : undefined}>
    {children}
  </Surface>
)

export const Default: Story = {
  render: (args) => (
    <Stack {...args}>
      <Box>One</Box>
      <Box>Two</Box>
      <Box>Three</Box>
    </Stack>
  ),
}

export const Directions: Story = {
  render: () => (
    <Stack gap="xl">
      <Stack direction="vertical">
        <Box>One</Box>
        <Box>Two</Box>
      </Stack>
      <Stack direction="horizontal">
        <Box>One</Box>
        <Box>Two</Box>
      </Stack>
    </Stack>
  ),
}

export const Gaps: Story = {
  render: () => (
    <Stack gap="lg">
      {(['none', 'xs', 'sm', 'md', 'lg', 'xl', 'density', 'section'] as const).map((gap) => (
        <Stack key={gap} direction="horizontal" gap={gap}>
          <Box>{gap}</Box>
          <Box>{gap}</Box>
          <Box>{gap}</Box>
        </Stack>
      ))}
    </Stack>
  ),
}

export const Alignment: Story = {
  render: () => (
    <Stack gap="lg">
      {(['start', 'center', 'end', 'stretch', 'baseline'] as const).map((align) => (
        <Stack key={align} direction="horizontal" align={align} className="h-20">
          <Box>{align}</Box>
          <Box tall>Tall</Box>
        </Stack>
      ))}
    </Stack>
  ),
}

export const Justification: Story = {
  render: () => (
    <Stack gap="lg" className="w-96">
      {(['start', 'center', 'end', 'between'] as const).map((justify) => (
        <Stack key={justify} direction="horizontal" justify={justify}>
          <Box>{justify}</Box>
          <Box>Two</Box>
        </Stack>
      ))}
    </Stack>
  ),
}

export const Wrapping: Story = {
  render: () => (
    <Stack direction="horizontal" wrap gap="sm" className="w-64">
      {['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta'].map((name) => (
        <Box key={name}>{name}</Box>
      ))}
    </Stack>
  ),
}
