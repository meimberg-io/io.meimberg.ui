'use client'

// The toolbar of a list page (R-01, R-02, R-03): one row with four groups in
// fixed order.
//
//   filters → display → [end: search → actions]
//
// The filter group shows the filter controls the active view pins and the
// filter menu. The row stays single-line: pinned controls that do not fit are
// left out, their fields stay reachable through the filter menu, and its
// button says how many are missing. Of the actions the first `maxActions` are
// buttons, the rest sits in a menu.
//
// Below `md` the toolbar is the search and one button that opens a sheet with
// the filter and display settings (R-26); the actions move into a menu.

import {useState} from 'react'
import {Badge} from '../atoms/Badge'
import {Button} from '../atoms/Button'
import {SearchInput} from '../atoms/SearchInput'
import {useCollectionContext} from '../hooks/collection-context'
import {useIsMobile} from '../hooks/use-mobile'
import {useLabels} from '../i18n/context'
import {DisplayPanel} from '../internal/collection/DisplayPanel'
import {FilterPanel} from '../internal/collection/FilterPanel'
import {filterableFields} from '../internal/collection/filters'
import {defaultFilterMenuLabels, defaultToolbarLabels, fillLabel, type ToolbarLabels} from '../internal/collection/labels'
import {useOverflow} from '../internal/collection/use-overflow'
import {visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import {ActionButton, type ActionLinkComponent} from '../molecules/ActionButton'
import {ActionMenu} from '../molecules/ActionMenu'
import {SlidersHorizontal} from '../particles/icons'
import {Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger} from '../ui/sheet'
import {DisplayMenu, type DisplayOption, type DisplayViewType} from './DisplayMenu'
import {FilterControl, FilterMenu} from './FilterMenu'

export type {ToolbarLabels}

const SEARCH_DEBOUNCE = 250
const FRAME_CLASS = 'flex items-center gap-x-3 rounded-lg border-[1.5px] border-border bg-card p-3 shadow-card'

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
  const filterable = new Set(filterableFields(collection.fields).map(field => field.id))
  const pinned = (collection.activeView?.pinnedFilters ?? []).filter(id => filterable.has(id))

  // What is left of the row for the pinned controls: its inner width without the other groups and the filter menu.
  const {containerRef, visible, hidden} = useOverflow<HTMLDivElement>({
    count: pinned.length,
    signature: `${pinned.join('\n')}\n${JSON.stringify(collection.state.filters)}`,
    // The filter menu is always there and holds every field: nothing is added when a control is left out.
    more: false,
    available: (row, gap) => {
      const style = getComputedStyle(row)
      const rowGap = parseFloat(style.columnGap) || 0
      let width = row.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0)
      for (const group of row.children) {
        if (!(group instanceof HTMLElement) || group.dataset.slot === 'filters') continue
        width -= group.getBoundingClientRect().width + rowGap
      }
      for (const kept of row.querySelectorAll<HTMLElement>('[data-overflow-keep]')) width -= kept.getBoundingClientRect().width + gap
      return width
    },
  })

  const shown = visibleActions(actions)
  const direct = shown.slice(0, Math.max(0, maxActions))
  const rest = shown.slice(direct.length)

  return (
    <div ref={containerRef} data-slot="toolbar" className={cn(FRAME_CLASS, className)}>
      <div role="group" aria-label={l.filters} data-slot="filters" className="flex min-w-0 items-center gap-2">
        {pinned.map((fieldId, index) =>
          visible === null || visible.includes(index) ? (
            <span key={fieldId} data-overflow-item={index} className="inline-flex shrink-0">
              <FilterControl field={fieldId} />
            </span>
          ) : null,
        )}
        <span data-overflow-keep className="inline-flex shrink-0">
          <FilterMenu hiddenPinned={hidden.length} />
        </span>
      </div>
      <div data-slot="display" className="flex shrink-0 items-center">
        <DisplayMenu viewTypes={viewTypes} options={displayOptions} />
      </div>
      {(search || shown.length > 0) && (
        <div data-slot="end" className="ml-auto flex shrink-0 items-center gap-3">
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
  return (
    <div data-slot="toolbar" className={cn(FRAME_CLASS, className)}>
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
          <Button variant="outline" size="xs" icon={SlidersHorizontal} data-slot="filter-and-display" className={cn(!search && 'mr-auto')}>
            {l.filterAndDisplay}
            {count > 0 && (
              <>
                <Badge tone="primary" compact aria-hidden>
                  {count}
                </Badge>
                <span className="sr-only">{fillLabel(filterLabels.activeCount, {count})}</span>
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
