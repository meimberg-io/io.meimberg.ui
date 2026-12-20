// English default labels of the zones of a list page. The organisms export the
// types; the shared parts (filter editor, display panel) read the same sets.

import type {DateRangePresetLabels} from '../../atoms/DateRangePicker'

export interface ViewTabsLabels {
  /** Accessible name of the tab list. */
  tabs: string
  /** Read after the label of the active tab when the state deviates from the view. */
  changed: string
  /** Accessible name of the group of actions next to the tabs. */
  actions: string
  reset: string
  save: string
  saveAs: string
  /** Label of the name field in the forms for "Save as…" and "Rename". */
  viewName: string
  /** Submit button of the "Save as…" form. */
  create: string
  /** Submit button of the "Rename" form. */
  applyRename: string
  cancel: string
  rename: string
  delete: string
  /** Title of the question before a view is deleted; `{view}` is its label. */
  deleteTitle: string
  deleteDescription: string
  /** The button that deletes the view. */
  deleteConfirm: string
  /** Trigger of the menu that holds the tabs that do not fit. */
  more: string
  /** Read after the label of a tab that shows its number of rows; `{count}` is that number. Used for every count except one. */
  rowCount: string
  /** Used for a count of exactly one. */
  rowCountOne: string
  /** Menu item of a view that makes it the view the list opens with for this user; checked on the default view. */
  setDefault: string
}

export const defaultViewTabsLabels: ViewTabsLabels = {
  tabs: 'Views',
  changed: 'changed',
  actions: 'Changes to the view',
  reset: 'Discard changes',
  save: 'Save to this view',
  saveAs: 'Save as new view…',
  viewName: 'Name of the view',
  create: 'Save view',
  applyRename: 'Rename',
  cancel: 'Cancel',
  rename: 'Rename',
  delete: 'Delete',
  deleteTitle: 'Delete the view "{view}"?',
  deleteDescription: 'The view is removed for good. The rows it shows are not affected.',
  deleteConfirm: 'Delete view',
  more: 'More',
  rowCount: '{count} rows',
  rowCountOne: '{count} row',
  setDefault: 'Default view',
}

export interface FilterMenuLabels {
  trigger: string
  /** Added to the accessible name of the trigger; `{count}` is the number of conditions. */
  activeCount: string
  /** Accessible name of the list of fields. */
  fields: string
  searchFields: string
  noFields: string
  back: string
  /** Accessible name of the operator choice. */
  operator: string
  from: string
  to: string
  clear: string
  /** Hint on a field that waits for another one; `{field}` is the label of that field. */
  dependsOn: string
  searchValues: string
  noValues: string
  loading: string
  loadError: string
  retry: string
  /** Accessible name of the group of date presets. */
  presets: string
  textPlaceholder: string
  /** Value of a pinned control that carries several conditions; `{count}` is their number. */
  conditions: string
  /** Read after the label of a filter chip that shows its number of rows; `{count}` is that number. Used for every count except one. */
  chipCount: string
  /** Used for a count of exactly one. */
  chipCountOne: string
  /** The chip of a date filter for every day before today. */
  chipOverdue: string
  /** The chip of a date filter for the rows without a date. */
  chipNoDate: string
  /** The switch of a field with `role: 'done'`: on it shows the finished rows. */
  chipDone: string
  /** Heading of the conditions the active view always applies (`baseFilters`); `{view}` is the label of the view. */
  ofView: string
  /** Hint below the values of a filter that takes a limited number of them; `{count}` is that number. */
  maxValues: string
  /** The entry of a quick filter that takes one value and clears it: every row. */
  all: string
}

