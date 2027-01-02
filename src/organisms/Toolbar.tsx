'use client'

// The toolbar of a list page (R-01, R-02, R-03, E-12): a card with one row and,
// at its foot, a secondary area. The row holds four groups in fixed order.
//
//   filters → filter menu → display → [end: search → view actions → actions]
//
// The filter group shows the quick filters the active view pins (its
// `pinnedFilters`, else those of the collection's defaults), then the filter
// menu, which stands only while a filterable field is not pinned. A quick filter offers no choice of operator; the operators stand in
// the filter menu. Every quick filter takes one form, whether pill, chip or
// toggle: one height, radius and type. The quick filters keep to one row,
// always: what does not fit there moves, from the end, into one menu "More
// filters" at the end of the row, which holds them in their own forms and shows
// how many of their conditions are set. Of the actions the first `maxActions`
// are buttons, the rest sits in a menu.
//
// The quick filters stand in groups by proximity (`quickFilterGroups` of the
// collection's defaults): 5 px between the controls of a group, 16 px and a
// hairline between groups, no visible caption; the caption of a group is its
// accessible name. A group never breaks between its filters and moves into
// "More filters" as a whole. A pinned filter of no group stands as a group of
// its own once some filters are grouped, else beside the others.
//
// A pinned field that asks for chips (`filterAs: 'chips'`) stands as a row of
// toggles instead of a pill, a yes/no field as one toggle; a row of chips
// moves into the menu as one item. A pinned field with `filterWhen` stands
// only while it would keep a row, or while it carries a condition; it stays
// reachable through the filter menu.
//
// The display menu is an icon button, unless `display` is false (on a list
// page it stands beside the grouping). The search is a magnifier at the end of
// the row. It opens the field in its place, with the focus in it; the field
// takes the room the other groups leave, at least `SEARCH_MIN_WIDTH`, and the
// filters give way to it. The field stays while it has the focus or a term, so
// a term in the address opens it; Escape in it empty closes it and hands the
// focus back to the magnifier. While the state deviates from the active view, the
// changes to it follow after a second hairline: "Discard changes" and "Save"
// (`ViewActions`).
//
// The secondary area (`CardSecondary`) holds what is set and no control of the
// row shows: the conditions as chips with a cross, a sorting that deviates
// from the view's, and "Clear all" (the content of `FilterRow`, which then
// stands no more on its own). It is open while it holds something, and
// animates open and closed.
//
// The toolbar fits its own width, not the window's: when the groups of the
// row do not fit, the labels of the action buttons give way to their icons
// first (named by the label, which also shows as their tooltip), then the
// buttons move one by one, the last first, into the menu of actions, and last
// the toolbar takes its narrow form. The quick filters take what the row
// leaves; before one of them moves into "More filters", the labels of the
// actions give way as well. Moving buttons into the menu does not wait for the
// filters. Without layout (server render, jsdom) the full form stands.
//
// With `showCount` the number of matches stands before the search, "12 of 60"
// while filters or the search reduce the rows.
//
// Below `md` the toolbar is the search and one button that opens a sheet with
// filters and display; the search keeps its width on a phone, the conditions
// stand in the secondary area as in the wide form. The pinned filters that are
// chips or toggles stand at the top of the sheet. A toolbar narrower than its
// row takes the same form at any window width. The server does not know the
// width: it renders both forms and CSS shows the one that fits
// (`useScreenForm`).
//
// The frame is fixed: the row is 48 px high and a control of 26 px stands centred,
// at least 10 px from every edge of the card, the cells of the end too; the secondary area
// keeps the same inset.

