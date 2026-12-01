// What the stories of the examples share: the state a page starts with.

import type {CollectionStart, UseCollectionOptions} from '../hooks/use-collection'
import type {CollectionDefaults} from '../lib/collection'

export interface ExampleStart extends CollectionStart {
  /** Ids of the rows selected at the start. */
  selection?: string[]
}

/**
 * The options that start a collection in a given state. `id` names the
 * collection and with it the place its saved views are stored, so every story
 * passes its own.
 */
export function startOptions<Row>(id: string, defaults: CollectionDefaults, start: ExampleStart = {}): Partial<UseCollectionOptions<Row>> {
  const {selection, ...snapshot} = start
  return {
    id,
    defaults,
    defaultSnapshot: snapshot,
    ...(selection === undefined ? {} : {defaultSelection: selection}),
  }
}