export const defaultFilterMenuLabels: FilterMenuLabels = {
  trigger: 'Filter',
  activeCount: '{count} active',
  fields: 'Fields',
  searchFields: 'Search fields…',
  noFields: 'No field matches',
  back: 'Back to the fields',
  operator: 'Condition',
  from: 'From',
  to: 'To',
  clear: 'Clear filter',
  dependsOn: 'Set {field} first',
  searchValues: 'Search…',
  noValues: 'No values',
  loading: 'Loading…',
  loadError: 'The values could not be loaded',
  retry: 'Try again',
  presets: 'Quick ranges',
  textPlaceholder: 'Text…',
  conditions: '{count} conditions',
  chipCount: '{count} rows',
  chipCountOne: '{count} row',
  chipOverdue: 'Overdue',
  chipNoDate: 'No date',
  chipDone: 'Done',
  ofView: 'Always in "{view}"',
  maxValues: 'At most {count}',
  all: 'All',
}

export interface DisplayMenuLabels {
  trigger: string
  viewType: string
  grouping: string
  /** The choice for no grouping and for no sorting. */
  none: string
  sorting: string
  /** Accessible name of the field choice of a sort level; `{level}` is 1 or 2. */
  sortField: string
  /** Accessible name of the direction choice of a sort level; `{level}` is 1 or 2. */
  sortDirection: string
  ascending: string
  descending: string
  addSort: string
  columns: string
  showAllColumns: string
  /** Placeholder and accessible name of the search of the column choice. */
  searchColumns: string
  /** Shown when no column matches the search. */
  noColumnMatches: string
  /** Title of the built-in option for the format of duration fields. */
  durationFormat: string
  /** Durations as hours and minutes, e.g. 1:30. */
  durationHm: string
  /** Durations as decimal hours, e.g. 1.5. */
  durationDecimal: string
}

export const defaultDisplayMenuLabels: DisplayMenuLabels = {
  trigger: 'Display',
  viewType: 'View as',
  grouping: 'Grouping',
  none: 'None',
  sorting: 'Sorting',
  sortField: 'Sort level {level}',
  sortDirection: 'Direction of sort level {level}',
  ascending: 'Ascending',
  descending: 'Descending',
  addSort: 'Add a second level',
  columns: 'Columns',
  showAllColumns: 'Show all',
  searchColumns: 'Search columns…',
  noColumnMatches: 'No column matches',
  durationFormat: 'Duration format',
  durationHm: 'Hours:minutes',
  durationDecimal: 'Decimal',
}

export interface ToolbarLabels {
  /** Accessible name of the group of pinned filters and the filter menu. */
  filters: string
  /** Accessible name of the group of actions. */
  actions: string
  /** The one button of a narrow screen, and the title of the sheet it opens. */
  filterAndDisplay: string
  /** Read below the title of the sheet. */
  sheetDescription: string
  filterSection: string
  displaySection: string
  /** The number of matches with `showCount`; `{count}` is the number. Used for every count except one. */
  matchCount: string
  /** The same for exactly one match. */
  matchCountOne: string
  /** The number of matches while filters or the search reduce the rows; `{total}` is the number of all rows. */
  matchCountOf: string
  /** The menu at the end of the quick filters that holds those without room in the row. */
  moreFilters: string
  /** The magnifier that opens the search in the secondary area of the toolbar; also the name of the search field. */
  search: string
  /** Accessible name of the grouping above the list. */
  grouping: string
  /** Accessible name of the view types above the list (`ListPage viewTypeControl`). */
  viewType: string
  /** Accessible name of the sorting menu above the list (`ListPage sortOptions`). */
  sort: string
  /** The sorting menu's trigger while no option matches the sorting in force. */
  sortCustom: string
  /** The grouping that does not group. */
  groupFlat: string
  /** The grouping by a field; `{field}` is the label of the field. */
  groupBy: string
}

export const defaultToolbarLabels: ToolbarLabels = {
  filters: 'Filters',
  actions: 'Actions',
  filterAndDisplay: 'Filter and display',
  sheetDescription: 'Filters and display settings of this list',
  filterSection: 'Filter',
  displaySection: 'Display',
  matchCount: '{count} results',
  matchCountOne: '{count} result',
  matchCountOf: '{count} of {total}',
  moreFilters: 'More filters',
  search: 'Search',
  grouping: 'Grouping',
  viewType: 'View',
  sort: 'Sorting',
  sortCustom: 'Custom sorting',
  groupFlat: 'None',
  groupBy: 'By {field}',
}

