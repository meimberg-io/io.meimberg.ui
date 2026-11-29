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
// chips and takes whole rows; it is left out as one item. A pinned field with
// `filterWhen` stands only while it would keep a row, or while it carries a
// condition; it stays reachable through the filter menu.
//
// The toolbar fits its own width, not the window's: when the groups of the
// first row do not fit, the labels of the action buttons give way to their
// icons first (named by the label, which also shows as their tooltip), then
// the buttons move one by one, the last first, into the menu of actions, and
// last the toolbar takes its narrow form. The pinned filters take what the
// first row leaves; before one of them moves behind the filter menu, the
// labels of the actions give way as well. Moving buttons into the menu does
// not wait for the filters. Without layout (server render, jsdom) the full
// form stands.
//
// With `showCount` the number of matches stands before the search, "12 of 60"
// while filters or the search reduce the rows.
//
// Below `md` the toolbar is the search and one button that opens a sheet with
// the filter and display settings (R-26); the actions move into a menu. The
// button shows its icon and the number of filters; its label appears from
// `sm`, so the search keeps its width on a phone. The pinned filters that are
// chips stand at the top of the sheet. A toolbar narrower than its first row
// takes the same form at any window width. The server does not know the width:
// it renders both forms and CSS shows the one that fits (`useScreenForm`).
//
// Padding and gaps follow the density of the collection's state; the controls
// keep their size.

import {useCallback, useLayoutEffect, useRef, useState} from 'react'
import {Badge} from '../atoms/Badge'
import {Button} from '../atoms/Button'
import {IconButton} from '../atoms/IconButton'
import {SearchInput} from '../atoms/SearchInput'
import {useCollectionContext} from '../hooks/collection-context'
import type {Collection} from '../hooks/use-collection'
import {useListPageContext} from '../hooks/list-page-context'
import {useLabels, useUiLocale} from '../i18n/context'
import {DisplayPanel} from '../internal/collection/DisplayPanel'
import {FilterPanel} from '../internal/collection/FilterPanel'
import {isFilterOffered} from '../internal/collection/filter-when'
import {filterableFields} from '../internal/collection/filters'
import {defaultFilterMenuLabels, defaultToolbarLabels, fillLabel, type ToolbarLabels} from '../internal/collection/labels'
import {useReportShownFilterFields} from '../internal/collection/shown-filters'
import {useOverflow} from '../internal/collection/use-overflow'
import {NARROW_FORM_CLASS, WIDE_FORM_CLASS, useScreenForm} from '../internal/screen-form'
import {visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import type {CollectionDensity} from '../lib/collection'
import {filterPresentationOf, isSearchableField} from '../lib/fields'
import {formatNumber} from '../lib/format'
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
  /** Shows the search. Default: while the search of the collection looks into a field (`searchable`). */
  search?: boolean
  /** Number of actions shown as buttons. Default 2. */
  maxActions?: number
  /** Shows the number of matches before the search, as the footer of a list page does. Default false. */
  showCount?: boolean
  /** Renders `href` actions; default a plain anchor. */
  linkComponent?: ActionLinkComponent
  /**
   * Accessible name of the toolbar's search landmark, which tells it apart from the search of another collection on
   * the page. `CollectionSection` names it by its heading.
   */
  'aria-label'?: string
  /** Id of the element that names the search landmark; wins over `aria-label`. */
  'aria-labelledby'?: string
  className?: string
  labels?: Partial<ToolbarLabels>
}

/** The name of the search landmark: `aria-labelledby`, else `aria-label`. */
function searchName(ariaLabel: string | undefined, ariaLabelledBy: string | undefined) {
  return {'aria-labelledby': ariaLabelledBy, 'aria-label': ariaLabelledBy === undefined ? ariaLabel : undefined}
}

/** How the wide toolbar shows its actions: with or without the labels of the buttons, and how many stay buttons. */
interface WideFit {
  iconOnly: boolean
  buttons: number
}

/** The forms of the wide toolbar from the widest on; the narrow form comes after the last. */
function wideFitsOf(direct: readonly Action[]): WideFit[] {
  const fits: WideFit[] = [{iconOnly: false, buttons: direct.length}]
  if (direct.some(action => action.icon !== undefined && action.iconOnly !== true)) fits.push({iconOnly: true, buttons: direct.length})
  for (let buttons = direct.length - 1; buttons >= 0; buttons -= 1) fits.push({iconOnly: true, buttons})
  return fits
}

/** Width the groups of the first row take side by side, without the pinned filters, which give way. */
function firstRowWidth(frame: HTMLElement): number {
  const style = getComputedStyle(frame)
  const gap = parseFloat(style.columnGap) || 0
  let width = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0)
  const groups = [...frame.children].filter(child => child instanceof HTMLElement)
  for (const group of groups) {
    if (group.dataset.slot !== 'filters') width += group.getBoundingClientRect().width
  }
  return width + gap * Math.max(0, groups.length - 1)
}

