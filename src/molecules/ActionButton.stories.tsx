import type {Meta, StoryObj} from '@storybook/react-vite'
import {ActionButton} from './ActionButton'
import {DeleteIcon, EditIcon, ExternalLink} from '../particles/icons'

const meta: Meta<typeof ActionButton> = {
  title: '03 Molecules/ActionButton',
  component: ActionButton,
  parameters: {layout: 'centered'},
  args: {action: {id: 'edit', label: 'Edit', icon: EditIcon, run: () => undefined}},
}
export default meta

type Story = StoryObj<typeof meta>

const wait = () => new Promise<void>(resolve => setTimeout(resolve, 1500))

export const Default: Story = {}

export const IconOnly: Story = {args: {iconOnly: true}}

export const Tones: Story = {
  render: () => (
    <div className="flex gap-3">
      <ActionButton action={{id: 'edit', label: 'Edit', icon: EditIcon}} />
      <ActionButton action={{id: 'open', label: 'Approve', tone: 'success'}} variant="solid" />
      <ActionButton action={{id: 'delete', label: 'Delete', icon: DeleteIcon, tone: 'destructive'}} variant="ghost" />
    </div>
  ),
}

export const Busy: Story = {
  name: 'Busy while the promise is pending',
  args: {action: {id: 'sync', label: 'Synchronise', icon: EditIcon, run: wait}},
}

export const DisabledWithReason: Story = {
  args: {action: {id: 'archive', label: 'Archive', disabled: 'Only finished orders can be archived'}},
}

export const AsLink: Story = {
  args: {action: {id: 'open', label: 'Open record', icon: ExternalLink, href: '#record'}},
}

const STATUS_CHILDREN = [
  {id: 'new', label: 'New', run: () => undefined},
  {id: 'active', label: 'In progress', run: () => undefined},
  {id: 'done', label: 'Done', run: () => undefined},
]

export const WithSubActions: Story = {
  name: 'Sub-actions open a menu',
  render: () => (
    <div className="flex items-center gap-3">
      <ActionButton action={{id: 'status', label: 'Set status', children: STATUS_CHILDREN}} />
      <ActionButton iconOnly action={{id: 'status-icon', label: 'Set status', icon: EditIcon, children: STATUS_CHILDREN}} />
      <ActionButton action={{id: 'status-off', label: 'Set status', disabled: 'Select a row first', children: STATUS_CHILDREN}} />
    </div>
  ),
}