import {useCallback, useLayoutEffect, useRef, useState} from 'react'
import {Button} from '../atoms/Button'
import {IconButton} from '../atoms/IconButton'
import {SearchInput} from '../atoms/SearchInput'
import {useCollectionContext} from '../hooks/collection-context'
import type {Collection} from '../hooks/use-collection'
import {useListPageContext} from '../hooks/list-page-context'
import {useLabels, useUiLocale} from '../i18n/context'
import {DisplayPanel} from '../internal/collection/DisplayPanel'
import {FilterPanel} from '../internal/collection/FilterPanel'
import {filterChipSet, isChipActive} from '../internal/collection/filter-chips'
import {isFilterOffered} from '../internal/collection/filter-when'
import {filterableFields} from '../internal/collection/filters'
import {defaultFilterMenuLabels, defaultToolbarLabels, fillLabel, type ToolbarLabels} from '../internal/collection/labels'
import {InToolbar, useReportConditionsInToolbar, useReportShownFilterFields} from '../internal/collection/shown-filters'
import {CHIP_ACTION, CHIP_CHEVRON, CHIP_FORM, CHIP_FORM_QUIET, CHIP_ON} from '../internal/chip-form'
import {QuietChipsContext, useChipOff, useQuietChips} from '../internal/chip-surface'
import {useOverflow} from '../internal/collection/use-overflow'
import {ViewActions} from '../internal/collection/ViewActions'
import {NARROW_FORM_CLASS, WIDE_FORM_CLASS, useScreenForm} from '../internal/screen-form'
import {visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import type {QuickFilterGroup} from '../lib/collection'
import {filterPresentationOf, isSearchableField} from '../lib/fields'
import {formatNumber} from '../lib/format'
import {ActionButton, type ActionLinkComponent} from '../atoms/ActionButton'
import {ActionMenu} from '../atoms/ActionMenu'
import {Count} from '../particles/Count'
import {ChevronDown, PanelRight, Search, SlidersHorizontal} from '../particles/icons'
import {Popover, PopoverContent, PopoverTrigger} from '../ui/popover'
import {Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger} from '../ui/sheet'
import {DisplayMenu, type DisplayOption, type DisplayViewType} from './DisplayMenu'
import {FilterChips} from '../molecules/FilterChips'
import {useFilterRowContent, type FilterChipForm} from '../molecules/FilterRow'
import {Card, CardSecondary} from '../ui/card'
import {FilterControl, FilterMenu} from '../molecules/FilterMenu'

export type {ToolbarLabels}

const SEARCH_DEBOUNCE = 250
/** The least width of the search field in the row; it grows into the room the other groups leave. */
const SEARCH_MIN_WIDTH = 160
const FRAME_CLASS = 'surface-filter-bar transition-colors'
/** A group beside the filters is as high as their row and centres its controls in it. */
const FIRST_ROW_CLASS = 'flex h-7 shrink-0 items-center pointer-coarse:h-tap'
/** The row of the toolbar: always one row. */
const ROW_CLASS = 'flex items-center'
/** The row of the narrow form: its controls 10 px from every edge, closer together on a phone, where the search needs the room. */
const NARROW_ROW = 'gap-x-2 p-3 sm:gap-x-3'
/**
 * The row of the wide form: 48 px, cells at the card's full height. A control of 26 px stands 10 px from the left edge,
 * and centred between the top and the bottom; the cells of the end (search, the changes to the view, actions) stand between
 * hairlines that run from edge to edge and keep the same 10 px around their controls.
 */
const WIDE_ROW = 'min-h-12 gap-x-3 pl-3'
const WIDE_ROW_END = 'pr-3'
/** A cell of the end of the wide row: the card's full height, a hairline before it, 10 px beside its controls. */
const END_CELL = 'flex shrink-0 items-center border-l border-border px-3'
/** Between the controls of a group of quick filters. */
const GROUP_GAP = 'gap-1'
/**
 * The row's own padding is sized for buttons, whose labels sit inside their padding; text or chips that open the row
 * take that padding (a small button's `px-3`) as well, so every row starts its content at the same inset.
 */
const LEAD_INSET_FIRST = 'first:pl-3'
const LEAD_INSET_IN_FIRST_END = '[[data-slot=end]:first-child>&]:pl-3'

export interface ToolbarProps {
  /** Secondary actions of the list; the first `maxActions` are buttons, the rest sits in a menu. */
  actions?: Action[]
  /** Labels and icons of the collection's view types, for the display menu. */
  viewTypes?: DisplayViewType[]
  /** Display options of the app, for the display menu. */
  displayOptions?: DisplayOption[]
  /**
   * Shows the display menu. Default true. `ListPage` sets false: its display menu stands beside the grouping, above
   * the card, and the toolbar holds the filters and the search only.
   */
  display?: boolean
  /**
   * Offers the filter menu ("Filter") for the fields the view does not pin. Default true. False when the pinned quick
   * filters reach every filter that matters; conditions on other fields, such as from an address, still stand in the
   * secondary area, where they can be changed and removed.
   */
  filterMenu?: boolean
  searchPlaceholder?: string
  /** Shows the search. Default: while the search of the collection looks into a field (`searchable`). */
  search?: boolean
  /**
   * The search stands as a field from the start instead of behind its magnifier, e.g. where searching is the main way
   * into the list. Default false.
   */
  searchOpen?: boolean
  /** Number of actions shown as buttons. Default 2. */
  maxActions?: number
  /** Shows the number of matches before the search, as the footer of a list page does. Default false. */
  showCount?: boolean
  /**
   * The set conditions stand in the row, before the search, instead of in the area below it; they wrap within their
   * group when the row is too narrow. For a list without quick filters, whose row has room. Default false.
   */
  conditionsInRow?: boolean
  /** How a chip of the set conditions reads: the condition in words (default) or the chosen values alone. */
  filterChips?: FilterChipForm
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
  /** The search stands as an open field; else as a magnifier that opens it. */
  searchField: boolean
}

/**
 * The forms of the wide toolbar from the widest on; the narrow form comes after the last. The labels of the actions
 * give way first, then the buttons one by one. `searchField`: the search stands open as a field in every form.
 */
function wideFitsOf(direct: readonly Action[], searchField: boolean): WideFit[] {
  const iconable = direct.some(action => action.icon !== undefined && action.iconOnly !== true)
  const fits: WideFit[] = [{iconOnly: false, buttons: direct.length, searchField}]
  if (iconable) fits.push({iconOnly: true, buttons: direct.length, searchField})
  for (let buttons = direct.length - 1; buttons >= 0; buttons -= 1) fits.push({iconOnly: true, buttons, searchField})
  return fits
}

/**
 * How many forms from the first give way before a pinned filter moves into "More filters": those that show the labels
 * of the actions while a later form shows the same buttons as icons. An open search keeps its field; the filters give
 * way to it instead.
 */
function roomyFormsOf(fits: readonly WideFit[], direct: readonly Action[]): number {
  const iconable = direct.some(action => action.icon !== undefined && action.iconOnly !== true)
  if (fits.some(fit => fit.searchField)) return 0
  const plain = fits.findIndex(fit => fit.buttons === direct.length && (fit.iconOnly || !iconable))
  return Math.max(0, plain)
}

/** The width a group of the row needs: what it takes, with a part that grows into free room (`data-least-width`) at its least. */
function groupWidth(group: HTMLElement): number {
  let width = group.getBoundingClientRect().width
  for (const growing of group.querySelectorAll<HTMLElement>('[data-least-width]')) {
    width += Number(growing.dataset.leastWidth) - growing.getBoundingClientRect().width
  }
  return width
}

/** Width the groups of the first row take side by side, without the pinned filters, which give way. */
function firstRowWidth(frame: HTMLElement): number {
  const style = getComputedStyle(frame)
  const gap = parseFloat(style.columnGap) || 0
  let width = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0)
  const groups = [...frame.children].filter(child => child instanceof HTMLElement)
  for (const group of groups) {
    if (group.dataset.slot !== 'filters') width += groupWidth(group)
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
function useToolbarFit(fits: readonly WideFit[], labelledForms: number, signature: string) {
  const forms = fits.length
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
      // An open search keeps its field: the filters give way to it instead.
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
  // The search opened by its magnifier, holding a term, or open from the start (`searchOpen`) stands as a field.
  const [searchAsked, setSearchAsked] = useState(false)
  const searchOpen = props.search && (props.searchOpen === true || searchAsked || collection.state.search !== '')
  const fits = wideFitsOf(direct, searchOpen)
  const signature = [
    shown.map(action => `${action.id}:${action.label}:${action.icon === undefined ? '' : 'icon'}:${action.iconOnly === true ? 'only' : ''}:${action.count ?? ''}`).join(','),
    direct.length,
    // The pills of the pinned filters show their conditions: what fits beside the first row changes with them.
    JSON.stringify(collection.state.filters),
    // `filterWhen` of a pinned field decides with the rows whether it stands.
    offeredPinned(collection).join(','),
    props.search === false ? 'no-search' : 'search',
    props.searchPlaceholder ?? '',
    props.showCount === true ? `${collection.total}/${collection.allRows.length}` : '',
    collection.dirty ? 'dirty' : '',
    aside === undefined ? '' : aside.title,
    JSON.stringify(props.labels ?? {}),
  ].join('\n')
  // Only labels give way to the filters: the form with labels counts when the next one shows the same buttons as icons.
  const labelledForms = roomyFormsOf(fits, direct)
  const fit = useToolbarFit(fits, labelledForms, `${signature}\n${searchOpen}`)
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
          <WideToolbar {...wideProps} fit={fits[fit.form]!} frameRef={fit.ref} onHiddenFilters={fit.reportHiddenFilters} searchAsked={searchAsked} onSearchAsked={setSearchAsked} />
        ))}
    </>
  )
}

