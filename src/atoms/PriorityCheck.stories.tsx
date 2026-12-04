import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {PRESSURES, type Pressure} from '../lib/visual-language'
import {PriorityCheck, type PriorityCheckState} from './PriorityCheck'

const meta: Meta<typeof PriorityCheck> = {
  title: '04 Atoms/PriorityCheck',
  component: PriorityCheck,
  parameters: {
    docs: {
      description: {
        component:
          'The circle a task is ticked off with. Its colour is the priority on the pressure scale, its fill the status: a light ' +
          'fill while open, half filled in progress, a dashed ring while it waits, filled with a white check once done. With ' +
          '`onCheckedChange` a check box (Space and Enter); without it only reads. 20 in a row, 28 in the head of a record.',
      },
    },
  },
  args: {pressure: 2, state: 'open', label: 'Protokoll verschicken'},
}

export default meta
type Story = StoryObj<typeof PriorityCheck>

function Toggle({pressure, size}: {pressure: Pressure; size?: 20 | 28}) {
  const [state, setState] = useState<PriorityCheckState>('open')
  return <PriorityCheck pressure={pressure} state={state} size={size} label="Zum Ausprobieren abhaken" onCheckedChange={checked => setState(checked ? 'done' : 'open')} />
}

/** Tick it off: the circle fills and the check springs in. */
export const Interactive: Story = {
  render: () => <Toggle pressure={2} />,
}

/** The four levels of priority. */
export const Priorities: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      {PRESSURES.map(pressure => (
        <Toggle key={pressure} pressure={pressure} />
      ))}
    </div>
  ),
}

/** Open, in progress, waiting and done. */
export const States: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      {(['open', 'progress', 'waiting', 'done'] as const).map(state => (
        <PriorityCheck key={state} pressure={4} state={state} label={state} />
      ))}
    </div>
  ),
}

/** In the head of a record. */
export const Large: Story = {
  render: () => <Toggle pressure={1} size={28} />,
}
