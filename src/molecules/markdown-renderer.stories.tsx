import type {Meta, StoryObj} from '@storybook/react-vite'
import {MarkdownRenderer} from './markdown-renderer'

const meta: Meta<typeof MarkdownRenderer> = {
  title: '03 Molecules/MarkdownRenderer',
  component: MarkdownRenderer,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The one renderer of formatted content: Markdown (GFM) or, with `format="html"`, HTML such as a mail body, both sanitized with safe ' +
          'links. `typography="document"` (default) reads like a content page; `damped` reads inside a field, a dialog or a panel, with headings ' +
          'at the size of the body text. HTML parses in the browser and renders empty on the server. Imported from ' +
          '`@meimberg/ui/molecules/markdown-renderer`.',
      },
    },
  },
}
export default meta

type Story = StoryObj<typeof MarkdownRenderer>

export const Empty: Story = {args: {value: ''}}

export const SimpleText: Story = {
  args: {
    value:
      'A **dashboard** that brings together tickets, tasks and messages from all the tools you use every day.',
  },
}

export const HeadingsAndLists: Story = {
  args: {
    value: `# Heading 1

## Heading 2

- first
- second
- third with *italic* and **bold**

1. One
2. Two
3. Three`,
  },
}

export const CodeAndLinks: Story = {
  args: {
    value: `Link: [Example issue](https://example.com/issues/42)

Inline \`code\` and a code block:

\`\`\`ts
function hello(name: string) {
  return \`Hello, \${name}!\`
}
\`\`\``,
  },
}

export const TableAndTaskList: Story = {
  args: {
    value: `| Stage | Status |
| --- | --- |
| Draft | new |
| Review | in progress |
| Release | ready |

- [x] Collect sample data
- [x] Write the story
- [ ] Get a review`,
  },
}

export const BlockquoteAndStrikethrough: Story = {
  args: {
    value: `> Keep the workflow together, not the weekly plan.

~~Outdated assumption~~ was removed.`,
  },
}

const MAIL = `<h1>Your order has shipped</h1>
<p>Hello Ada,</p>
<p>the <strong>valves</strong> of order <a href="https://example.com/orders/4711">4711</a> left our depot today.</p>
<ul><li>Ball valve DN 50 &times; 12</li><li>Gasket set &times; 4</li></ul>
<p style="font-size:28px;color:#c00" onclick="alert(1)">Kind regards<br>Musterwerk dispatch</p>
<script>alert('never runs')</script>`

/** HTML in the same typography as Markdown: scripts, inline styles and handlers are gone. */
export const Html: Story = {
  name: 'HTML',
  args: {value: MAIL, format: 'html'},
}

/** Inside a field, a dialog or a panel: headings at the size of the body, so none outranks the labels around it. */
export const Damped: Story = {
  args: {
    typography: 'damped',
    value: `# Heading 1

Body text of the content.

## Heading 2

- first
- second`,
  },
}

/** A mail body as HTML in the damped typography. */
export const HtmlDamped: Story = {
  name: 'HTML, damped',
  args: {value: MAIL, format: 'html', typography: 'damped'},
}
