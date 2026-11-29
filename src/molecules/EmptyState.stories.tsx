import type {Meta, StoryObj} from '@storybook/react-vite'
import {EmptyState} from './EmptyState'
import {Inbox, Plus, Search, FolderKanban, Zap} from '../particles/icons'

const meta: Meta<typeof EmptyState> = {
  title: '03 Molecules/EmptyState',
  component: EmptyState,
  parameters: {layout: 'fullscreen'},
  args: {
    icon: Inbox,
    title: 'No messages yet',
    description: 'New messages will show up here as soon as they arrive.',
  },
}
export default meta

type Story = StoryObj<typeof EmptyState>

export const Default: Story = {}

export const WithAction: Story = {
  args: {
    icon: FolderKanban,
    title: 'No projects yet',
    description: 'Create your first project to group related tasks.',
    action: {id: 'create', label: 'Create project', icon: Plus, create: true, run: () => {}},
  },
}

export const SearchNoResults: Story = {
  args: {
    icon: Search,
    title: 'No results',
    description: 'Try a different search term or clear your filters.',
  },
}

export const AutomationsEmpty: Story = {
  args: {
    icon: Zap,
    title: 'No automations yet',
    description: 'Automations run actions for you whenever a trigger fires.',
    action: {id: 'create', label: 'Create automation', icon: Plus, create: true, run: () => {}},
  },
}

export const Dashed: Story = {
  name: 'Dashed (filtered list empty)',
  args: {
    variant: 'dashed',
    icon: Search,
    title: 'No results',
    description: 'Nothing matches the active filters. Reset filters.',
  },
}

export const DashedWithLinkAction: Story = {
  name: 'Dashed + link action',
  args: {
    variant: 'dashed',
    icon: FolderKanban,
    title: 'No projects',
    description: 'Create the first project in this workspace.',
    action: {id: 'create', label: 'Create first project', href: '#', link: true},
  },
}