export interface FilterRowLabels {
  /** Accessible name of the row. */
  region: string
  /** Accessible name of a chip's remove button; `{filter}` is the chip's text. */
  remove: string
  /** Prefix of the sort chip. */
  sort: string
  ascending: string
  descending: string
  removeSort: string
  /** Prefix of the search chip. */
  search: string
  removeSearch: string
  clearAll: string
}

export const defaultFilterRowLabels: FilterRowLabels = {
  region: 'Active filters',
  remove: 'Remove filter: {filter}',
  sort: 'Sorted by',
  ascending: 'ascending',
  descending: 'descending',
  removeSort: 'Remove sorting',
  search: 'Search',
  removeSearch: 'Clear search',
  clearAll: 'Clear all',
}

export interface BulkActionBarLabels {
  /** Accessible name of the bar. */
  region: string
  /** `{count}` is the number of selected rows. */
  selected: string
  clear: string
  moreActions: string
}

export const defaultBulkActionBarLabels: BulkActionBarLabels = {
  region: 'Bulk actions',
  selected: '{count} selected',
  clear: 'Clear selection',
  moreActions: 'More actions',
}

export interface ListFooterLabels {
  /** `{count}` is the number of rows; used for every count except one. */
  rowCount: string
  /** Used for a count of exactly one. */
  rowCountOne: string
  /** Filters reduce the rows: `{count}` of `{total}`. */
  rowCountOf: string
  /** Accessible name of the list of sums. */
  aggregates: string
  sum: string
  average: string
  min: string
  max: string
  count: string
  /** Accessible name of the paging controls. */
  paging: string
  /** `{page}` of `{pages}`. */
  page: string
  previousPage: string
  nextPage: string
  /** Cursor paging: the button that loads the next rows. */
  loadMore: string
  /** Cursor paging: the button that shows the rows from the first one, when the list starts further on. */
  loadFromStart: string
  /** Cursor paging while more rows follow: `{count}` is the number of rows loaded. */
  rowCountLoaded: string
}

export const defaultListFooterLabels: ListFooterLabels = {
  rowCount: '{count} rows',
  rowCountOne: '{count} row',
  rowCountOf: '{count} of {total} rows',
  aggregates: 'Totals',
  sum: 'Sum',
  average: 'Average',
  min: 'Minimum',
  max: 'Maximum',
  count: 'Count',
  paging: 'Pages',
  page: 'Page {page} of {pages}',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  loadMore: 'Load more',
  loadFromStart: 'Show from the start',
  rowCountLoaded: '{count} rows loaded',
}

export interface ListAsideLabels {
  /** Accessible name of the toggle while the panel is closed; `{title}` is the panel's title. */
  open: string
  /** Accessible name of the toggle while the panel is open. */
  close: string
}

export const defaultListAsideLabels: ListAsideLabels = {
  open: 'Show {title}',
  close: 'Hide {title}',
}

export interface CollectionBreakdownLabels {
  /** Row for the rows without a value. */
  noValue: string
  /** Shown when no row carries a value. */
  empty: string
  yes: string
  no: string
}

export const defaultCollectionBreakdownLabels: CollectionBreakdownLabels = {
  noValue: 'No value',
  empty: 'Nothing to break down',
  yes: 'Yes',
  no: 'No',
}

/** English labels of the date presets; an app-wide language package answers them under `dateRangePicker`. */
export const defaultDatePresetLabels: DateRangePresetLabels = {
  today: 'Today',
  thisWeek: 'This week',
  nextWeek: 'Next week',
  lastWeek: 'Last week',
  thisMonth: 'This month',
  lastMonth: 'Last month',
  thisQuarter: 'This quarter',
  thisYear: 'This year',
  last30Days: 'Last 30 days',
}

/** Replaces `{name}` placeholders in a label. */
export function fillLabel(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match))
}
