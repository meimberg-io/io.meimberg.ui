// Owned by area layout — add exports of components in this area here.
export * from '../atoms/Donut'
export * from '../molecules/InfoBanner'
export * from '../layout/PageContainer'
export * from '../layout/ScrollableContent'
export * from '../atoms/SearchInput'
export * from '../particles/Sparkline'
export * from '../atoms/ActionButton'
export * from '../atoms/ActionMenu'
export * from '../molecules/CardActions'
export * from '../molecules/CollapsibleSection'
export * from '../molecules/EmptyState'
export * from '../atoms/FieldValue'
export * from '../molecules/KpiTile'
export * from '../organisms/MetaRow'
export * from '../organisms/PageHeader'
export * from '../molecules/SectionCardHeader'
export * from '../molecules/SelectedItemsBar'
export * from '../templates/AppShell'
export * from '../organisms/AppSidebar'
export * from '../molecules/Breadcrumbs'
export * from '../organisms/CollectionList'
export * from '../organisms/CollectionSection'
export * from '../organisms/CollectionTable'
export * from '../organisms/CollectionTiles'
export * from '../organisms/Dashlet'
export * from '../organisms/DataTable'
export * from '../organisms/RowList'
export * from '../hooks/list-page-context'
export * from '../templates/ListPage'
export * from '../templates/ListPageSkeleton'
export * from '../templates/Page'
export * from '../templates/SubNavLayout'
export * from '../molecules/UserMenu'
export * from '../templates/route-error-state'
export * from '../templates/NotFoundState'
export * from '../templates/NoAccessState'
export * from '../templates/SingleCardPage'
export * from '../organisms/BulkActionBar'
export * from '../organisms/CollectionBreakdown'
export * from '../organisms/DisplayMenu'
export * from '../molecules/FilterChips'
export * from '../molecules/FilterMenu'
export * from '../molecules/FilterRow'
export * from '../molecules/PressureChips'
export * from '../organisms/ListAside'
export * from '../molecules/ListFooter'
export * from '../organisms/Toolbar'
export * from '../molecules/ViewTabs'

// Record page and list with detail (S-04).
export * from '../organisms/RecordHistory'
export {RecordPage} from '../templates/RecordPage'
export type {RecordPageBaseProps, RecordPageLabels, RecordPageProps, RecordProperties} from '../templates/RecordPage'
export * from '../templates/ListDetailPage'
export {DetailPanel} from '../organisms/DetailPanel'
export type {DetailPanelLabels, DetailPanelProps} from '../organisms/DetailPanel'
export {ListDetailProvider, useListDetail} from '../hooks/list-detail-context'
export type {ListDetailContextValue, ListDetailProviderProps} from '../hooks/list-detail-context'

// Keyboard and command palette (S-05).
export * from '../particles/Kbd'
export * from '../organisms/CommandPalette'
export * from '../organisms/ShortcutOverview'
export {useShortcuts, useActionShortcuts} from '../hooks/use-shortcuts'
export type {Shortcut, ShortcutGroup, ShortcutScopeOptions, UseActionShortcutsOptions} from '../hooks/use-shortcuts'
export {
  ariaKeyShortcuts,
  formatShortcut,
  isMacPlatform,
  isPlainShortcut,
  isTypingTarget,
  matchesShortcut,
  parseShortcut,
  shortcutKeys,
  TYPING_TARGETS,
} from '../lib/shortcut'
export type {ParsedShortcut, ShortcutKeyEvent} from '../lib/shortcut'
export type {ShortcutLabels} from '../internal/keyboard/labels'