/** Below this much the measured width counts as equal: sub-pixel rounding never moves a form. */
const FIT_TOLERANCE = 0.5

/**
 * The form the toolbar takes in its own width: an index into `forms` wide forms, `forms` for the narrow one. Each
 * wide form is measured once it renders; the toolbar takes the widest form known to fit and renders a form not yet
 * measured to learn its width. `signature` changes with anything that changes the widths of the forms.
 *
 * The first `labelledForms` forms show the labels of the actions. One of them that leaves a pinned filter behind the
 * filter menu does not fit either: the widest room at which that was seen is kept, and a labelled form is taken again
 * only in more room. Fewer filters fit in less room, so that room is a bound for every narrower width.
 */
function useToolbarFit(forms: number, labelledForms: number, signature: string) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null)
  const [form, setForm] = useState(0)
  const cache = useRef({signature, widths: new Map<number, number>(), crowded: 0})
  const hiddenFilters = useRef(0)

  const measure = useCallback(() => {
    if (frame === null) return
    if (cache.current.signature !== signature) {
      cache.current = {signature, widths: new Map(), crowded: 0}
      if (form !== 0) {
        setForm(0)
        return
      }
    }
    const room = frame.clientWidth
    // Not laid out: the full form stands.
    if (room <= 0) return
    const {widths} = cache.current
    if (form < forms) widths.set(form, firstRowWidth(frame))
    if (form < labelledForms && hiddenFilters.current > 0) cache.current.crowded = Math.max(cache.current.crowded, room)
    let next = forms
    for (let index = 0; index < forms; index += 1) {
      if (index < labelledForms && room <= cache.current.crowded) continue
      const width = widths.get(index)
      if (width === undefined || width <= room + FIT_TOLERANCE) {
        next = index
        break
      }
    }
    setForm(current => (current === next ? current : next))
  }, [frame, form, forms, labelledForms, signature])

  // Every render may change a width, such as the count on the filter menu.
  useLayoutEffect(() => {
    measure()
  })

  useLayoutEffect(() => {
    if (frame === null || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => measure())
    observer.observe(frame)
    return () => observer.disconnect()
  }, [frame, measure])

  /** The wide form says how many pinned filters it leaves behind the filter menu. */
  const reportHiddenFilters = useCallback(
    (count: number) => {
      if (hiddenFilters.current === count) return
      hiddenFilters.current = count
      measure()
    },
    [measure],
  )

  return {ref: setFrame, form: Math.min(form, forms), reportHiddenFilters}
}

export function Toolbar(given: ToolbarProps) {
  const screenForm = useScreenForm()
  const collection = useCollectionContext()
  const props = {...given, search: given.search ?? collection.fields.some(isSearchableField)}
  const {aside} = useListPageContext()
  const shown = visibleActions(props.actions)
  const direct = shown.slice(0, Math.max(0, props.maxActions ?? 2))
  const fits = wideFitsOf(direct)
  const signature = [
    shown.map(action => `${action.id}:${action.label}:${action.icon === undefined ? '' : 'icon'}:${action.iconOnly === true ? 'only' : ''}:${action.count ?? ''}`).join(','),
    direct.length,
    collection.state.density,
    // The pills of the pinned filters show their conditions: what fits beside the first row changes with them.
    JSON.stringify(collection.state.filters),
    // `filterWhen` of a pinned field decides with the rows whether it stands.
    offeredPinned(collection).join(','),
    props.search === false ? 'no-search' : 'search',
    props.searchPlaceholder ?? '',
    props.showCount === true ? `${collection.total}/${collection.allRows.length}` : '',
    aside === undefined ? '' : aside.title,
    JSON.stringify(props.labels ?? {}),
  ].join('\n')
  // Only labels give way to the filters: the form with labels counts when the next one shows the same buttons as icons.
  const labelledForms = fits[1]?.iconOnly === true && fits[1].buttons === fits[0]!.buttons ? 1 : 0
  const fit = useToolbarFit(fits.length, labelledForms, signature)
  // While both forms stand (server, hydration), CSS shows the one for the width.
  const both = screenForm === 'both'
  const wideProps = both ? {...props, className: cn(props.className, WIDE_FORM_CLASS)} : props
  return (
    <>
      {/* On a phone the narrow form stands whatever the width; its frame takes no part in the measurement. */}
      {screenForm !== 'wide' && <NarrowToolbar {...props} className={both ? cn(props.className, NARROW_FORM_CLASS) : props.className} frameRef={noFrame} />}
      {screenForm !== 'narrow' &&
        (fit.form === fits.length ? (
          <NarrowToolbar {...wideProps} frameRef={fit.ref} />
        ) : (
          <WideToolbar {...wideProps} fit={fits[fit.form]!} frameRef={fit.ref} onHiddenFilters={fit.reportHiddenFilters} />
        ))}
    </>
  )
}

/** The pinned fields the toolbar shows: filterable, and offered by their `filterWhen`. */
function offeredPinned<Row>(collection: Collection<Row>): string[] {
  const filterable = new Map(filterableFields(collection.fields).map(field => [field.id, field]))
  return (collection.activeView?.pinnedFilters ?? []).filter(id => filterable.has(id) && isFilterOffered(filterable.get(id)!, collection))
}

