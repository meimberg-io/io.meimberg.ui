import {useState} from 'react'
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

// An action with `confirm` asks before it runs, with the same dialog in every zone; the confirming button takes its tone.
export const Confirm: Story = {
  args: {
    action: {
      id: 'delete',
      label: 'Delete project',
      icon: DeleteIcon,
      tone: 'destructive',
      confirm: {title: 'Delete the project?', description: 'Its tasks and files are gone for good.', confirmLabel: 'Delete'},
      run: () => undefined,
    },
  },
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

/** A toggle with a count, e.g. a quick filter: `pressed` is its state, `run` switches it. */
function Toggles() {
  const [on, setOn] = useState<string[]>(['overdue'])
  const toggle = (id: string) => () => setOn(current => (current.includes(id) ? current.filter(entry => entry !== id) : [...current, id]))
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ActionButton action={{id: 'overdue', label: 'Overdue', pressed: on.includes('overdue'), count: 4, run: toggle('overdue')}} size="sm" />
      <ActionButton action={{id: 'today', label: 'Due today', pressed: on.includes('today'), count: 12, run: toggle('today')}} size="sm" />
      <ActionButton action={{id: 'notes', label: 'Comments', icon: EditIcon, pressed: on.includes('notes'), count: 1240, run: toggle('notes')}} iconOnly size="sm" />
      <ActionButton action={{id: 'pin', label: 'Pinned only', icon: EditIcon, pressed: on.includes('pin'), run: toggle('pin')}} iconOnly variant="ghost" />
    </div>
  )
}

export const ToggleWithCount: Story = {
  name: 'Toggle with count',
  render: () => <Toggles />,
}

/** Header actions as data: `iconOnly` shows the icon with the label as its tooltip, `link` reads as a text link. */
export const IconOnlyAndLinkAsData: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <ActionButton action={{id: 'all', label: 'Show all', href: '#all', link: true}} size="sm" variant="outline" />
      <ActionButton action={{id: 'add', label: 'Add position', icon: EditIcon, iconOnly: true, shortcut: 'n', run: () => undefined}} size="sm" />
      <ActionButton action={{id: 'delete', label: 'Delete', icon: DeleteIcon, iconOnly: true, tone: 'destructive', run: () => undefined}} size="sm" />
    </div>
  ),
}

/** Gap 124: an `external` action opens in a new tab and says so, through the app's link component as well. */
export const External: Story = {
  args: {action: {id: 'docs', label: 'Open manual', icon: ExternalLink, href: 'https://manual.example.test', external: true}},
}
