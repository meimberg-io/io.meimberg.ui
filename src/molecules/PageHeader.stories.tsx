import type {Meta, StoryObj} from '@storybook/react-vite'
import {PageHeader} from './PageHeader'
import {Button} from '../atoms/Button'
import {Plus, Inbox, FolderKanban} from '../particles/icons'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import {Form} from './Form'

const meta: Meta<typeof PageHeader> = {
  title: '03 Molecules/PageHeader',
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

export const WithActionButton: Story = {
  args: {
    title: 'Projects',
    description: 'Overview of your active projects.',
    actionLabel: 'Create project',
    actionIcon: Plus,
    onAction: () => {},
  },
}

export const WithActionNoIcon: Story = {
  args: {
    title: 'Tasks',
    actionLabel: 'Sync',
    onAction: () => {},
  },
}

export const WithChildren: Story = {
  render: () => (
    <PageHeader title="Messages" description="Filters on the right">
      <Button variant="outline" icon={Inbox}>
        Filter
      </Button>
      <Button icon={Plus}>
        New
      </Button>
    </PageHeader>
  ),
}

export const WithChildrenAndAction: Story = {
  render: () => (
    <PageHeader
      title="Library"
      description="Documents · Images · Videos"
      actionLabel="Organize"
      actionIcon={FolderKanban}
      onAction={() => {}}
    >
      <Button variant="ghost">
        Export
      </Button>
    </PageHeader>
  ),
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
    >
      <Button variant="outline">
        Sync
      </Button>
      <Button>Quick add</Button>
    </PageHeader>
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
  args: {
    title: 'Marketing site',
    description: 'Relaunch of the public website.',
    meta: (
      <>
        <span className="caption text-muted-foreground">Updated 2 days ago</span>
        <span className="caption text-muted-foreground">·</span>
        <span className="caption text-muted-foreground">4 members</span>
      </>
    ),
    actionLabel: 'Edit',
    onAction: () => {},
  },
}

/** The header as a panel (gap 80); `Page framedHeader` sets it. */
export const Framed: Story = {
  args: {
    title: 'Marketing site',
    description: 'Relaunch of the public website',
    framed: true,
    actionLabel: 'New task',
    onAction: () => {},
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
