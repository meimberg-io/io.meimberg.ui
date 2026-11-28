// Foundations/Motion — durations, curves and roles
// (src/particles/tokens/motion.css).

import type {Meta, StoryObj} from '@storybook/react-vite'
import {PageHeader, Section} from './_Swatch'

const meta = {
  title: '01 Particles/Tokens/Motion',
  parameters: {layout: 'padded'},
} satisfies Meta

export default meta

type Story = StoryObj

const DURATIONS = [
  {token: '--motion-duration-instant', value: '80 ms', purpose: 'Feedback on pointer and press.'},
  {token: '--motion-duration-fast', value: '120 ms', purpose: 'Leaving: a menu, tooltip or dialog closes.'},
  {token: '--motion-duration-base', value: '180 ms', purpose: 'Entering: a menu, popover or dialog opens.'},
  {token: '--motion-duration-slow', value: '260 ms', purpose: 'Sheets, side panels and layout that changes in place.'},
]

const CURVES = [
  {token: '--motion-ease-out', value: 'cubic-bezier(0.16, 1, 0.3, 1)', purpose: 'Entering: fast start, soft landing.'},
  {token: '--motion-ease-in', value: 'cubic-bezier(0.4, 0, 1, 1)', purpose: 'Leaving: gets out of the way.'},
  {token: '--motion-ease-in-out', value: 'cubic-bezier(0.4, 0, 0.2, 1)', purpose: 'Moving within the page.'},
]

const ROLES = [
  {utility: 'motion-feedback', purpose: 'Colour, border, shadow and opacity on hover, focus and press.'},
  {utility: 'motion-overlay', purpose: 'Menus, popovers, tooltips and dialogs; timing by data-state.'},
  {utility: 'motion-panel', purpose: 'Sheets and side panels.'},
  {utility: 'motion-layout', purpose: 'A column that collapses, a panel that pushes content.'},
  {utility: 'motion-move', purpose: 'A chevron that turns, a thumb that slides.'},
]

function Rows({rows}: {rows: {name: string; value?: string; purpose: string}[]}) {
  return (
    <div className="flex flex-col gap-2">
      {rows.map(row => (
        <div key={row.name} className="grid grid-cols-[260px_240px_1fr] items-baseline gap-4">
          <code className="body-sm font-semibold text-primary-text">{row.name}</code>
          <span className="caption font-mono text-muted-foreground">{row.value ?? ''}</span>
          <span className="body-sm">{row.purpose}</span>
        </div>
      ))}
    </div>
  )
}

export const Tokens: Story = {
  render: () => (
    <div style={{maxWidth: 1000}}>
      <PageHeader
        title="Motion"
        lead="Only opacity and position move. Leaving is faster than entering. Nothing in the flow of work takes longer than 300 ms. Data appears without an effect."
      />
      <Section title="Durations">
        <Rows rows={DURATIONS.map(d => ({name: d.token, value: d.value, purpose: d.purpose}))} />
      </Section>
      <Section title="Curves">
        <Rows rows={CURVES.map(c => ({name: c.token, value: c.value, purpose: c.purpose}))} />
      </Section>
      <Section title="Roles" hint="Components use these utilities instead of raw duration-* and ease-* classes.">
        <Rows rows={ROLES.map(r => ({name: r.utility, purpose: r.purpose}))} />
      </Section>
    </div>
  ),
}
