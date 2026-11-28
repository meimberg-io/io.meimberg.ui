// What the stories and tests of the examples share: the state a page starts
// with. An application keeps the snapshot of a collection in the address
// (`useUrlCollection`); a story keeps it here and hands it to the page the
// same way, through the options of the collection.

import {useMemo, useState} from 'react'
import type {UseCollectionOptions} from '../hooks/use-collection'
import {resolveViewState} from '../lib/collection'
import type {CollectionDensity, CollectionSnapshot, CollectionState, CollectionView} from '../lib/collection'

export interface ExampleStart {
  /** Id of the view the page opens with. Default: the first view. */
  view?: string
  /** State on top of that view; anything here makes the view count as changed. */
  state?: Partial<CollectionState>
  /** Replaces the density of the example. */
  density?: CollectionDensity
}

/**
 * The options that start a collection in a given state. `id` names the
 * collection and with it the place its saved views are stored, so every story
 * passes its own.
 */
export function useStartOptions<Row>(
  id: string,
  views: CollectionView[],
  defaults: Partial<CollectionState>,
  start: ExampleStart = {},
): Partial<UseCollectionOptions<Row>> {
  const {density} = start
  const under = useMemo(() => (density === undefined ? defaults : {...defaults, density}), [defaults, density])
  const [snapshot, setSnapshot] = useState<CollectionSnapshot>(() => {
    const view = views.find(entry => entry.id === start.view) ?? views[0]
    return {view: view?.id ?? null, state: {...resolveViewState(view, under), ...start.state}, page: 1}
  })
  return useMemo(() => ({id, defaults: under, snapshot, onSnapshotChange: setSnapshot}), [id, under, snapshot])
}

/** Story controls every example offers. */
export interface ExampleStoryArgs {
  /** Forces a density; without it the example keeps its own unless the toolbar of the Storybook is set to compact. */
  density?: CollectionDensity
}

export const exampleArgTypes = {
  density: {
    control: 'inline-radio',
    options: ['comfortable', 'compact'],
    description: 'Density of the list; default: the density of the example.',
  },
} as const

/** The density a story renders in: the control, else the toolbar when it is set to compact, else the example's own. */
export function storyDensity(args: ExampleStoryArgs, globals: Record<string, unknown>): CollectionDensity | undefined {
  return args.density ?? (globals.density === 'compact' ? 'compact' : undefined)
}
