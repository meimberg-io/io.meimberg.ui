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

const STATUS_ACTIONS: Action[] = [
  {id: 'edit', label: 'Edit', icon: EditIcon, shortcut: 'e', run: () => undefined},
  {
    id: 'status',
    label: 'Set status',
    children: [
      {id: 'new', label: 'New', run: () => undefined},
      {id: 'active', label: 'In progress', run: () => undefined},
      {id: 'done', label: 'Done', run: () => undefined},
    ],
  },
  {
    id: 'move',
    label: 'Move to',
    disabled: 'The order is locked',
    children: [{id: 'archive', label: 'Archive'}],
  },
  {id: 'delete', label: 'Delete', icon: DeleteIcon, tone: 'destructive', run: () => undefined},
]

export const WithSubActions: Story = {
  name: 'Sub-actions as a submenu',
  args: {actions: STATUS_ACTIONS},
}

export const Empty: Story = {
  name: 'Empty list renders nothing',
  args: {actions: []},
}

/** Toggles in a menu are checkbox items with their count; the shortcut of an arrow key prints as an arrow. */
export const TogglesWithCount: Story = {
  name: 'Toggles with count and arrow shortcuts',
  args: {
    actions: [
      {id: 'overdue', label: 'Overdue', pressed: true, count: 4, run: () => undefined},
      {id: 'today', label: 'Due today', pressed: false, count: 12, run: () => undefined},
      {id: 'mine', label: 'Assigned to me', pressed: false, count: 1240, run: () => undefined},
      {id: 'up', label: 'Move up', shortcut: 'alt+arrowup', run: () => undefined},
      {id: 'down', label: 'Move down', shortcut: 'alt+arrowdown', run: () => undefined},
    ],
  },
}
