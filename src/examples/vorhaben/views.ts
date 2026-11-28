// The one view the list of undertakings ships: tiles, the ones in focus
// first, then by progress.

import type {CollectionState, CollectionView} from '../../collection'

export const undertakingDefaults: Partial<CollectionState> = {
  viewType: 'tiles',
  grouping: 'focus',
  // The grouping field sorts descending, so the group in focus stands first.
  sort: [
    {field: 'focus', direction: 'desc'},
    {field: 'progress', direction: 'desc'},
  ],
}

export const undertakingViews: CollectionView[] = [{id: 'all', label: 'Alle Vorhaben', readonly: true, state: {}, pinnedFilters: ['status', 'context']}]
