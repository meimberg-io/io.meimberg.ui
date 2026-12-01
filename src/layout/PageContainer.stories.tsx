import type {Meta, StoryObj} from '@storybook/react-vite'
import {PageContainer} from './PageContainer'

const meta: Meta<typeof PageContainer> = {
  title: '02 Layout/PageContainer',
  component: PageContainer,
  parameters: {
    layout: 'fullscreen',
  },
}

export default meta
type Story = StoryObj<typeof PageContainer>

function DemoBody() {
  return (
    <div className="rounded-md border border-dashed border-border surface-sunken p-4">
      <div className="heading-3 text-foreground mb-1">Demo page</div>
      <p className="body-sm text-muted-foreground">
        This dashed card marks the content area. The space around it shows how
        much padding <code>PageContainer</code> adds — less on phones than on
        desktop.
      </p>
    </div>
  )
}

export const Padded: Story = {
  args: {
    children: <DemoBody />,
  },
}

export const Unpadded: Story = {
  args: {
    padded: false,
    children: (
      <div className="px-8 py-7">
        <DemoBody />
      </div>
    ),
  },
}
