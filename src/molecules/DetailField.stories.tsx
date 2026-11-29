import type {Meta, StoryObj} from '@storybook/react-vite'
import {DetailField} from './DetailField'
import {Badge} from '../atoms/Badge'

const meta: Meta<typeof DetailField> = {
  title: '03 Molecules/DetailField',
  component: DetailField,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof DetailField>

export const Default: Story = {
  args: {
    label: 'Service',
    children: <span className="body">Cloud Storage</span>,
  },
}

export const WithBadge: Story = {
  args: {
    label: 'Status',
    align: 'center',
    children: (
      <Badge variant="outline" tone="success">
        Connected
      </Badge>
    ),
  },
}

export const LongValue: Story = {
  args: {
    label: 'Identifier',
    children: (
      <span className="body font-mono break-all">
        jane.doe@example.com
      </span>
    ),
  },
}

export const MultilineValue: Story = {
  args: {
    label: 'Last error',
    children: (
      <pre className="caption text-destructive-text whitespace-pre-wrap break-all bg-destructive/5 p-2 rounded">
        {'storage upload 403\nAccessDenied: Access is denied.'}
      </pre>
    ),
  },
}

export const Stack: Story = {
  render: () => (
    <div className="space-y-3 max-w-md">
      <DetailField label="Service">
        <span className="body">Cloud Storage</span>
      </DetailField>
      <DetailField label="Identifier">
        <span className="body font-mono break-all">jane.doe@example.com</span>
      </DetailField>
      <DetailField label="Status" align="center">
        <Badge variant="outline" tone="success">
          Connected
        </Badge>
      </DetailField>
    </div>
  ),
}

/** Gap 116: the label column of `DetailField` is the one of an inline `RecordField`; narrower than 28rem it stacks. */
export const Narrow: Story = {
  name: 'Narrow place',
  render: () => (
    <div className="w-64">
      <DetailField label="Service" align="center">
        <span className="body-sm">Cloud storage</span>
      </DetailField>
    </div>
  ),
}
