// What the stories of the examples share: the state a page starts with and
// the density control.

import type {CollectionStart, UseCollectionOptions} from '../hooks/use-collection'
import type {CollectionDensity, CollectionState} from '../lib/collection'

export interface ExampleStart extends CollectionStart {
  /** Ids of the rows selected at the start. */
  selection?: string[]
  /** Replaces the density of the example. */
  density?: CollectionDensity
}

/**
 * The options that start a collection in a given state. `id` names the
 * collection and with it the place its saved views are stored, so every story
 * passes its own.
 */
export function startOptions<Row>(id: string, defaults: Partial<CollectionState>, start: ExampleStart = {}): Partial<UseCollectionOptions<Row>> {
  const {density, selection, ...snapshot} = start
  return {
    id,
    defaults: density === undefined ? defaults : {...defaults, density},
    defaultSnapshot: snapshot,
    ...(selection === undefined ? {} : {defaultSelection: selection}),
  }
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