/** The pinned fields the toolbar shows: filterable, and offered by their `filterWhen`. */
function offeredPinned<Row>(collection: Collection<Row>): string[] {
  const filterable = new Map(filterableFields(collection.fields).map(field => [field.id, field]))
  return collection.pinnedFilters.filter(id => filterable.has(id) && isFilterOffered(filterable.get(id)!, collection))
}

/** What stands as one in the row of quick filters: a pinned filter of no group, or a group. */
interface QuickFilterUnit {
  key: string
  /** The name of a group; `undefined` for a filter of no group. It is the group's accessible name, and its caption in the menu of further filters. */
  label?: string
  fields: string[]
}

/** The pinned fields in units: a group stands at the place of its first pinned field and gathers its pinned fields in its order. */
function quickFilterUnits(pinned: readonly string[], groups: readonly QuickFilterGroup[]): QuickFilterUnit[] {
  const units: QuickFilterUnit[] = []
  const placed = new Set<QuickFilterGroup>()
  for (const fieldId of pinned) {
    const group = groups.find(candidate => candidate.fields.includes(fieldId))
    if (group === undefined) {
      units.push({key: fieldId, fields: [fieldId]})
      continue
    }
    if (placed.has(group)) continue
    placed.add(group)
    units.push({key: `group:${group.label}`, label: group.label, fields: group.fields.filter(id => pinned.includes(id))})
  }
  return units
}

