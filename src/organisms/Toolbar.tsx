'use client'

// The toolbar of a list page (R-01, R-02, R-03): one row with four groups in
// fixed order.
//
//   filters → display → [end: search → actions]
//
// The filter group shows the filter controls the active view pins, then the
// filter menu. The pinned controls flow into a second row before any of them
// is left out; the filter menu, display, search and actions stay on the first
// row. What does not fit into two rows is left out, its field stays reachable
// through the filter menu, and the button of the menu says how many are
// missing. Of the actions the first `maxActions` are buttons, the rest sits in
// a menu.
//
// A pinned field that asks for chips (`filterAs: 'chips'`) stands as a row of
// toggles instead of a pill. A chip group wider than a row breaks between its
// chips and takes whole rows; it is left out as one item.
//
// Below `md` the toolbar is the search and one button that opens a sheet with
// the filter and display settings (R-26); the actions move into a menu. The
// button shows its icon and the number of filters; its label appears from
// `sm`, so the search keeps its width on a phone. The pinned filters that are
// chips stand at the top of the sheet.
//
// Padding and gaps follow the density of the collection's state; the controls
// keep their size.

import {useState} from 'react'
import {Badge} from '../atoms/Badge'
import {Button} from '../atoms/Button'
import {IconButton} from '../atoms/IconButton'
import {SearchInput} from '../atoms/SearchInput'
import {useCollectionContext} from '../hooks/collection-context'
import {useListPageContext} from '../hooks/list-page-context'
import {useIsMobile} from '../hooks/use-mobile'
import {useLabels} from '../i18n/context'
import {DisplayPanel} from '../internal/collection/DisplayPanel'
import {FilterPanel} from '../internal/collection/FilterPanel'
import {filterableFields} from '../internal/collection/filters'
import {defaultFilterMenuLabels, defaultToolbarLabels, fillLabel, type ToolbarLabels} from '../internal/collection/labels'
import {useReportShownFilterFields} from '../internal/collection/shown-filters'
import {useOverflow} from '../internal/collection/use-overflow'
import {visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import type {CollectionDensity} from '../lib/collection'
import {filterPresentationOf} from '../lib/fields'
import {ActionButton, type ActionLinkComponent} from '../molecules/ActionButton'
import {ActionMenu} from '../molecules/ActionMenu'
import {PanelRight, SlidersHorizontal} from '../particles/icons'
import {Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger} from '../ui/sheet'
import {DisplayMenu, type DisplayOption, type DisplayViewType} from './DisplayMenu'
import {FilterChips} from './FilterChips'
import {FilterControl, FilterMenu} from './FilterMenu'

export type {ToolbarLabels}

const SEARCH_DEBOUNCE = 250
const FRAME_CLASS = 'flex rounded-lg border-[1.5px] border-border bg-card shadow-card'
/** A group beside the filters is as high as one row of them and centres its controls in it. */
const FIRST_ROW_CLASS = 'flex h-6.5 shrink-0 items-center pointer-coarse:h-tap'
/** Rows the pinned filters may take before one of them moves behind the filter menu. */
const FILTER_ROWS = 2
const FRAME_DENSITY: Record<CollectionDensity, string> = {comfortable: 'gap-x-3 p-3', compact: 'gap-x-2 p-2'}

export interface ToolbarProps {
  /** Secondary actions of the list; the first `maxActions` are buttons, the rest sits in a menu. */
  actions?: Action[]
  /** Labels and icons of the collection's view types, for the display menu. */
  viewTypes?: DisplayViewType[]
  /** Display options of the app, for the display menu. */
  displayOptions?: DisplayOption[]
  searchPlaceholder?: string
  /** Shows the search. Default true. */
  search?: boolean
  /** Number of actions shown as buttons. Default 2. */
  maxActions?: number
  /** Renders `href` actions; default a plain anchor. */
  linkComponent?: ActionLinkComponent
  className?: string
  labels?: Partial<ToolbarLabels>
}

export function Toolbar(props: ToolbarProps) {
  const isMobile = useIsMobile()
  return isMobile ? <NarrowToolbar {...props} /> : <WideToolbar {...props} />
}

function WideToolbar({
  actions,
  viewTypes,
  displayOptions,
  searchPlaceholder,
  search = true,
  maxActions = 2,
  linkComponent,
  className,
  labels,
}: ToolbarProps) {
  const collection = useCollectionContext()
  const l = useLabels('toolbar', defaultToolbarLabels, labels)
  const {density} = collection.state
  const filterable = new Map(filterableFields(collection.fields).map(field => [field.id, field]))
  const pinned = (collection.activeView?.pinnedFilters ?? []).filter(id => filterable.has(id))
  const asChips = (fieldId: string) => filterPresentationOf(filterable.get(fieldId)!) === 'chips'

  // What one row of pinned controls may take: the inner width of the toolbar without the other groups.
  const {containerRef, visible, hidden} = useOverflow<HTMLDivElement>({
    count: pinned.length,
    signature: `${pinned.join('\n')}\n${JSON.stringify(collection.state.filters)}\n${density}\n${collection.total}`,
    // The filter menu is always there and holds every field: nothing is added when a control is left out.
    more: false,
    rows: FILTER_ROWS,
    available: row => {
      const style = getComputedStyle(row)
      const rowGap = parseFloat(style.columnGap) || 0
      let width = row.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0)
      for (const group of row.children) {
        if (!(group instanceof HTMLElement) || group.dataset.slot === 'filters') continue
        width -= group.getBoundingClientRect().width + rowGap
      }
      // A row that is laid out but has no room left hides every pinned control; zero or less would read as "not laid out".
      return row.clientWidth > 0 ? Math.max(1, width) : width
    },
  })

  // The filter row leaves out the conditions of the pinned controls that stand here.
  useReportShownFilterFields(visible === null ? pinned : pinned.filter((_, index) => visible.includes(index)))

  const shown = visibleActions(actions)
  const direct = shown.slice(0, Math.max(0, maxActions))
  const rest = shown.slice(direct.length)
  const {aside} = useListPageContext()

  return (
    // The groups align at the top, so display, search and actions stay on the first row when the filters take two.
    <div ref={containerRef} data-slot="toolbar" data-density={density} className={cn(FRAME_CLASS, 'items-start', FRAME_DENSITY[density], className)}>
      {pinned.length > 0 && (
        <div role="group" aria-label={l.filters} data-slot="filters" data-overflow-list className="flex min-w-0 flex-wrap items-center gap-2">
          {pinned.map((fieldId, index) =>
            visible === null || visible.includes(index) ? (
              asChips(fieldId) ? (
                // A chip group wider than a row breaks between its chips and takes whole rows.
                <span key={fieldId} data-overflow-item={index} className="flex min-w-0 max-w-full">
                  <FilterChips field={fieldId} wrap />
                </span>
              ) : (
                <span key={fieldId} data-overflow-item={index} className="inline-flex shrink-0">
                  <FilterControl field={fieldId} />
                </span>
              )
            ) : null,
          )}
        </div>
      )}
      <div data-slot="filter-menu" className={FIRST_ROW_CLASS}>
        <FilterMenu hiddenPinned={hidden.length} />
      </div>
      <div data-slot="display" className={FIRST_ROW_CLASS}>
        <DisplayMenu viewTypes={viewTypes} options={displayOptions} />
      </div>
      {(search || shown.length > 0 || aside !== undefined) && (
        <div data-slot="end" className={cn(FIRST_ROW_CLASS, 'ml-auto', density === 'compact' ? 'gap-2' : 'gap-3')}>
          {search && (
            <div role="search" data-slot="search">
              <SearchInput
                size="xs"
                value={collection.state.search}
                onChange={collection.setSearch}
                debounceMs={SEARCH_DEBOUNCE}
                placeholder={searchPlaceholder}
              />
            </div>
          )}
          {shown.length > 0 && (
            <div role="group" aria-label={l.actions} data-slot="actions" className="flex items-center gap-2">
              {direct.map(action => (
                <ActionButton key={action.id} action={action} size="xs" variant="ghost" linkComponent={linkComponent} />
              ))}
              <ActionMenu actions={rest} size="xs" linkComponent={linkComponent} />
            </div>
          )}
          {aside !== undefined && (
            // The side panel opens beside the content; the toggle keeps its name and says whether it is open.
            <IconButton size="xs" variant="ghost" data-slot="aside-toggle" aria-label={aside.title} title={aside.title} pressed={aside.open} onClick={() => aside.setOpen(!aside.open)}>
              <PanelRight aria-hidden />
            </IconButton>
          )}
        </div>
      )}
    </div>
  )
}

