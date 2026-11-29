export interface RowListLabels {
  /** Accessible name of the list when the caller gives none. */
  region: string
  selectRow: string
  selectGroup: string
  groupExpand: string
  groupCollapse: string
  /** `{count}` is the number of entries; used for every count except one. */
  rowCount: string
  /** `{count}` is the number of entries; used for a count of exactly one. */
  rowCountOne: string
  /** `{count}` is the number of entries of a group that goes on after them, e.g. before the next cursor. */
  rowCountAtLeast: string
  moreActions: string
  /** Accessible name of the menu of a group's actions. */
  groupActions: string
  loading: string
  emptyTitle: string
  emptyDescription: string
  /** The empty state while filters or the search leave none of the entries there are. */
  noMatchesTitle: string
  noMatchesDescription: string
  /** The menu item that moves an entry into another group; its submenu names the groups. */
  moveToGroup: string
  errorTitle: string
  errorDescription: string
  retry: string
}

export const defaultRowListLabels: RowListLabels = {
  region: 'List',
  selectRow: 'Select entry',
  selectGroup: 'Select group',
  groupExpand: 'Expand group',
  groupCollapse: 'Collapse group',
  rowCount: '{count} entries',
  rowCountOne: '{count} entry',
  rowCountAtLeast: 'At least {count} entries',
  moreActions: 'More actions',
  groupActions: 'Group actions',
  loading: 'Loading',
  emptyTitle: 'Nothing here yet',
  emptyDescription: 'There are no entries to show.',
  noMatchesTitle: 'No matches',
  noMatchesDescription: 'No entry matches the filters and the search.',
  moveToGroup: 'Move to',
  errorTitle: 'The data could not be loaded',
  errorDescription: 'Try again in a moment.',
  retry: 'Try again',
}
