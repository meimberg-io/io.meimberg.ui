// Foundations/Spacing — the Tailwind v4 spacing scale. Tailwind derives every
// step from `--spacing: 0.25rem` (unchanged here): `gap-1` = 4 px, `gap-2` =
// 8 px, … = N × 4 px. The page shows the common steps as boxes so the visual
// effect is obvious at a glance.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {PageHeader} from './_Swatch'

const meta = {
  title: '01 Tokens/Spacing',
  parameters: {layout: 'padded'},
} satisfies Meta

export default meta

type Story = StoryObj

interface Step {
  /** Tailwind step index (e.g. `2` for `gap-2`). */
  step: number
  /** What the step is typically used for. */
  note: string
}

const STEPS: Step[] = [
  {step: 0.5, note: 'Inside a control only: a segment in its track'},
  {step: 1, note: 'Icon to text in a pill; chips in a toolbar group'},
  {step: 1.5, note: 'Inside a control only: icon to label of a button or chip'},
  {step: 2, note: 'Label to field; chip to chip; wrapped lines of a row'},
  {step: 3, note: 'Field to field; parts of a card'},
  {step: 4, note: 'Inset of a card; tile to tile'},
  {step: 6, note: 'Card to card; group to group'},
  {step: 8, note: 'Page margin; area to area; page head to content'},
  {step: 12, note: 'Empty states, large sections'},
  {step: 16, note: 'Hero spacing'},
]

export const All: Story = {
  render: () => (
    <div style={{maxWidth: 900}}>
      <PageHeader
        title="Spacing"
        lead="The ten steps of the 4 px grid (docs/gestaltung.md): 2, 4, 6, 8, 12, 16, 24, 32, 48, 64 px; 2 and 6 only inside a control. The lint rule `no-off-scale` reports every other step."
      />

      <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
        {STEPS.map(s => (
          <div key={s.step} style={{display: 'flex', alignItems: 'center', gap: 24}}>
            <div style={{minWidth: 80, fontFamily: 'monospace', fontSize: 13, fontWeight: 600}}>
              gap-{s.step}
            </div>
            <div style={{minWidth: 60, fontFamily: 'monospace', fontSize: 11, color: 'var(--muted-foreground)'}}>
              {s.step * 4}px
            </div>
            <div
              style={{
                background: 'var(--primary)',
                height: 24,
                width: `${s.step * 4 * 4}px`,
                maxWidth: 240,
                borderRadius: 4,
              }}
            />
            <div style={{fontSize: 13, color: 'var(--foreground)'}}>{s.note}</div>
          </div>
        ))}
      </div>

      <div style={{marginTop: 40, padding: 16, background: 'var(--surface-2)', borderRadius: 8, fontSize: 13, lineHeight: '20px'}}>
        <strong>Convention:</strong> steps above 12 (= 48 px) are rare — most page layouts use
        gap-2 to gap-6. Larger values (gap-16, gap-24) are a signal to rethink the layout itself
        (split into page sections instead of huge margins).
      </div>
    </div>
  ),
}
