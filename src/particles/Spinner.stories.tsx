import type {Meta, StoryObj} from '@storybook/react-vite'
import {Spinner} from './Spinner'

const meta: Meta<typeof Spinner> = {
  title: '03 Particles/Spinner',
  component: Spinner,
  args: {className: 'size-4 text-muted-foreground'},
}

export default meta
type Story = StoryObj<typeof Spinner>

export const Default: Story = {}

/** The size and colour come from the place: a field status, a row, a button. */
export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Spinner className="size-3.5 text-muted-foreground" />
      <Spinner className="size-4 text-muted-foreground" />
      <Spinner className="size-5 text-primary-text" />
    </div>
  ),
}