function NarrowToolbar({actions, viewTypes, displayOptions, searchPlaceholder, search = true, linkComponent, className, labels}: ToolbarProps) {
  const collection = useCollectionContext()
  const l = useLabels('toolbar', defaultToolbarLabels, labels)
  const filterLabels = useLabels('filterMenu', defaultFilterMenuLabels)
  const [open, setOpen] = useState(false)
  const count = collection.state.filters.length
  const {density} = collection.state
  const filterable = new Map(filterableFields(collection.fields).map(field => [field.id, field]))
  const chipFields = (collection.activeView?.pinnedFilters ?? []).flatMap(id => {
    const field = filterable.get(id)
    return field !== undefined && filterPresentationOf(field) === 'chips' ? [field] : []
  })
  return (
    <div data-slot="toolbar" data-density={density} className={cn(FRAME_CLASS, 'items-center', FRAME_DENSITY[density], className)}>
      {search && (
        <div role="search" data-slot="search" className="min-w-0 flex-1">
          <SearchInput
            size="xs"
            value={collection.state.search}
            onChange={collection.setSearch}
            debounceMs={SEARCH_DEBOUNCE}
            placeholder={searchPlaceholder}
          />
        </div>
      )}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="xs" icon={SlidersHorizontal} data-slot="filter-and-display" className={cn('shrink-0 pointer-coarse:min-w-tap', !search && 'mr-auto')}>
            {/* The name stays for assistive technology while the label is not shown. */}
            <span className="sr-only sm:not-sr-only">{l.filterAndDisplay}</span>
            {count > 0 && (
              <>
                <Badge tone="primary" compact aria-hidden>
                  {count}
                </Badge>
                <span className="sr-only">, {fillLabel(filterLabels.activeCount, {count})}</span>
              </>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="flex max-h-[85vh] flex-col gap-4 overflow-y-auto rounded-t-lg">
          <SheetHeader>
            <SheetTitle>{l.filterAndDisplay}</SheetTitle>
            <SheetDescription>{l.sheetDescription}</SheetDescription>
          </SheetHeader>
          <section className="flex flex-col gap-2">
            <h2 className="body-sm font-medium text-foreground">{l.filterSection}</h2>
            {chipFields.length > 0 && (
              <div data-slot="pinned-chips" className="flex flex-col gap-3 pb-1">
                {chipFields.map(field => (
                  <FilterChips key={field.id} field={field.id} wrap showLabel />
                ))}
              </div>
            )}
            <FilterPanel />
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="body-sm font-medium text-foreground">{l.displaySection}</h2>
            <DisplayPanel viewTypes={viewTypes} options={displayOptions} />
          </section>
        </SheetContent>
      </Sheet>
      <ActionMenu actions={actions ?? []} size="xs" linkComponent={linkComponent} />
    </div>
  )
}
