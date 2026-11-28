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
  /** `{count}` is the number of rows. */
  rowCount: string
  totals: string
  loading: string
  emptyTitle: string
  emptyDescription: string
  errorTitle: string
  errorDescription: string
  retry: string
  /** `{field}` is the label of the column. */
  resizeColumn: string
  actionsColumn: string
  moreActions: string
  noValue: string
  yes: string
  no: string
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
  totals: 'Total',
  loading: 'Loading',
  emptyTitle: 'Nothing here yet',
  emptyDescription: 'There are no rows to show.',
  errorTitle: 'The data could not be loaded',
  errorDescription: 'Try again in a moment.',
  retry: 'Try again',
  resizeColumn: 'Resize column {field}',
  actionsColumn: 'Actions',
  moreActions: 'More actions',
  noValue: 'No value',
  yes: 'Yes',
  no: 'No',
}

/** Replaces `{name}` placeholders in a label. */
export function fillLabel(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match))
}
