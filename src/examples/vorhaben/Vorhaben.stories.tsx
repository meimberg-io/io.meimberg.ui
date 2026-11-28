// The list of undertakings in the frame of the invented application. The
// stories differ in the state the collection starts with; each has its own
// collection id, so views saved in one story do not appear in another.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {exampleArgTypes, startOptions, storyDensity, type ExampleStart, type ExampleStoryArgs} from '../story-support'
import type {Undertaking} from './fields'
import {undertakingDefaults} from './views'
import {Vorhaben} from './Vorhaben'

const meta: Meta<ExampleStoryArgs> = {
  title: '06 Beispiele/Vorhaben',
  parameters: {layout: 'fullscreen'},
  argTypes: exampleArgTypes,
}
export default meta

type Story = StoryObj<ExampleStoryArgs>

const startedWith =
  (id: string, start: ExampleStart = {}): Story['render'] =>
  (args, {globals}) => {
    const density = storyDensity(args, globals)
    return <Vorhaben key={density ?? 'own'} options={startOptions<Undertaking>(`story-undertakings-${id}`, undertakingDefaults, {...start, density})} />
  }

// Every undertaking as a tile, the ones in focus first.
export const Default: Story = {
  render: startedWith('default'),
}

// The tile "Läuft" pressed: it set the status filter of the toolbar (R-06).
export const Active: Story = {
  render: startedWith('active', {state: {filters: [{field: 'status', operator: 'in', values: ['active']}]}}),
}

// One area, found through the pinned filter.
export const OneArea: Story = {
  render: startedWith('area', {state: {filters: [{field: 'context', operator: 'in', values: ['sales']}]}}),
}

// The search matches nothing: the grid shows its empty state, the zones stay (R-21, R-25).
export const FilteredEmpty: Story = {
  render: startedWith('empty', {state: {search: 'Jahresabschluss'}}),
}
