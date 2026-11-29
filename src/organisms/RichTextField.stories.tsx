import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState, type ComponentProps} from 'react'
import {FormField} from '../molecules/FormField'
import {RichTextField} from './RichTextField'

const meta: Meta<typeof RichTextField> = {
  title: '06 Organisms/RichTextField',
  parameters: {
    docs: {
      description: {
        component:
          'Formatted text as one field (gap 37), the input of a `richText` field; the value is Markdown. `edit` stands open and commits when the ' +
          'focus leaves editor, toolbar and popovers. `read` shows the text on a surface with the border of a field and an edit button at its ' +
          'head, and turns back into text on "Done" or when the focus leaves. `readOnly` is the read view on a muted surface. Where it reads, ' +
          'headings of the text are no larger than the body text, a long text stands in `maxHeight` (default 240 px) with "Show more", and an ' +
          'empty one shows its placeholder on the surface. `format="html"` reads HTML, e.g. a mail body, sanitized in the same typography; it never edits. Imported from `@meimberg/ui/organisms/rich-text-field`, because the editor is heavy.',
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof RichTextField>

const WITH_HEADINGS = `# Handover

The customer wants the **monthly report** to arrive before the board meeting.

## Steps

1. Export from the *billing* system
2. Check the open items with finance

### Note

Due by the 5th.`

const LONG = Array.from({length: 6}, (_, index) => `## Part ${index + 1}\n\nThe report lists every open item of the month with its owner, the amount and the date it is due.`).join('\n\n')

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

/** Headings of the text read at the size of the body, only heavier: never above the label of the field. */
export const ReadWithHeadings: Story = {
  name: 'Read with headings',
  render: () => <Demo initial={WITH_HEADINGS} mode="read" />,
}

/** A long text stands in a limited height; "Show more" opens it. */
export const ReadLong: Story = {
  name: 'Read, long',
  render: () => <Demo initial={LONG} mode="read" />,
}

/** Two texts one under the other: each surface ends where its field ends. */
export const TwoFields: Story = {
  name: 'Two fields, one under the other',
  render: () => (
    <div className="flex w-[36rem] flex-col gap-4">
      <FormField label="Description">
        <RichTextField value={WITH_HEADINGS} onChange={() => {}} mode="read" />
      </FormField>
      <FormField label="Own note">
        <RichTextField value="" onChange={() => {}} mode="read" placeholder="Add a note…" />
      </FormField>
      <FormField label="History">
        <RichTextField value={TEXT} onChange={() => {}} readOnly />
      </FormField>
    </div>
  ),
}

const MAIL = `<h1>Your order has shipped</h1>
<p>Hello Ada,</p>
<p>the <strong>valves</strong> and <em>gaskets</em> of order <a href="https://example.com/orders/4711">4711</a> left our depot today.</p>
<table><thead><tr><th>Item</th><th>Qty</th></tr></thead><tbody><tr><td>Ball valve DN 50</td><td>12</td></tr><tr><td>Gasket set</td><td>4</td></tr></tbody></table>
<p style="font-size:28px;color:#c00">Kind regards<br>Musterwerk dispatch</p>`

/** A mail body as HTML: sanitized, in the damped typography of the read surface; its own styles do not apply. */
export const HtmlMailBody: Story = {
  name: 'HTML, mail body',
  render: () => (
    <div className="w-[36rem]">
      <FormField label="Message">
        <RichTextField value={MAIL} onChange={() => {}} format="html" />
      </FormField>
    </div>
  ),
}
