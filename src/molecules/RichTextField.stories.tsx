import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState, type ComponentProps} from 'react'
import {FormField} from './FormField'
import {RichTextField} from './RichTextField'

const meta: Meta<typeof RichTextField> = {
  title: '03 Molecules/RichTextField',
  parameters: {
    docs: {
      description: {
        component:
          'Formatted text as one field (gap 37), the input of a `richText` field; the value is Markdown. `edit` stands open and commits when the ' +
          'focus leaves editor, toolbar and popovers. `read` shows the text with an edit button and turns back into text on "Done" or when the ' +
          'focus leaves. `readOnly` is the read view. Imported from `@meimberg/ui/molecules/rich-text-field`, because the editor is heavy.',
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof RichTextField>

const TEXT = `The customer wants the **monthly report** to arrive before the board meeting.

- Export from the *billing* system
- Check the open items with [finance](https://example.com)

Due by the 5th.`

function Demo({initial = TEXT, label = 'Description', ...props}: Partial<ComponentProps<typeof RichTextField>> & {initial?: string; label?: string}) {
  const [value, setValue] = useState(initial)
  const [commits, setCommits] = useState(0)
  return (
    <div className="w-[36rem]">
      <FormField label={label}>
        <RichTextField {...props} value={value} onChange={setValue} onCommit={() => setCommits(count => count + 1)} />
      </FormField>
      <p className="caption mt-2 text-muted-foreground tabular-nums">Commits: {commits}</p>
    </div>
  )
}

export const Edit: Story = {
  render: () => <Demo />,
}

export const BasicToolbar: Story = {
  render: () => <Demo toolbar="basic" minRows={3} />,
}

export const Read: Story = {
  name: 'Read (quiet, edit on demand)',
  render: () => <Demo mode="read" />,
}

export const ReadOnly: Story = {
  name: 'Read only (read view)',
  render: () => <Demo readOnly />,
}

export const Empty: Story = {
  render: () => <Demo initial="" mode="read" />,
}

export const Invalid: Story = {
  render: () => <Demo initial="" invalid placeholder="Describe the request…" />,
}

export const Disabled: Story = {
  render: () => <Demo disabled />,
}
