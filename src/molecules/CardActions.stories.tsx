import type {Meta, StoryObj} from '@storybook/react-vite'
import {CardActions} from './CardActions'
import {Archive, DeleteIcon, EditIcon} from '../particles/icons'

const meta: Meta<typeof CardActions> = {
  title: '03 Molecules/CardActions',
  component: CardActions,
  parameters: {layout: 'centered'},
}
export default meta

type Story = StoryObj<typeof CardActions>

function DemoCard({permanent}: {permanent?: boolean}) {
  return (
    <div className="hover-card relative w-72 rounded-lg border border-border bg-card p-4">
      <p className="body font-medium">Quarterly report</p>
      <p className="caption text-muted-foreground">Hover the card to reveal the actions.</p>
      <CardActions
        permanent={permanent}
        actions={{
          primary: {id: 'edit', label: 'Edit', icon: EditIcon, run: () => {}},
          menu: [
            {id: 'archive', label: 'Archive', icon: Archive, run: () => {}},
            {id: 'delete', label: 'Delete', icon: DeleteIcon, tone: 'destructive', confirm: true, run: () => {}},
          ],
        }}
      />
    </div>
  )
}

export const HoverReveal: Story = {
  render: () => <DemoCard />,
}

export const Permanent: Story = {
  render: () => <DemoCard permanent />,
}
