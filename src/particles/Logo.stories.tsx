import type {Meta, StoryObj} from '@storybook/react-vite'
import {Logo} from './Logo'
import {Stack} from '../layout/Stack'

const AcmeGlyph = () => (
  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <rect width="32" height="32" rx="8" className="fill-primary" />
    <path d="M9 23 16 9l7 14h-4l-3-6-3 6H9Z" className="fill-primary-foreground" />
  </svg>
)

const meta: Meta<typeof Logo> = {
  title: '03 Particles/Logo',
  component: Logo,
  args: {mark: <AcmeGlyph />, wordmark: 'Acme', size: 'md'},
  argTypes: {
    size: {control: 'inline-radio', options: ['sm', 'md', 'lg']},
  },
}

export default meta
type Story = StoryObj<typeof Logo>

export const Default: Story = {}

export const Sizes: Story = {
  render: () => (
    <Stack gap="lg">
      <Logo mark={<AcmeGlyph />} wordmark="Acme" size="sm" />
      <Logo mark={<AcmeGlyph />} wordmark="Acme" size="md" />
      <Logo mark={<AcmeGlyph />} wordmark="Acme" size="lg" />
    </Stack>
  ),
}

export const Collapsed: Story = {
  render: () => (
    <Stack direction="horizontal" gap="xl" align="center">
      <Logo mark={<AcmeGlyph />} wordmark="Acme" />
      <Logo mark={<AcmeGlyph />} wordmark="Acme" collapsed />
    </Stack>
  ),
}

export const MarkOnly: Story = {
  render: () => <Logo mark={<AcmeGlyph />} label="Acme" />,
}
