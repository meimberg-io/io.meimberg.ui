import type {Meta, StoryObj} from '@storybook/react-vite'
import {Avatar, type AvatarSize, type AvatarTone} from './Avatar'

const meta: Meta<typeof Avatar> = {
  title: '02 Atoms/Avatar',
  component: Avatar,
  parameters: {layout: 'centered'},
  args: {initials: 'AC', colorSeed: 'acme', label: 'Acme Inc.'},
}
export default meta

type Story = StoryObj<typeof meta>

const SIZES: AvatarSize[] = ['xs', 'sm', 'md', 'lg', 'xl', '2xl']
const TONES: AvatarTone[] = ['auto', 'primary', 'neutral']

// Inline image: stories and their baseline screenshots must not depend on the network.
const AVATAR_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#4f6bed"/><circle cx="40" cy="30" r="14" fill="#fff"/><path d="M12 80c2-18 14-28 28-28s26 10 28 28z" fill="#fff"/></svg>',
  )

export const Default: Story = {}

export const Sizes: Story = {
  render: args => (
    <div className="flex items-end gap-3">
      {SIZES.map(size => (
        <Avatar key={size} {...args} size={size} />
      ))}
    </div>
  ),
}

export const Tones: Story = {
  render: args => (
    <div className="flex gap-3">
      {TONES.map(tone => (
        <Avatar key={tone} {...args} size="lg" tone={tone} />
      ))}
    </div>
  ),
}

export const Circle: Story = {
  args: {shape: 'circle', tone: 'primary', size: 'md', initials: 'JD', label: 'Jane Doe'},
}

export const HashColors: Story = {
  render: () => (
    <div className="flex gap-3">
      {['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'].map(name => (
        <Avatar key={name} initials={name.slice(0, 2).toUpperCase()} colorSeed={name} label={name} />
      ))}
    </div>
  ),
}

export const Image: Story = {
  args: {src: AVATAR_IMAGE, label: 'GitHub', initials: 'GH', size: 'xl'},
}

export const BrokenImageFallback: Story = {
  args: {src: 'https://example.invalid/missing.png', label: 'Missing image', initials: 'MI', size: 'xl'},
}

export const BesideAName: Story = {
  name: 'Beside a name',
  render: () => (
    <span className="inline-flex items-center gap-2 body-sm">
      <Avatar size="xs" initials="AE" colorSeed="ada" decorative />
      Ada Example
    </span>
  ),
}
