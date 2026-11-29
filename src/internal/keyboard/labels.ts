// What the fixed shortcuts of the page types do, as the shortcut overview
// names them, and the headings the command palette groups the actions of a
// page under. Read with `useLabels('shortcuts', DEFAULT_SHORTCUT_LABELS)`.

export interface ShortcutLabels {
  /** Group of the overview: keys of the whole app. */
  general: string
  /** Group of the overview: the fixed keys of the page in front. */
  page: string
  /** Group of the overview: the app's own actions with a shortcut. */
  actions: string
  palette: string
  overview: string
  sidebar: string
  search: string
  filter: string
  nextRow: string
  previousRow: string
  selectRow: string
  openRow: string
  openFully: string
  closeDetail: string
  nextRecord: string
  previousRecord: string
  back: string
  save: string
  submit: string
  cancel: string
  /** Palette heading of the actions in the page header. */
  pageActions: string
  /** Palette heading of the actions of the list in its toolbar. */
  listActions: string
  /** Palette heading of the bulk actions: `{count}` selected entries. */
  selection: string
  /** Palette heading of the actions of the entry under the focus or open in the detail. */
  entry: string
}

export const DEFAULT_SHORTCUT_LABELS: ShortcutLabels = {
  general: 'General',
  page: 'This page',
  actions: 'Actions',
  palette: 'Open the command palette',
  overview: 'Show keyboard shortcuts',
  sidebar: 'Show or hide the sidebar',
  search: 'Search',
  filter: 'Add a filter',
  nextRow: 'Next entry',
  previousRow: 'Previous entry',
  selectRow: 'Select the entry',
  openRow: 'Open the entry',
  openFully: 'Open the entry fully',
  closeDetail: 'Close the detail',
  nextRecord: 'Next record',
  previousRecord: 'Previous record',
  back: 'Back',
  save: 'Save',
  submit: 'Submit',
  cancel: 'Cancel',
  pageActions: 'Page',
  listActions: 'List',
  selection: 'Selection ({count})',
  entry: 'Entry',
}