/** A hairline stands between a group and its neighbours. */
function separatesFrom(units: readonly QuickFilterUnit[], index: number): boolean {
  return index > 0 && (units[index]!.label !== undefined || units[index - 1]!.label !== undefined)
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
    <span role="status" data-slot="match-count" className="shrink-0 whitespace-nowrap caption text-muted-foreground tabular-nums">
      {text}
    </span>
  )
}

const noFrame = () => {}

/** The narrow form shows no pinned control in its row: every condition reads as a chip. */
const NO_FIELDS: ReadonlySet<string> = new Set()

interface FrameProps {
  /** Receives the frame, whose width decides the form. */
  frameRef: (frame: HTMLDivElement | null) => void
}

function WideToolbar({
  actions,
  viewTypes,
  displayOptions,
  display = true,
  filterMenu = true,
  searchPlaceholder,
  search = true,
  showCount = false,
  conditionsInRow = false,
  filterChips,
  linkComponent,
  className,
  labels,
  fit,
  frameRef,
  onHiddenFilters,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  searchAsked,
  onSearchAsked,
}: ToolbarProps & FrameProps & {fit: WideFit; onHiddenFilters: (count: number) => void; searchAsked: boolean; onSearchAsked: (asked: boolean) => void}) {
  const collection = useCollectionContext()
  const l = useLabels('toolbar', defaultToolbarLabels, labels)
  const filterable = new Map(filterableFields(collection.fields).map(field => [field.id, field]))
  const pinned = offeredPinned(collection)
  const units = quickFilterUnits(pinned, collection.quickFilterGroups)
  const presentation = (fieldId: string) => filterPresentationOf(filterable.get(fieldId)!)
  const grouped = units.some(unit => unit.label !== undefined)
  const offersMenu = filterMenu && filterableFields(collection.fields).some(field => !pinned.includes(field.id))
  const {aside} = useListPageContext()
  const hasEnd = search || showCount || visibleActions(actions).length > 0 || aside !== undefined || collection.dirty
  // Closing the field opened by the magnifier hands the focus back to the magnifier once it stands again.
  const returnFocus = useRef(false)
  const toggleRef = useCallback((toggle: HTMLButtonElement | null) => {
    if (toggle === null || !returnFocus.current) return
    returnFocus.current = false
    toggle.focus()
  }, [])
  const searchField = !search ? undefined : fit.searchField ? (
    <div
      role="search"
      {...searchName(ariaLabel, ariaLabelledBy)}
      data-slot="search"
      data-least-width={SEARCH_MIN_WIDTH}
      className="flex min-w-0 flex-1 items-center border-l border-border px-1.5"
      style={{minWidth: SEARCH_MIN_WIDTH}}
      onBlur={event => {
        const next = event.relatedTarget
        if (next instanceof Node && event.currentTarget.contains(next)) return
        if (event.currentTarget.querySelector('input')?.value === '') onSearchAsked(false)
      }}
      onKeyDown={event => {
        if (event.key !== 'Escape' || !searchAsked || event.currentTarget.querySelector('input')?.value !== '') return
        event.preventDefault()
        event.stopPropagation()
        returnFocus.current = true
        onSearchAsked(false)
      }}
    >
      {/* The input brings no width of its own: the field is as wide as its room, never below its least width. */}
      <SearchInput size="sm" className="w-full md:w-full [&_input]:w-0" autoFocus={searchAsked} value={collection.state.search} onChange={collection.setSearch} debounceMs={SEARCH_DEBOUNCE} placeholder={searchPlaceholder} />
    </div>
  ) : (
    <span className={END_CELL}>
      <IconButton ref={toggleRef} variant="quiet" size="sm" data-slot="search-toggle" aria-label={l.search} title={l.search} onClick={() => onSearchAsked(true)}>
        <Search aria-hidden />
      </IconButton>
    </span>
  )

  // What the row of quick filters may take: the inner width of the toolbar without the other groups.
  const {containerRef, visible, hidden} = useOverflow<HTMLDivElement>({
    count: units.length,
    signature: `${units.map(unit => `${unit.key}:${unit.fields.join(',')}`).join('\n')}\n${JSON.stringify(collection.state.filters)}\n${collection.total}\n${fit.iconOnly}:${fit.buttons}:${fit.searchField}`,
    available: row => {
      const style = getComputedStyle(row)
      const rowGap = parseFloat(style.columnGap) || 0
      let width = row.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0)
      for (const group of row.children) {
        if (!(group instanceof HTMLElement) || group.dataset.slot === 'filters') continue
        width -= groupWidth(group) + rowGap
      }
      // A row that is laid out but has no room left hides every quick filter; zero or less would read as "not laid out".
      return row.clientWidth > 0 ? Math.max(1, width) : width
    },
  })

  // Measuring again renders every quick filter for a moment and leaves none hidden: an open menu keeps the ones it holds.
  const hiddenUnits = hidden.map(index => units[index]!)
  const [moreOpen, setMoreOpen] = useState(false)
  const [heldUnits, setHeldUnits] = useState<QuickFilterUnit[]>([])
  const unitsKey = (list: readonly QuickFilterUnit[]) => list.map(unit => `${unit.key}:${unit.fields.join(',')}`).join('\n')
  if (hiddenUnits.length > 0 && unitsKey(hiddenUnits) !== unitsKey(heldUnits)) setHeldUnits(hiddenUnits)
  const moreUnits = hiddenUnits.length > 0 ? hiddenUnits : moreOpen ? heldUnits : []

  // The conditions of the pinned controls are left out of the secondary area: those in the row show them, and the count
  // on "More filters" stands for those of the controls inside it.
  useReportShownFilterFields(pinned)
  useLayoutEffect(() => onHiddenFilters(hidden.length), [onHiddenFilters, hidden.length])

  const shown = visibleActions(actions)
  const direct = shown.slice(0, fit.buttons)
  const rest = shown.slice(direct.length)
  const setFrame = useCallback(
    (frame: HTMLDivElement | null) => {
      containerRef.current = frame
      frameRef(frame)
    },
    [containerRef, frameRef],
  )

  return (
    <Card data-slot="toolbar" className={cn(FRAME_CLASS, className)}>
      <InToolbar>
        <QuietChipsContext.Provider value>
          <div ref={setFrame} data-slot="toolbar-row" className={cn(ROW_CLASS, WIDE_ROW, !hasEnd && WIDE_ROW_END)}>
            {pinned.length > 0 && (
              <div
                role="group"
                aria-label={l.filters}
                data-slot="filters"
                data-overflow-list
                // Grouped, the gap is wider than inside a group: its middle holds the hairline.
                className={cn('flex min-w-0 items-center', grouped ? 'gap-x-4' : GROUP_GAP)}
              >
                {units.map((unit, index) =>
                  visible === null || visible.includes(index) ? (
                    <span
                      key={unit.key}
                      data-overflow-item={index}
                      data-overflow-whole={unit.label !== undefined || undefined}
                      className="group/unit relative inline-flex shrink-0 items-center"
                    >
                      {separatesFrom(units, index) && (
                        <span
                          aria-hidden
                          data-slot="quick-filter-separator"
                          // In the middle of the gap before the unit, outside the flow.
                          className="absolute top-1/2 -left-2 h-6 w-px -translate-x-1/2 -translate-y-1/2 bg-border"
                        />
                      )}
                      <QuickFilterUnitView unit={unit} presentation={presentation} />
                    </span>
                  ) : null,
                )}
                {moreUnits.length > 0 && (
                  <MoreFilters units={moreUnits} label={l.moreFilters} presentation={presentation} open={moreOpen} onOpenChange={setMoreOpen} />
                )}
              </div>
            )}
            {offersMenu && (
              <div data-slot="filter-menu" className={FIRST_ROW_CLASS}>
                <FilterMenu />
              </div>
            )}
            {display && (
              <div data-slot="display" className={FIRST_ROW_CLASS}>
                <DisplayMenu viewTypes={viewTypes} options={displayOptions} />
              </div>
            )}
            {conditionsInRow && <RowConditions shown={new Set(pinned)} chipForm={filterChips} />}
            {hasEnd && (
              <div data-slot="end" className={cn('ml-auto flex shrink-0 items-stretch self-stretch', search && fit.searchField && 'flex-1')}>
                {showCount && (
                  <span data-slot="match-count-cell" className={cn('flex shrink-0 items-center pr-3', LEAD_INSET_IN_FIRST_END)}>
                    <MatchCount labels={l} />
                  </span>
                )}
                {searchField}
                <ViewActions className={END_CELL} />
                {shown.length > 0 && (
                  <div role="group" aria-label={l.actions} data-slot="actions" className={cn(END_CELL, 'gap-2')}>
                    {direct.map(action => (
                      <ActionButton key={action.id} action={action} size="sm" variant="ghost" iconOnly={fit.iconOnly || undefined} linkComponent={linkComponent} />
                    ))}
                    <ActionMenu actions={rest} size="sm" linkComponent={linkComponent} />
                  </div>
                )}
                {aside !== undefined && (
                  <span className={END_CELL}>
                    {/* The side panel opens beside the content; the toggle keeps its name and says whether it is open. */}
                    <IconButton size="sm" variant="ghost" data-slot="aside-toggle" aria-label={aside.title} title={aside.title} pressed={aside.open} onClick={() => aside.setOpen(!aside.open)}>
                      <PanelRight aria-hidden />
                    </IconButton>
                  </span>
                )}
              </div>
            )}
          </div>
          {!conditionsInRow && <ConditionsArea shown={new Set(pinned)} chipForm={filterChips} />}
        </QuietChipsContext.Provider>
      </InToolbar>
    </Card>
  )
}

