import type {Meta, StoryObj} from '@storybook/react-vite'
import {BadgeDot} from './BadgeDot'

const meta: Meta<typeof BadgeDot> = {
  title: '03 Particles/BadgeDot',
  component: BadgeDot,
}

export default meta
type Story = StoryObj<typeof BadgeDot>

/** The dot takes the colour of the text around it. */
export const InTextColours: Story = {
  render: () => (
    <div className="flex items-center gap-4 body-sm">
      <span className="inline-flex items-center gap-1.5 text-success-text"><BadgeDot />Active</span>
      <span className="inline-flex items-center gap-1.5 text-warning-text"><BadgeDot />Paused</span>
      <span className="inline-flex items-center gap-1.5 text-muted-foreground"><BadgeDot />Draft</span>
    </div>
  ),
}
