import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect, userEvent, within} from 'storybook/test'
import {useState} from 'react'
import {Badge} from '../atoms/Badge'
import {InfoBanner} from '../atoms/InfoBanner'
import {Stack} from '../particles/Stack'
import {Text} from '../particles/Text'
import {CollapsibleSection} from './CollapsibleSection'

const meta: Meta<typeof CollapsibleSection> = {
  title: '03 Molecules/CollapsibleSection',
  component: CollapsibleSection,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A section with a title that opens and closes its content (disclosure pattern): the title is a button in the heading with ' +
          '`aria-expanded`. For the banner place of a page and for free pages. The content stays mounted while closed. `open` with ' +
          '`onOpenChange` controls it, `defaultOpen` sets the start; `description` stays visible while closed, `meta` is passive content ' +
          'at the end of the header, `framed` puts it into a card.',
      },
    },
  },
  args: {title: 'Notes on this page', children: null},
  decorators: [
    Story => (
      <div className="max-w-[640px]">
        <Story />
      </div>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof CollapsibleSection>

const NOTES = (
  <Stack gap="sm">
    <Text variant="body-sm">Bookings for April are closed; times can be booked from 1 May on.</Text>
    <Text variant="body-sm">Tickets marked internal do not appear on the invoice.</Text>
  </Stack>
)

export const Open: Story = {
  args: {description: 'Two notes for the team', children: NOTES},
}

export const Closed: Story = {
  args: {description: 'Two notes for the team', defaultOpen: false, children: NOTES},
}

/** `framed` puts header and content into a card; `meta` holds passive content such as a count. */
export const Framed: Story = {
  args: {framed: true, meta: <Badge compact>2</Badge>, children: NOTES},
}

/** In the banner place of a page: a banner whose details stay closed once read. */
export const InTheBannerPlace: Story = {
  name: 'In the banner place',
  render: () => (
    <InfoBanner tone="info" title="April is closed">
      <CollapsibleSection title="What this means" headingLevel={3} defaultOpen={false}>
        <Text variant="body-sm">Times can be booked from 1 May on. Corrections to April go through the project lead.</Text>
      </CollapsibleSection>
    </InfoBanner>
  ),
}

/** On a free page: several sections the reader opens and closes; the page keeps which one is open. */
export const OnAFreePage: Story = {
  name: 'On a free page',
  render: function Render() {
    const [open, setOpen] = useState<string | null>('setup')
    const sections = [
      {id: 'setup', title: 'Set-up', text: 'Install the package and add the providers to the root layout.'},
      {id: 'tokens', title: 'Tokens', text: 'Colours, type and spacing come from the theme; an app sets its brand on top.'},
      {id: 'testing', title: 'Testing', text: 'Render with the providers of the testing entry and a fixed date.'},
    ]
    return (
      <Stack gap="md">
        {sections.map(section => (
          <CollapsibleSection key={section.id} framed title={section.title} open={open === section.id} onOpenChange={next => setOpen(next ? section.id : null)}>
            <Text variant="body-sm">{section.text}</Text>
          </CollapsibleSection>
        ))}
      </Stack>
    )
  },
}

/** Enter on the title closes the section and opens it again; the content stays where it was. */
export const KeyboardToggle: Story = {
  name: 'Toggled with the keyboard',
  args: {children: NOTES},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', {name: 'Notes on this page'})
    trigger.focus()
    await userEvent.keyboard('{Enter}')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await userEvent.keyboard('{Enter}')
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  },
}
