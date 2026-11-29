import type {Meta, StoryObj} from '@storybook/react-vite'
import type {Tone} from '../lib/variants'
import {PercentBar} from './PercentBar'

const meta: Meta<typeof PercentBar> = {
  title: '02 Atoms/PercentBar',
  component: PercentBar,
  parameters: {
    docs: {
      description: {
        component:
          'A share as a passive bar with its value as text beside it. The bar is hidden from assistive technology; the text carries the ' +
          'value. Above 1 the bar stays full. A `percent` field with `display: \'bar\'` reads through it in a field, a table cell and a KPI tile.',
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
