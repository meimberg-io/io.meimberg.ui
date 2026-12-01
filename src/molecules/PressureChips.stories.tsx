// The priority chips outside a toolbar: invented counts of a project's tasks.

import {useState} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {Card} from '../ui/card'
import {PressureChips, type PressureChipKey, type PressureChipsProps} from './PressureChips'

const meta: Meta<typeof PressureChips> = {
  title: '05 Molecules/PressureChips',
  component: PressureChips,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const base: PressureChipsProps = {
  label: 'Open tasks by priority',
  labels: {1: 'Urgent', 2: 'High', 3: 'Normal', 4: 'Low'},
  counts: {1: 2, 2: 7, 3: 14, 4: 0},
}

function Controlled(props: Partial<PressureChipsProps> & {initial?: PressureChipKey[]}) {
  const [pressed, setPressed] = useState<PressureChipKey[]>(props.initial ?? [])
  return <PressureChips {...base} {...props} pressed={pressed} onPressedChange={setPressed} />
}

/** One chip per level with its dot and number; pressed, a chip takes the tint of its level. The word is the tooltip. */
export const Default: Story = {render: () => <Controlled initial={[1]} />}

/** The 24 px tier for a tile, with an entry beside the levels that is no level of the scale. */
export const OnATile: Story = {
  render: () => (
    <Card className="w-80 p-4">
      <p className="mb-2 body-sm font-medium">Relaunch of the supplier portal</p>
      <Controlled size="compact" extra={[{key: 'done', label: 'Done', count: 31, tone: 'success'}]} initial={[2]} />
    </Card>
  ),
}

/** Without `onPressedChange` the chips only show their numbers. */
export const Readonly: Story = {render: () => <PressureChips {...base} />}
