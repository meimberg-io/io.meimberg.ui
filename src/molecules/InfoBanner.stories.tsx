import type {Meta, StoryObj} from '@storybook/react-vite'
import {InfoBanner} from './InfoBanner'
import {Clock, ExternalLink, RefreshCw} from '../particles/icons'

const meta: Meta<typeof InfoBanner> = {
  title: '05 Molecules/InfoBanner',
  component: InfoBanner,
  argTypes: {
    tone: {control: 'inline-radio', options: ['neutral', 'info', 'success', 'warning', 'destructive', 'ai']},
    variant: {control: 'inline-radio', options: ['muted', 'subtle']},
  },
}

export default meta
type Story = StoryObj<typeof InfoBanner>

export const Muted: Story = {
  args: {
    children: 'No content.',
  },
}

export const Subtle: Story = {
  args: {
    variant: 'subtle',
    italic: false,
    children: 'No more tags available to narrow down.',
  },
}

/** Every tone tints the surface and brings its icon; the text stays in the foreground colour. */
export const Tones: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <InfoBanner tone="neutral">Neutral: no entries for this period.</InfoBanner>
      <InfoBanner tone="info">Info: the import runs every night at 02:00.</InfoBanner>
      <InfoBanner tone="success">Success: all entries of this period are approved.</InfoBanner>
      <InfoBanner tone="warning">Warning: April is closed. Times can only be booked from 1 May on.</InfoBanner>
      <InfoBanner tone="destructive">Error: the connection to the accounting system is interrupted.</InfoBanner>
      <InfoBanner tone="ai">AI: the summary is being drafted from the last three meetings.</InfoBanner>
    </div>
  ),
}

export const WithTitle: Story = {
  args: {
    tone: 'warning',
    title: 'April is closed',
    children: 'Times can only be booked from 1 May on.',
  },
}

/**
 * `actions` are data: the banner shows up to two as small outline buttons at the end and the rest in a menu;
 * `onDismiss` adds the close button after them.
 */
export const WithActionsAndDismiss: Story = {
  name: 'Actions and dismiss',
  render: () => (
    <div className="flex flex-col gap-3">
      <InfoBanner
        tone="info"
        title="A new version is available"
        actions={[{id: 'reload', label: 'Reload', icon: RefreshCw, run: () => {}}]}
        onDismiss={() => {}}
      >
        Reload the page to get the latest changes.
      </InfoBanner>
      <InfoBanner
        tone="destructive"
        actions={[
          {id: 'retry', label: 'Retry', run: () => {}},
          {id: 'status', label: 'Status page', icon: ExternalLink, href: 'https://example.com/status', external: true},
          {id: 'report', label: 'Report the outage', run: () => {}},
        ]}
      >
        The connection to the accounting system is interrupted.
      </InfoBanner>
      <InfoBanner onDismiss={() => {}} italic={false}>
        Three entries were moved to the archive.
      </InfoBanner>
    </div>
  ),
}

/** `icon` replaces the icon of the tone; `icon={null}` shows none. */
export const CustomIcon: Story = {
  name: 'Custom icon and no icon',
  render: () => (
    <div className="flex flex-col gap-3">
      <InfoBanner tone="info" icon={Clock}>
        The report is scheduled for Monday, 08:00.
      </InfoBanner>
      <InfoBanner tone="success" icon={null}>
        All entries of this period are approved.
      </InfoBanner>
      <InfoBanner icon={Clock} italic={false}>
        Last synchronised 12 minutes ago.
      </InfoBanner>
    </div>
  ),
}
