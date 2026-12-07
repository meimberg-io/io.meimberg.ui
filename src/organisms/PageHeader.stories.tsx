import type {Meta, StoryObj} from '@storybook/react-vite'
import {PageHeader} from './PageHeader'
import {Clock, FolderKanban, Inbox, Plus, Users} from '../particles/icons'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import {Form} from './Form'

const meta: Meta<typeof PageHeader> = {
  title: '06 Organisms/PageHeader',
  component: PageHeader,
  parameters: {layout: 'fullscreen'},
}
export default meta

type Story = StoryObj<typeof PageHeader>

export const TitleOnly: Story = {
  args: {title: 'Messages'},
}

export const WithDescription: Story = {
  args: {
    title: 'Messages',
    description: 'All unread messages from your connected accounts.',
  },
}

export const WithAction: Story = {
  args: {
    title: 'Projects',
    description: 'Overview of your active projects.',
    actions: [{id: 'create', label: 'Create project', icon: Plus, create: true, run: () => {}}],
  },
}

// The header gives every action its size and variant: the first is the primary button, up to two more are outline
// buttons, the rest sits in the menu.
export const SeveralActions: Story = {
  args: {
    title: 'Library',
    description: 'Documents · Images · Videos',
    actions: [
      {id: 'organize', label: 'Organize', icon: FolderKanban, run: () => {}},
      {id: 'filter', label: 'Filter', icon: Inbox, run: () => {}},
      {id: 'sync', label: 'Sync', run: () => {}},
      {id: 'export', label: 'Export', run: () => {}},
      {id: 'archive', label: 'Archive all', run: () => {}},
    ],
  },
}

// description as ReactNode: inline counts with highlight spans.
export const WithJsxDescription: Story = {
  name: 'description as JSX (counts + highlights)',
  render: () => (
    <PageHeader
      title="Todo"
      description={
        <>
          42 current ·{' '}
          <span className="text-destructive-text font-medium">3 overdue</span>
          {' · '}
          <span className="text-warning-text font-medium">7 today</span>
          {' · all workspaces'}
        </>
      }
      actions={[
        {id: 'add', label: 'Quick add', icon: Plus, create: true, run: () => {}},
        {id: 'sync', label: 'Sync', run: () => {}},
      ]}
    />
  ),
}

export const WithLeading: Story = {
  name: 'leading (glyph before the title block)',
  args: {
    title: 'Marketing site',
    description: 'Project workspace',
    leading: (
      <div className="flex size-12 items-center justify-center rounded-xl bg-surface-2 border border-border">
        <FolderKanban className="size-6 text-muted-foreground" />
      </div>
    ),
  },
}

export const WithMeta: Story = {
  name: 'meta (row below the description)',
  parameters: {docs: {description: {story: 'The facts under the description as entries of a `MetaRow`: one height for badge, person, text, count and link.'}}},
  args: {
    title: 'Marketing site',
    description: 'Relaunch of the public website.',
    meta: [
      {kind: 'badge', label: 'Live', tone: 'success', dot: true},
      {kind: 'person', person: {id: 'ak', label: 'Anna Kranz'}},
      {kind: 'text', text: 'Updated 2 days ago', icon: Clock},
      {kind: 'count', count: 4, label: 'Members', icon: Users},
      {kind: 'link', label: 'example.com', href: 'https://example.com', external: true},
    ],
    actions: [{id: 'edit', label: 'Edit', run: () => {}}],
  },
}

/** The header as a panel (gap 80); `Page framedHeader` sets it. */
export const Framed: Story = {
  args: {
    title: 'Marketing site',
    description: 'Relaunch of the public website',
    framed: true,
    actions: [{id: 'new', label: 'New task', icon: Plus, create: true, run: () => {}}],
  },
}

/**
 * A page of a sequence: the eyebrow places it, with a quiet state at its end, and the visual stands at the end over
 * the full height; the title lines up with the titles of the section cards below.
 */
export const EyebrowAndVisual: Story = {
  args: {
    title: 'The market',
    eyebrow: (
      <span className="flex items-center justify-between gap-3">
        <span>Step 2 of 7 · Relaunch</span>
        <span>Saved</span>
      </span>
    ),
    description: 'Which change in the market makes the topic relevant now?',
    framed: true,
    visual: (
      <span className="flex aspect-square h-full items-center justify-center rounded-xl tint-context-indigo state-soft">
        <Inbox className="size-8" strokeWidth={1.75} />
      </span>
    ),
  },
}

interface Cluster {
  name: string
  hall: string
}

const clusterFields = defineFields<Cluster>([
  {id: 'name', label: 'Name', type: 'text', editable: true, placeholder: cluster => (cluster === undefined ? undefined : `Cluster in ${cluster.hall}`)},
])

function ClusterHeader({record}: {record: Cluster}) {
  const form = useRecordForm<Cluster, Cluster>({fields: clusterFields, record, save: {mode: 'field', saveField: () => ({ok: true})}})
  return (
    <Form form={form} className="p-6">
      <PageHeader title="Cluster" titleField="name" description="Machines that share a hall and a shift plan." />
    </Form>
  )
}

/** Gap 141: the title is a field of the surrounding form, edited in place with its saving state beside it. */
export const TitleField: Story = {
  name: 'Title as a field',
  render: () => <ClusterHeader record={{name: 'Press line north', hall: 'North hall'}} />,
}

/** Gap 144: an empty editable title reads as the `placeholder` of its definition, here derived from the record. */
export const TitleFieldEmpty: Story = {
  name: 'Title as a field, empty',
  render: () => <ClusterHeader record={{name: '', hall: 'North hall'}} />,
}