/** The number of matches: "12 results", or "12 of 60" while filters or the search reduce the rows. */
function MatchCount({labels}: {labels: ToolbarLabels}) {
  const collection = useCollectionContext()
  const locale = useUiLocale()
  const {mode, total, allRows} = collection
  const count = (value: number) => formatNumber(value, {locale})
  const text =
    mode === 'client' && total < allRows.length
      ? fillLabel(labels.matchCountOf, {count: count(total), total: count(allRows.length)})
      : fillLabel(total === 1 ? labels.matchCountOne : labels.matchCount, {count: count(total)})
  return (
    <span role="status" data-slot="match-count" className="shrink-0 whitespace-nowrap body-sm text-muted-foreground tabular-nums">
      {text}
    </span>
  )
}

const noFrame = () => {}

interface FrameProps {
  /** Receives the frame, whose width decides the form. */
  frameRef: (frame: HTMLDivElement | null) => void
}

function WideToolbar({
  actions,
  viewTypes,
  displayOptions,
  searchPlaceholder,
  search = true,
  showCount = false,
  linkComponent,
  className,
  labels,
  fit,
  frameRef,
  onHiddenFilters,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}: ToolbarProps & FrameProps & {fit: WideFit; onHiddenFilters: (count: number) => void}) {
  const collection = useCollectionContext()
  const l = useLabels('toolbar', defaultToolbarLabels, labels)
  const {density} = collection.state
  const filterable = new Map(filterableFields(collection.fields).map(field => [field.id, field]))
  const pinned = offeredPinned(collection)
  const asChips = (fieldId: string) => filterPresentationOf(filterable.get(fieldId)!) === 'chips'

  // What one row of pinned controls may take: the inner width of the toolbar without the other groups.
  const {containerRef, visible, hidden} = useOverflow<HTMLDivElement>({
    count: pinned.length,
    signature: `${pinned.join('\n')}\n${JSON.stringify(collection.state.filters)}\n${density}\n${collection.total}\n${fit.iconOnly}:${fit.buttons}`,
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
  useLayoutEffect(() => onHiddenFilters(hidden.length), [onHiddenFilters, hidden.length])

  const shown = visibleActions(actions)
  const direct = shown.slice(0, fit.buttons)
  const rest = shown.slice(direct.length)
  const {aside} = useListPageContext()
  const setFrame = useCallback(
    (frame: HTMLDivElement | null) => {
      containerRef.current = frame
      frameRef(frame)
    },
    [containerRef, frameRef],
  )

  return (
    // The groups align at the top, so display, search and actions stay on the first row when the filters take two.
    <div ref={setFrame} data-slot="toolbar" data-density={density} className={cn(FRAME_CLASS, 'items-start', FRAME_DENSITY[density], className)}>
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
      {(search || showCount || shown.length > 0 || aside !== undefined) && (
        <div data-slot="end" className={cn(FIRST_ROW_CLASS, 'ml-auto', density === 'compact' ? 'gap-2' : 'gap-3')}>
          {showCount && <MatchCount labels={l} />}
          {search && (
            <div role="search" {...searchName(ariaLabel, ariaLabelledBy)} data-slot="search">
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
                <ActionButton key={action.id} action={action} size="xs" variant="ghost" iconOnly={fit.iconOnly || undefined} linkComponent={linkComponent} />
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

function NarrowToolbar({
  actions,
  viewTypes,
  displayOptions,
  searchPlaceholder,
  search = true,
  showCount = false,
  linkComponent,
  className,
  labels,
  frameRef,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}: ToolbarProps & FrameProps) {
  const collection = useCollectionContext()
  const l = useLabels('toolbar', defaultToolbarLabels, labels)
  const filterLabels = useLabels('filterMenu', defaultFilterMenuLabels)
  const [open, setOpen] = useState(false)
  const count = collection.state.filters.length
  const {density} = collection.state
  const filterable = new Map(filterableFields(collection.fields).map(field => [field.id, field]))
  const chipFields = (collection.activeView?.pinnedFilters ?? []).flatMap(id => {
    const field = filterable.get(id)
    return field !== undefined && filterPresentationOf(field) === 'chips' && isFilterOffered(field, collection) ? [field] : []
  })
  return (
    <div ref={frameRef} data-slot="toolbar" data-density={density} className={cn(FRAME_CLASS, 'items-center', FRAME_DENSITY[density], className)}>
      {search && (
        <div role="search" {...searchName(ariaLabel, ariaLabelledBy)} data-slot="search" className="min-w-0 flex-1">
          <SearchInput
            size="xs"
            value={collection.state.search}
            onChange={collection.setSearch}
            debounceMs={SEARCH_DEBOUNCE}
            placeholder={searchPlaceholder}
          />
        </div>
      )}
      {showCount && <MatchCount labels={l} />}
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
