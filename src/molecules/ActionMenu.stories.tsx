import type {Meta, StoryObj} from '@storybook/react-vite'
import {ActionMenu} from './ActionMenu'
import type {Action} from '../lib/actions'
import {DeleteIcon, EditIcon, ExternalLink} from '../particles/icons'

const ACTIONS: Action[] = [
  {id: 'edit', label: 'Edit', icon: EditIcon, shortcut: 'e', run: () => undefined},
  {id: 'open', label: 'Open in new view', icon: ExternalLink, href: '#record'},
  {id: 'archive', label: 'Archive', disabled: 'Only finished orders can be archived'},
  {id: 'hidden', label: 'Never shown', hidden: true},
  {id: 'delete', label: 'Delete', icon: DeleteIcon, tone: 'destructive', shortcut: 'mod+backspace', run: () => undefined},
]

const meta: Meta<typeof ActionMenu> = {
  title: '03 Molecules/ActionMenu',
  component: ActionMenu,
  parameters: {layout: 'centered'},
  args: {actions: ACTIONS},
}
export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const SmallTrigger: Story = {args: {size: 'xs'}}

export const AlignedToTheStart: Story = {args: {align: 'start'}}

export const Empty: Story = {
  name: 'Empty list renders nothing',
  args: {actions: []},
}
