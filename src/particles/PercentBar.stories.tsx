import type {Meta, StoryObj} from '@storybook/react-vite'
import type {Tone} from '../lib/variants'
import {PercentBar} from './PercentBar'

const meta: Meta<typeof PercentBar> = {
  title: '03 Particles/PercentBar',
  component: PercentBar,
  parameters: {
    docs: {
      description: {
        component:
          'A share as a bar with its value as text beside it. Passive, the bar is hidden from assistive technology and the text carries the ' +
          'value; a `percent` field with `display: \'bar\'` reads through it in a field, a table cell and a KPI tile. With `label` or ' +
          '`aria-label` it stands alone as a `progressbar`. Above 1 the bar stays full.',
      },
    },
  },
  args: {share: 0.4, children: '40 %'},
  decorators: [
    Story => (
      <div className="w-64">
        <Story />
      </div>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof PercentBar>

export const Default: Story = {}

const TONES: Array<[Tone | undefined, number]> = [
  [undefined, 0.4],
  ['success', 1],
  ['warning', 0.85],
  ['destructive', 1.3],
  ['info', 0.2],
  ['neutral', 0.6],
]

export const Tones: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      {TONES.map(([tone, share]) => (
        <div key={tone ?? 'none'} className="body-sm flex flex-col gap-1">
          <span className="caption text-muted-foreground">{tone ?? 'no tone'}</span>
          <PercentBar share={share} tone={tone}>
            {Math.round(share * 100)} %
          </PercentBar>
        </div>
      ))}
    </div>
  ),
}

export const Empty: Story = {
  args: {share: null, children: '–'},
}

/** With `label` the bar stands alone: a `progressbar` named by the label above it, the value at the end of the line. */
export const WithLabel: Story = {
  name: 'With label (progress)',
  args: {share: 0.45, label: 'Progress', children: '45 %'},
}

/** `aria-label` without a visible label: a progressbar in a compact place. */
export const Standalone: Story = {
  args: {share: 0.7, 'aria-label': 'Delivered', tone: 'success', children: undefined},
}

/** `size="sm"`: a 2 px line, e.g. under the number of a table cell. */
export const Thin: Story = {
  args: {share: 0.6, size: 'sm', children: undefined},
}