/** The secondary area of the toolbar's card: the set conditions that no control of the row shows. */
function ConditionsArea({shown, chipForm}: {shown: ReadonlySet<string>; chipForm?: FilterChipForm}) {
  useReportConditionsInToolbar()
  const {content, region} = useFilterRowContent({inToolbar: true, shown, chipForm})
  return (
    <CardSecondary>
      {content !== null && (
        <div
          role="group"
          aria-label={region}
          data-slot="filter-row"
          className="flex min-w-0 flex-wrap items-center gap-1.5"
        >
          {content}
        </div>
      )}
    </CardSecondary>
  )
}

/** The set conditions in the row itself (`conditionsInRow`): they take what the search leaves and wrap within the group. */
function RowConditions({shown, chipForm}: {shown: ReadonlySet<string>; chipForm?: FilterChipForm}) {
  useReportConditionsInToolbar()
  const {content, region} = useFilterRowContent({inToolbar: true, shown, chipForm})
  if (content === null) return null
  return (
    <div role="group" aria-label={region} data-slot="filter-row" className={cn('flex min-w-0 flex-wrap items-center gap-1.5 py-2', LEAD_INSET_FIRST)}>
      {content}
    </div>
  )
}

type Presentation = ReturnType<typeof filterPresentationOf>

/** One quick filter in its form: a row of chips, a toggle, or a pill. `stacked`: the form of the menu, chips wrapping under their label. */
function QuickFilter({field, presentation, stacked = false}: {field: string; presentation: Presentation; stacked?: boolean}) {
  if (presentation === 'menu') return <FilterControl field={field} />
  return <FilterChips field={field} wrap={stacked} showLabel={stacked} />
}

