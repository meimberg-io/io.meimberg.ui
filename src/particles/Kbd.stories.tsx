import type {Meta, StoryObj} from '@storybook/react-vite'
import {Kbd} from './Kbd'

const meta: Meta<typeof Kbd> = {
  title: '03 Particles/Kbd',
  component: Kbd,
  parameters: {layout: 'padded'},
  args: {shortcut: 'mod+k'},
}
export default meta

type Story = StoryObj<typeof Kbd>

export const Combination: Story = {}

export const SingleKey: Story = {args: {shortcut: 'j'}}

export const Quiet: Story = {
  render: () => (
    <div className="flex w-64 items-center justify-between rounded-md bg-surface-hover px-2.5 py-2 body-sm">
      Open command palette
      <Kbd shortcut="mod+k" variant="quiet" />
    </div>
  ),
}

export const Keys: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {['mod+k', 'mod+s', 'mod+enter', 'shift+enter', 'escape', '/', '?', 'alt+arrowup'].map(shortcut => (
        <Kbd key={shortcut} shortcut={shortcut} />
      ))}
    </div>
  ),
}
