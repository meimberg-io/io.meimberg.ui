import type {Meta, StoryObj} from '@storybook/react-vite'
import {Chip} from '../atoms/Chip'
import {Button} from '../atoms/Button'
import {Count} from './Count'
import {Flame, ListFilter} from './icons'

const meta: Meta<typeof Count> = {
  title: '03 Particles/Count',
  component: Count,
  parameters: {
    docs: {
      description: {
        component:
          'The one counter: a number on a surface drawn from its own text colour, so it reads the same on white, grey and tinted ' +
          'ground. `form="free"` is a small surface beside a label; `form="flush"` is a compartment at the right edge of a bordered ' +
          'control, with a hairline on its left. `tone="inherit"` takes the colour of its element.',
      },
    },
  },
  args: {value: 12},
  argTypes: {
    form: {control: 'inline-radio', options: ['free', 'flush']},
    tone: {control: 'inline-radio', options: ['muted', 'inherit']},
  },
}
export default meta

type Story = StoryObj<typeof Count>

export const Free: Story = {}

/** A number above `max` reads "<max>+"; `atLeast` marks a lower bound, `sign` what is left over. */
export const Numbers: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Count value={0} />
      <Count value={7} />
      <Count value={128} />
      <Count value={120} max={99} />
      <Count value={40} atLeast />
      <Count value={3} sign />
    </div>
  ),
}

/** One form on every ground: white, grey and a tinted band. */
export const OnEveryGround: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 rounded-md bg-background p-3 body-sm">Open <Count value={12} /></div>
      <div className="flex items-center gap-2 rounded-md surface-sunken p-3 body-sm">Open <Count value={12} /></div>
      <div className="flex items-center gap-2 rounded-md state-soft tint-primary p-3 body-sm">Open <Count value={12} tone="inherit" /></div>
      <div className="flex items-center gap-2 rounded-md bg-pressure-1-soft p-3 body-sm text-pressure-1-text">Late <Count value={4} tone="inherit" /></div>
    </div>
  ),
}

export const Tones: Story = {
  render: () => (
    <div className="flex flex-col gap-2 body-sm">
      <div className="flex items-center gap-2 text-foreground">Muted <Count value={5} /></div>
      <div className="flex items-center gap-2 text-success-text">Inherit <Count value={5} tone="inherit" /></div>
      <div className="flex items-center gap-2 text-destructive-text">Inherit <Count value={5} tone="inherit" /></div>
    </div>
  ),
}

/** A compartment flush to the right edge of a bordered control; it reaches over the padding of the control. */
export const Flush: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="outline" size="sm" icon={ListFilter}>
        Filter
        <Count form="flush" value={3} />
      </Button>
      <Chip>
        Open
        <Count form="flush" value={12} />
      </Chip>
      <Chip active icon={Flame} count={4}>
        Urgent
      </Chip>
      <Chip active tone="destructive" count={2}>
        Late
      </Chip>
    </div>
  ),
}