/** A pinned filter of no group, or a group. `stacked`: the form of the menu, each group under its caption and each filter under its label. */
function QuickFilterUnitView({unit, presentation, stacked = false}: {unit: QuickFilterUnit; presentation: (fieldId: string) => Presentation; stacked?: boolean}) {
  if (unit.label === undefined) return <QuickFilter field={unit.fields[0]!} presentation={presentation(unit.fields[0]!)} stacked={stacked} />
  return (
    <div role="group" aria-label={unit.label} data-slot="quick-filter-group" className={cn('flex min-w-0', stacked ? 'flex-col items-start gap-2' : cn('items-center', GROUP_GAP))}>
      {stacked && (
        <span aria-hidden data-slot="quick-filter-caption" className="eyebrow shrink-0">
          {unit.label}
        </span>
      )}
      {unit.fields.map(fieldId => (
        <QuickFilter key={fieldId} field={fieldId} presentation={presentation(fieldId)} stacked={stacked} />
      ))}
    </div>
  )
}

interface MoreFiltersProps {
  /** The pinned filters and groups without room in the row, in order. */
  units: QuickFilterUnit[]
  label: string
  presentation: (fieldId: string) => Presentation
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Whether the pinned control of a field is on: it carries a condition, or a chip of it is pressed. */
function isControlOn<Row>(collection: Collection<Row>, fieldId: string, locale: string): boolean {
  const field = collection.fields.find(candidate => candidate.id === fieldId)
  if (field === undefined) return false
  const {filters} = collection.state
  const set = filterChipSet(field, {
    filters,
    dependencyFilters: [...collection.baseFilters, ...filters],
    rows: collection.allRows,
    locale,
    labels: {overdue: '', noDate: '', yes: '', no: '', presets: {}},
    referenceLabel: id => collection.referenceLabel(fieldId, id),
  })
  const carries = filters.some(condition => condition.field === fieldId)
  if (set === null) return carries
  const pressed = set.chips.some(chip => isChipActive(set, chip, filters, collection.currentUser?.id))
  // The switch of a done field states "is false" by being off; every other chip field is on with any condition of its own.
  return set.chips.some(chip => chip.inverted === true) ? pressed : pressed || carries
}

/** The menu at the end of the quick filters: the ones without room in the row, each in its form. */
function MoreFilters({units, label, presentation, open, onOpenChange}: MoreFiltersProps) {
  const collection = useCollectionContext()
  const filterLabels = useLabels('filterMenu', defaultFilterMenuLabels)
  const locale = useUiLocale()
  // How many of the controls inside are on: a pill with a value, a pressed switch or chip. A switch that is off, such
  // as "Done" while the view hides the finished rows, is not on.
  const active = units.flatMap(unit => unit.fields).filter(fieldId => isControlOn(collection, fieldId, locale)).length
  const chipOff = useChipOff()
  const quiet = useQuietChips()
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-overflow-more
          data-slot="more-filters"
          data-active={active > 0}
          // Quiet, the menu stays as plain as the controls around it and only its number says what is set inside.
          className={cn(quiet ? CHIP_FORM_QUIET : CHIP_FORM, CHIP_ACTION, active > 0 && !quiet ? CHIP_ON : chipOff)}
        >
          {label}
          {/* A count in a control is its flush compartment at the end, quiet its bare number: nothing follows it, not even the chevron. */}
          {active > 0 ? (
            <>
              <Count form={quiet ? 'plain' : 'flush'} tone="inherit" value={active} aria-hidden className={quiet ? 'font-semibold' : undefined} />
              <span className="sr-only">, {fillLabel(filterLabels.activeCount, {count: active})}</span>
            </>
          ) : (
            <ChevronDown aria-hidden className={CHIP_CHEVRON} />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={label} className="flex w-80 flex-col items-start gap-3 p-3">
        {units.map(unit => (
          <QuickFilterUnitView key={unit.key} unit={unit} presentation={presentation} stacked />
        ))}
      </PopoverContent>
    </Popover>
  )
}

function NarrowToolbar({
  actions,
  viewTypes,
  displayOptions,
  display = true,
  filterMenu = true,
  searchPlaceholder,
  search = true,
  showCount = false,
  filterChips,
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
  const filterable = new Map(filterableFields(collection.fields).map(field => [field.id, field]))
  const offered = collection.pinnedFilters.flatMap(id => {
    const field = filterable.get(id)
    return field !== undefined && isFilterOffered(field, collection) ? [field] : []
  })
  const chipFields = offered.filter(field => filterPresentationOf(field) === 'chips')
  const toggleFields = offered.filter(field => ['toggle', 'icon'].includes(filterPresentationOf(field)))
  return (
    <Card data-slot="toolbar" className={cn(FRAME_CLASS, className)}>
      <div ref={frameRef} data-slot="toolbar-row" className={cn(ROW_CLASS, NARROW_ROW)}>
        {search && (
          <div role="search" {...searchName(ariaLabel, ariaLabelledBy)} data-slot="search" className="min-w-0 flex-1">
            <SearchInput
              size="sm"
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
            <Button variant="outline" size="sm" icon={SlidersHorizontal} data-slot="filter-and-display" className={cn('shrink-0 pointer-coarse:min-w-tap', !search && 'mr-auto')}>
              {/* The name stays for assistive technology while the label is not shown. */}
              <span className="sr-only sm:not-sr-only">{display ? l.filterAndDisplay : filterLabels.trigger}</span>
              {count > 0 && (
                <>
                  <Count form="flush" value={count} aria-hidden />
                  <span className="sr-only">, {fillLabel(filterLabels.activeCount, {count})}</span>
                </>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="flex max-h-[85vh] flex-col gap-4 overflow-y-auto rounded-t-lg">
            <SheetHeader>
              <SheetTitle>{display ? l.filterAndDisplay : filterLabels.trigger}</SheetTitle>
              {display && <SheetDescription>{l.sheetDescription}</SheetDescription>}
            </SheetHeader>
            <section className="flex flex-col gap-2">
              <h2 className="caption font-medium text-foreground">{l.filterSection}</h2>
              {(chipFields.length > 0 || toggleFields.length > 0) && (
                <div data-slot="pinned-chips" className="flex flex-col gap-3 pb-1">
                  {chipFields.map(field => (
                    <FilterChips key={field.id} field={field.id} wrap showLabel />
                  ))}
                  {toggleFields.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {toggleFields.map(field => (
                        <FilterChips key={field.id} field={field.id} />
                      ))}
                    </div>
                  )}
                </div>
              )}
              {filterMenu && <FilterPanel />}
            </section>
            {display && (
              <section className="flex flex-col gap-2">
                <h2 className="caption font-medium text-foreground">{l.displaySection}</h2>
                <DisplayPanel viewTypes={viewTypes} options={displayOptions} />
              </section>
            )}
          </SheetContent>
        </Sheet>
        <ViewActions />
        <ActionMenu actions={actions ?? []} size="sm" linkComponent={linkComponent} />
      </div>
      <ConditionsArea shown={NO_FIELDS} chipForm={filterChips} />
    </Card>
  )
}
