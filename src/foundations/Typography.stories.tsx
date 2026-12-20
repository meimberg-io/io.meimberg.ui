// Foundations/Typography — typographic roles. Size and line height come from
// the `--type-*` variables in src/tokens/system.css; the roles are `@utility`
// classes, so variants work (`max-sm:caption`). They deliberately have no
// `text-` prefix so tailwind-merge doesn't dedupe them against colour classes.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {PageHeader} from './_Swatch'

const meta = {
  title: '01 Tokens/Typography',
  parameters: {layout: 'padded'},
} satisfies Meta

export default meta

type Story = StoryObj

interface Role {
  className: string
  /** Prefix of the size/leading variables, e.g. `--type-body`. */
  varPrefix: string
  spec: string
  purpose: string
}

const ROLES: Role[] = [
  {className: 'figure', varPrefix: '--type-figure', spec: '35 / 40 / 600, tabular', purpose: 'A key figure on a tile.'},
  {className: 'page-title', varPrefix: '--type-page-title', spec: '29 / 36 / 600', purpose: 'The title of a page (h1).'},
  {className: 'heading-1', varPrefix: '--type-heading-1', spec: '24 / 32 / 600', purpose: 'Title of a dialog or a sheet.'},
  {className: 'heading-2', varPrefix: '--type-heading-2', spec: '20 / 28 / 600', purpose: 'Heading of an area above its cards.'},
  {className: 'heading-3', varPrefix: '--type-heading-3', spec: '17 / 24 / 600', purpose: 'Card head: the anchor of a card, one step above its content.'},
  {className: 'body', varPrefix: '--type-body', spec: '14 / 20 / 400', purpose: 'Running text, values, list titles, inputs.'},
  {className: 'caption', varPrefix: '--type-caption', spec: '12 / 16 / 400', purpose: 'Labels, meta text, column heads, hints.'},
  {className: 'eyebrow', varPrefix: '--type-eyebrow', spec: '12 / 16 / 500, muted', purpose: 'Label of a group, e.g. a section of the sidebar. Sentence case, no letter-spacing.'},
  {className: 'micro', varPrefix: '--type-micro', spec: '10 / 12', purpose: 'Initials in a mark of 20 to 24 px only; never running text.'},
  {className: 'nano', varPrefix: '--type-nano', spec: '8 / 8', purpose: 'Initials in a mark of 16 px only; never running text.'},
]

const SAMPLE_TEXT = 'The quick brown fox jumps over the lazy dog 0123456789'

export const All: Story = {
  render: () => (
    <div style={{maxWidth: 900}}>
      <PageHeader
        title="Typography"
        lead="A modular scale of ratio 1.2 on 14 px (docs/gestaltung.md). Use these roles instead of Tailwind text-xs/sm/base/lg/xl; the lint rule `no-off-scale` reports those. Each role reads its size and line height from --type-<role>-size / --type-<role>-leading, so a brand can retune the scale by overriding those variables."
      />

      <div style={{display: 'flex', flexDirection: 'column', gap: 24}}>
        {ROLES.map(r => (
          <div
            key={r.className}
            style={{
              padding: 16,
              border: '1px solid var(--border)',
              borderRadius: 8,
              background: 'var(--card)',
            }}
          >
            <div style={{display: 'flex', justifyContent: 'space-between', gap: 16, marginBottom: 8}}>
              <code style={{fontSize: 13, fontWeight: 600, color: 'var(--primary-text)'}}>
                .{r.className}
              </code>
              <span style={{fontFamily: 'monospace', fontSize: 11, color: 'var(--muted-foreground)'}}>
                {r.varPrefix}-size / -leading · default {r.spec}
              </span>
            </div>
            <div className={r.className} style={{marginBottom: 8}}>{SAMPLE_TEXT}</div>
            <div style={{fontSize: 12, color: 'var(--muted-foreground)'}}>{r.purpose}</div>
          </div>
        ))}
      </div>

      <div style={{marginTop: 32, padding: 16, background: 'var(--surface-2)', borderRadius: 8, fontSize: 13, lineHeight: '20px'}}>
        <strong>Anti-pattern:</strong> <code>text-sm</code>, <code>text-base</code>, <code>text-lg</code>{' '}
        directly in page or feature code. Either an existing role fits, or the role is missing and
        should be added to the tokens and documented here.
      </div>
    </div>
  ),
}
