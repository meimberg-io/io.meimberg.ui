// Foundations/Radius — border radius scale. Every step derives from
// `--radius` (src/tokens/brand.css), so changing that one token rescales
// the whole UI.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {PageHeader} from './_Swatch'

const meta = {
  title: '01 Tokens/Radius',
  parameters: {layout: 'padded'},
} satisfies Meta

export default meta

type Story = StoryObj

interface Step {
  className: string
  cssVar: string
  computed: string
  purpose: string
}

const STEPS: Step[] = [
  {className: 'rounded-none', cssVar: '0', computed: '0', purpose: 'Hard edges: a table cell, a flush strip.'},
  {className: 'rounded-sm', cssVar: '--radius-sm', computed: 'var(--radius) × 0.5 = 4px', purpose: 'Marks inside an element: checkbox, count, a tile up to 24 px.'},
  {className: 'rounded-md', cssVar: '--radius-md', computed: 'var(--radius) = 8px', purpose: 'Controls: buttons, fields, chips, menu items.'},
  {className: 'rounded-control', cssVar: '--radius-control', computed: 'var(--radius) = 8px', purpose: 'The role of every control (field-shell, chip, trigger).'},
  {className: 'rounded-lg', cssVar: '--radius-lg', computed: 'var(--radius) × 1.5 = 12px', purpose: 'Cards, toolbars, popovers, menus.'},
  {className: 'rounded-card', cssVar: '--radius-card', computed: 'var(--radius) × 1.5 = 12px', purpose: 'The role of every card and bar.'},
  {className: 'rounded-xl', cssVar: '--radius-xl', computed: 'var(--radius) × 2 = 16px', purpose: 'Dialogs, sheets, large surfaces.'},
  {className: 'rounded-full', cssVar: '9999px', computed: '9999px', purpose: 'Pills, tags, avatars, switches.'},
]

export const All: Story = {
  render: () => (
    <div style={{maxWidth: 900}}>
      <PageHeader
        title="Radius"
        lead="Border radius scale. The base is --radius: 0.5rem (8 px); sm, md, lg and xl are derived from it as × 0.5, × 1, × 1.5 and × 2. Nested shapes: the outer radius is the inner one plus the gap between them. Changing --radius shifts every step proportionally — set it once, globally, as part of a brand."
      />

      <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
        {STEPS.map(s => (
          <div
            key={s.className}
            style={{
              display: 'grid',
              gridTemplateColumns: '120px 80px 1fr 260px',
              gap: 16,
              alignItems: 'center',
              padding: 12,
              border: '1px solid var(--border)',
              borderRadius: 8,
              background: 'var(--card)',
            }}
          >
            <code style={{fontSize: 13, fontWeight: 600, color: 'var(--primary-text)'}}>
              {s.className}
            </code>
            <div
              className={s.className}
              style={{
                width: 56,
                height: 56,
                background: 'var(--surface-3)',
                border: '1px solid var(--border)',
              }}
            />
            <div style={{fontSize: 13, color: 'var(--foreground)'}}>{s.purpose}</div>
            <div style={{fontFamily: 'monospace', fontSize: 11, color: 'var(--muted-foreground)'}}>
              {s.cssVar} → {s.computed}
            </div>
          </div>
        ))}
      </div>
    </div>
  ),
}
