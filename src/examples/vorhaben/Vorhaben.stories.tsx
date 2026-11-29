// The list of undertakings in the frame of the invented application. The
// stories differ in the state the collection starts with; each has its own
// collection id, so views saved in one story do not appear in another. A
// click on a tile opens the detail page of the undertaking; its back link
// returns to the list in the state it was left in, as the address would keep
// it in an application.

import {useState} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import type {UseCollectionOptions} from '../../hooks/use-collection'
import type {CollectionSnapshot} from '../../lib/collection'
import {exampleArgTypes, startOptions, storyDensity, type ExampleStart, type ExampleStoryArgs} from '../story-support'
import type {Undertaking} from './fields'
import {undertakingDefaults} from './views'
import {Vorhaben} from './Vorhaben'
import {VorhabenDetail} from './VorhabenDetail'

const meta: Meta<ExampleStoryArgs> = {
  title: '06 Beispiele/Vorhaben',
  parameters: {layout: 'fullscreen'},
  argTypes: exampleArgTypes,
}
export default meta

type Story = StoryObj<ExampleStoryArgs>

/** The list, and the detail of the undertaking whose tile was clicked. */
function ListWithDetail({options}: {options: Partial<UseCollectionOptions<Undertaking>>}) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [snapshot, setSnapshot] = useState<CollectionSnapshot | null>(null)
  if (openId !== null) return <VorhabenDetail key={openId} undertakingId={openId} back={{label: 'Vorhaben', onClick: () => setOpenId(null)}} />
  return (
    <Vorhaben
      options={{...options, defaultSnapshot: snapshot === null ? options.defaultSnapshot : {view: snapshot.view ?? undefined, state: snapshot.state, page: snapshot.page}, onSnapshotChange: next => setSnapshot(next)}}
      onOpen={undertaking => setOpenId(undertaking.id)}
    />
  )
}

const startedWith =
  (id: string, start: ExampleStart = {}): Story['render'] =>
  (args, {globals}) => {
    const density = storyDensity(args, globals)
    return <ListWithDetail key={density ?? 'own'} options={startOptions<Undertaking>(`story-undertakings-${id}`, undertakingDefaults, {...start, density})} />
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
