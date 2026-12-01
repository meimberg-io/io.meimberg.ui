// 01 Tokens/App tints — an app's own tint (`@utility tint-<name>`) next to the tints of the library: the roles
// `state-tinted`, `state-soft` and `state-solid` take it like any `tint-*`. The contract is in `src/tokens/README.md`.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {Tag} from '../atoms/Tag'
import {cn} from '../lib/cn'
import {Count} from '../particles/Count'
import {HARBOUR_CSS} from './_app-tint'
import {PageHeader} from './_Swatch'

const meta = {
  title: '01 Tokens/App tints',
  parameters: {layout: 'padded'},
} satisfies Meta

export default meta

type Story = StoryObj

const CHIP = 'inline-flex h-7 items-center gap-[7px] rounded-control border px-2.5 caption font-medium'

/**
 * `tint-harbour` is the app's own tint: `--role-c`, `--role-text` and `--role-on`, light and dark. Beside it a tint of
 * the library, to show that the roles do not tell them apart.
 */
export const AppTint: Story = {
  render: () => (
    <div className="max-w-3xl">
      <style>{HARBOUR_CSS}</style>
      <PageHeader
        title="App tint"
        lead="An app names its own tint with three properties. The roles state-tinted, state-soft and state-solid take it like tint-primary; the library never sees its name."
      />
      {(['tint-harbour', 'tint-context-teal'] as const).map(tint => (
        <div key={tint} className="grid grid-cols-[10rem_1fr] items-center gap-4 border-b border-border py-3">
          <span className="caption font-mono text-muted-foreground">{tint}</span>
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn(CHIP, 'state-tinted', tint)}>
              state-tinted
              <Count tone="inherit" value={4} />
            </span>
            <span className={cn(CHIP, 'border-transparent state-soft', tint)}>state-soft</span>
            <span className={cn(CHIP, 'border-transparent state-solid', tint)}>state-solid</span>
            <span className={cn('h-7 w-24 rounded-control', 'fill-tinted', tint)} />
          </div>
        </div>
      ))}
      <p className="body-sm mt-4 text-muted-foreground">
        A tag takes the tints of <code>ContextTint</code> only: a vocabulary of the library stays inside its nine colours.
      </p>
      <div className="mt-2 flex gap-2">
        <Tag label="Harbour" tint="sky" />
        <Tag label="Teal" tint="teal" />
      </div>
    </div>
  ),
}
