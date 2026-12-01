import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {Button} from '../atoms/Button'
import {SearchInput} from '../atoms/SearchInput'
import {Tag, TagAddButton} from '../atoms/Tag'
import {Chip} from '../atoms/Chip'
import {Card, CardContent, CardHeader, CardSecondary, CardTitle} from './card'

const meta: Meta<typeof Card> = {
  title: '02 Layout/Card',
  component: Card,
  parameters: {
    docs: {
      description: {
        component:
          'The one surface for a section: the role `surface-card` (card ground, edge at 12 %, radius 10 px, the card shadow). ' +
          'A card may end in a `CardSecondary`: full width at its bottom, a hairline above, a ground one step below the card. ' +
          'It is closed without content or with `open={false}` and opens by animating its rows over 260 ms; the values stand ' +
          'at the left, an optional input right-aligned at the edge (`end`).',
      },
    },
  },
  decorators: [
    Story => (
      <div className="w-[34rem] max-w-full bg-background p-6">
        <Story />
      </div>
    ),
  ],
}
export default meta

type Story = StoryObj<typeof Card>

function Body() {
  return (
    <>
      <CardHeader className="p-4">
        <CardTitle>Open tasks</CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0 body-sm text-muted-foreground">Twelve tasks across three projects.</CardContent>
    </>
  )
}

/** Without content the secondary area is closed: no height, nothing to focus. */
export const Closed: Story = {
  render: () => (
    <Card>
      <Body />
      <CardSecondary />
    </Card>
  ),
}

/** Values at the left; they wrap. */
export const Open: Story = {
  render: () => (
    <Card>
      <Body />
      <CardSecondary>
        <span className="caption text-muted-foreground">Keywords</span>
        <Tag label="invoice" tint="teal" />
        <Tag label="quarterly" />
        <TagAddButton />
      </CardSecondary>
    </Card>
  ),
}

/** An input right-aligned at the card's edge, next to the values. */
export const WithInput: Story = {
  render: () => (
    <Card>
      <Body />
      <CardSecondary end={<SearchInput size="xs" value="" onChange={() => {}} placeholder="Search" aria-label="Search" />}>
        <Chip tone="neutral" onRemove={() => {}} prefix="Status:">
          Open
        </Chip>
        <Chip tone="neutral" onRemove={() => {}} prefix="Owner:">
          Ana
        </Chip>
      </CardSecondary>
    </Card>
  ),
}

/** The area opens and closes by animating its rows between 0fr and 1fr. */
export const Toggling: Story = {
  render: () => {
    const Demo = () => {
      const [open, setOpen] = useState(false)
      const [text, setText] = useState('')
      return (
        <div className="flex flex-col gap-3">
          <div>
            <Button variant="outline" size="xs" onClick={() => setOpen(value => !value)} aria-expanded={open}>
              {open ? 'Close the area' : 'Open the area'}
            </Button>
          </div>
          <Card>
            <Body />
            <CardSecondary open={open} end={<SearchInput size="xs" value={text} onChange={setText} placeholder="Search" aria-label="Search" />}>
              <Chip tone="neutral" onRemove={() => {}} prefix="Status:">
                Open
              </Chip>
            </CardSecondary>
          </Card>
        </div>
      )
    }
    return <Demo />
  },
}
