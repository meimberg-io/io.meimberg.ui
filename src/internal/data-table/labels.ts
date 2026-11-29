export interface DataTableLabels {
  /** Accessible name of the scrollable table area. */
  region: string
  selectAll: string
  selectRow: string
  selectGroup: string
  sortAscending: string
  sortDescending: string
  sortClear: string
  groupExpand: string
  groupCollapse: string
  /** `{count}` is the number of rows; used for every count except one. */
  rowCount: string
  /** `{count}` is the number of rows; used for a count of exactly one. */
  rowCountOne: string
  /** `{count}` is the number of rows of a group that goes on after them, e.g. before the next cursor. */
  rowCountAtLeast: string
  totals: string
  loading: string
  emptyTitle: string
  emptyDescription: string
  /** The empty state while filters or the search leave none of the rows there are. */
  noMatchesTitle: string
  noMatchesDescription: string
  errorTitle: string
  errorDescription: string
  retry: string
  /** `{field}` is the label of the column. */
  resizeColumn: string
  actionsColumn: string
  moreActions: string
  /** Accessible name of the menu of a group's actions. */
  groupActions: string
  /** Accessible name of a cell editor; `{field}` is the label of the column. */
  editCell: string
  /** Shown to screen readers while a value is being saved. */
  saving: string
  /** Prefix of the message of a failed save. */
  saveFailed: string
  noValue: string
  yes: string
  no: string
  /** Groups of a date field grouped by `due`. */
  dueOverdue: string
  dueToday: string
  dueThisWeek: string
  dueNextWeek: string
  dueLater: string
  /** Group of the rows without a date in a `due` or an `age` grouping. */
  dueNone: string
  /** Groups of a date field grouped by `age`. */
  ageToday: string
  ageYesterday: string
  ageThisWeek: string
  ageOlder: string
}

export const defaultLabels: DataTableLabels = {
  region: 'Data table',
  selectAll: 'Select all rows',
  selectRow: 'Select row',
  selectGroup: 'Select group',
  sortAscending: 'Sort ascending',
  sortDescending: 'Sort descending',
  sortClear: 'Clear sorting',
  groupExpand: 'Expand group',
  groupCollapse: 'Collapse group',
  rowCount: '{count} rows',
  rowCountOne: '{count} row',
  rowCountAtLeast: 'At least {count} rows',
  totals: 'Total',
  loading: 'Loading',
  emptyTitle: 'Nothing here yet',
  emptyDescription: 'There are no rows to show.',
  noMatchesTitle: 'No matches',
  noMatchesDescription: 'No row matches the filters and the search.',
  errorTitle: 'The data could not be loaded',
  errorDescription: 'Try again in a moment.',
  retry: 'Try again',
  resizeColumn: 'Resize column {field}',
  actionsColumn: 'Actions',
  moreActions: 'More actions',
  groupActions: 'Group actions',
  editCell: 'Edit {field}',
  saving: 'Saving',
  saveFailed: 'Not saved',
  noValue: 'No value',
  yes: 'Yes',
  no: 'No',
  dueOverdue: 'Overdue',
  dueToday: 'Today',
  dueThisWeek: 'This week',
  dueNextWeek: 'Next week',
  dueLater: 'Later',
  dueNone: 'No date',
  ageToday: 'Today',
  ageYesterday: 'Yesterday',
  ageThisWeek: 'This week',
  ageOlder: 'Older',
}

/** The row count in words, in the singular for exactly one row. */
export function rowCountLabel(labels: Pick<DataTableLabels, 'rowCount' | 'rowCountOne'>, count: number): string {
  return fillLabel(count === 1 ? labels.rowCountOne : labels.rowCount, {count})
}

/** The count of a group for assistive technology; a `partial` group counts at least that many. */
export function groupCountLabel(labels: Pick<DataTableLabels, 'rowCount' | 'rowCountOne' | 'rowCountAtLeast'>, count: number, partial: boolean | undefined): string {
  return partial === true ? fillLabel(labels.rowCountAtLeast, {count}) : rowCountLabel(labels, count)
}

/** Replaces `{name}` placeholders in a label. */
export function fillLabel(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match))
}
