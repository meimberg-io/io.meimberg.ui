'use client'

// A list of records as rows or as tiles. The frame around an entry (checkbox,
// actions, context menu, focus) and the mechanics (grouping, selection,
// keyboard, states) are the list's; what an entry shows is the caller's.
//
// The entries are list items and not options of a listbox: an entry holds
// controls of its own (checkbox, action button, menu, whatever the caller
// renders), which an option must not, and selecting is one thing an entry
// offers beside opening it, not the purpose of the list.

import {useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode} from 'react'
import {Badge} from '../../atoms/Badge'
import {visibleActions} from '../../lib/actions'
import {cn} from '../../lib/cn'
import type {Tone} from '../../lib/variants'
import {ActionButton} from '../../molecules/ActionButton'
import {ActionMenu, ActionMenuItems} from '../../molecules/ActionMenu'
import {Grid} from '../../particles/Grid'
import {ChevronRight} from '../../particles/icons'
import {Card} from '../../ui/card'
import {ContextMenu, ContextMenuContent, ContextMenuTrigger} from '../../ui/context-menu'
import {Skeleton} from '../../ui/skeleton'
import {useHasLayout} from '../collection/use-has-layout'
import {contextMenuActions} from '../data-table/BodyRows'
import {isNavigationKey, nextIndex} from '../data-table/keyboard'
import {LoadingLine} from '../data-table/LoadingLine'
import {rowCountLabel} from '../data-table/labels'
import {flattenItems, indexItemsByKey, rowItemKey, rowItems, type GroupItem, type GroupModel, type ListItem, type RowItem} from '../data-table/list-model'
import {SelectCheckbox} from '../data-table/SelectCheckbox'
import {EmptyBlock, ErrorBlock} from '../data-table/StateBlocks'
import {useControllable} from '../data-table/useControllable'
import {useRowSelection, type RowSelection} from '../data-table/use-row-selection'
import {useVirtualRows} from '../data-table/virtual'
import {DefaultRowLink, followRowLink, ROW_LINK_SLOT, rowLinkClick} from '../row-link'
import type {RowListLabels} from './labels'
import {RowFormScope} from './RowFormScope'
import type {RecordListBaseProps, RowListGroup, RowListGroupLabelContext, RowListItemContext} from './types'

const SKELETON_ENTRIES = 6
const FALLBACK_AREA_HEIGHT = 480
const DEFAULT_MIN_TILE_WIDTH = '16rem'

const ITEM_FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'

const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  destructive: 'text-destructive-text',
}

/** The bar on the leading edge of a tile with a tone. */
const TONE_BAR: Record<Tone, string> = {
  neutral: 'bg-muted-foreground/40',
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  info: 'bg-info',
  destructive: 'bg-destructive',
}

/** A click on one of these inside an entry belongs to the control, not to the entry. */
const INTERACTIVE = 'a[href], button, input, select, textarea, label, [role="button"], [role="checkbox"], [role="menuitem"], [contenteditable="true"]'

export interface RecordListProps<Row> extends RecordListBaseProps<Row> {
  layout: 'rows' | 'tiles'
  labels: RowListLabels
  renderItem: (row: Row, context: RowListItemContext<Row>) => ReactNode
  /**
   * Rows only: height of the scroll area; with it the entries are virtualised. `fill` takes the height of the
   * parent, which needs a definite one.
   */
  maxHeight?: number | string
  /** Tiles only: the narrowest a tile gets, as a CSS length. */
  minTileWidth?: string
  /** Tiles only: the narrowest a tile of one group gets; `undefined` keeps `minTileWidth`. */
  groupTileWidth?: (group: RowListGroup<Row>) => string | undefined
  /** Tiles only: the tone of a tile, shown as a bar on its leading edge. */
  tileTone?: (row: Row) => Tone | undefined
  /** `data-slot` of the root element. */
  slot: string
}

/** Consecutive rendered entries of one group: its header when it is rendered, then its rows. */
interface Block<Row> {
  groupKey: string | null
  header: {item: GroupItem<Row>; index: number} | null
  rows: {item: RowItem<Row>; index: number}[]
}

function toBlocks<Row>(items: readonly ListItem<Row>[], indexes: readonly number[]): Block<Row>[] {
  const blocks: Block<Row>[] = []
  for (const index of indexes) {
    const item = items[index]
    if (!item) continue
    const {groupKey} = item
    let block = blocks[blocks.length - 1]
    if (!block || block.groupKey !== groupKey || item.kind === 'group') {
      block = {groupKey, header: null, rows: []}
      blocks.push(block)
    }
    if (item.kind === 'group') block.header = {item, index}
    else block.rows.push({item, index})
  }
  return blocks
}

/**
 * Where ArrowDown or ArrowUp leads in a grid of tiles: to the nearest entry in
 * that direction that stands in the same column; a group header on the way
 * takes the focus. Without a layout (no width) the entries count as one column.
 */
function verticalTarget<Row>(container: HTMLElement, items: readonly ListItem<Row>[], current: number, step: 1 | -1): number {
  const last = items.length - 1
  const linear = Math.min(last, Math.max(0, current + step))
  if (items[current]?.kind !== 'row') return linear
  const elements = new Map(Array.from(container.querySelectorAll<HTMLElement>('[data-key]')).map(element => [element.dataset.key, element]))
  const origin = elements.get(items[current]!.key)?.getBoundingClientRect()
  if (!origin || origin.width === 0) return linear
  for (let index = current + step; index >= 0 && index <= last; index += step) {
    const item = items[index]!
    if (item.kind === 'group') return index
    const rect = elements.get(item.key)?.getBoundingClientRect()
    if (rect && Math.abs(rect.left - origin.left) < 1 && Math.abs(rect.top - origin.top) >= 1) return index
  }
  return step === 1 ? last : 0
}

interface EntryShared<Row> {
  layout: 'rows' | 'tiles'
  labels: RowListLabels
  selectable: boolean
  selection: RowSelection
  measureRef?: (element: Element | null) => void
  onActivate: (key: string) => void
  props: Pick<
    RecordListProps<Row>,
    | 'rowActions'
    | 'onRowOpen'
    | 'rowHref'
    | 'linkComponent'
    | 'renderItem'
    | 'getRowId'
    | 'groupLabel'
    | 'groupDescription'
    | 'groupSummary'
    | 'groupActions'
    | 'rowForm'
    | 'tileTone'
  >
}

interface EntryProps<Row> extends EntryShared<Row> {
  item: RowItem<Row>
  index: number
  active: boolean
  /** The entry is open elsewhere, e.g. in a detail panel. */
  current: boolean
  focused: boolean
  group: RowListGroup<Row> | null
  /** Room for the entries left out before this one, between the kept entry and the window. */
  gapBefore?: number
}

function Entry<Row>({item, index, active, current, focused, group, gapBefore, layout, labels, selectable, selection, measureRef, onActivate, props}: EntryProps<Row>) {
  const {rowActions, onRowOpen, renderItem, rowForm, linkComponent: Link = DefaultRowLink} = props
  const tone = layout === 'tiles' ? props.tileTone?.(item.row) : undefined
  const contentId = useId()
  const href = props.rowHref?.(item.row)
  const linked = href !== undefined
  const selected = selection.isSelected(item.id)
  const actions = rowActions?.(item.row)
  const primary = actions?.primary && !actions.primary.hidden ? actions.primary : undefined
  const menuActions = rowActions ? contextMenuActions({rowActions}, item.row) : []

  const onClick = onRowOpen
    ? (event: MouseEvent<HTMLElement>) => {
        const target = event.target as HTMLElement
        // A click inside a menu of the entry reaches it through the portal of the menu.
        if (!event.currentTarget.contains(target) || target.closest(INTERACTIVE)) return
        if (window.getSelection()?.toString()) return
        onRowOpen(item.row)
      }
    : undefined

  const primaryButton = primary && (
    <span className={cn('hover-reveal inline-flex', linked && 'relative z-1')}>
      <ActionButton action={primary} iconOnly size="sm" tabIndex={active ? 0 : -1} />
    </span>
  )
  const content = (
    <>
      {tone !== undefined && <span aria-hidden data-slot="tile-tone" className={cn('absolute inset-y-0 left-0 w-1', TONE_BAR[tone])} />}
      {selectable && (
        <SelectCheckbox
          state={selected}
          label={labels.selectRow}
          tabbable={false}
          className={cn(layout === 'tiles' ? 'mt-0.5 shrink-0' : 'shrink-0', linked && 'relative z-1')}
          onToggle={range => selection.toggleRow(item.id, range)}
        />
      )}
      {/* With an address the whole entry is the link: it lies over the content, below the controls. */}
      {linked && (
        <Link
          href={href}
          data-slot={ROW_LINK_SLOT}
          tabIndex={-1}
          aria-labelledby={contentId}
          className="absolute inset-0 rounded-[inherit] outline-none"
          onClick={rowLinkClick(onRowOpen === undefined ? undefined : () => onRowOpen(item.row))}
        />
      )}
      <div id={contentId} data-slot="content" className="min-w-0 flex-1">
        {rowForm ? (
          <RowFormScope row={item.row} id={item.id} spec={rowForm}>
            {renderItem(item.row, {selected, focused, group})}
          </RowFormScope>
        ) : (
          renderItem(item.row, {selected, focused, group})
        )}
      </div>
      {actions && (primary || actions.menu) && (
        <div data-slot="actions" className={cn('flex shrink-0 items-center gap-1', layout === 'tiles' && 'flex-col')}>
          {layout === 'rows' && primaryButton}
          {actions.menu && (
            <span className={cn('inline-flex', linked && 'relative z-1')}>
              <ActionMenu actions={actions.menu} label={labels.moreActions} tabIndex={active ? 0 : -1} />
            </span>
          )}
          {/* In a tile the two controls stand above each other, the menu first: the content keeps its width. */}
          {layout === 'tiles' && primaryButton}
        </div>
      )}
    </>
  )

  const shared = {
    ref: measureRef,
    role: 'listitem',
    'data-slot': 'entry',
    'data-key': item.key,
    'data-index': index,
    'data-selected': selected || undefined,
    'data-current': current || undefined,
    'aria-current': current || undefined,
    tabIndex: active ? 0 : -1,
    style: gapBefore === undefined ? undefined : {marginTop: gapBefore},
    onFocus: () => onActivate(item.key),
    onClick,
  }
  const element =
    layout === 'tiles' ? (
      <Card
        {...shared}
        data-tone={tone}
        className={cn(
          'group relative flex h-full items-start gap-3 overflow-hidden p-4 transition-colors hover:border-muted-foreground/40 data-[selected]:border-primary data-[selected]:bg-surface-2 data-[current]:border-primary data-[current]:bg-surface-3',
          ITEM_FOCUS,
          (onRowOpen || linked) && 'cursor-pointer',
        )}
      >
        {content}
      </Card>
    ) : (
      <div
        {...shared}
        className={cn(
          'group relative flex min-h-row items-center gap-3 border-b px-cell-x py-1.5 hover:bg-surface-2 data-[selected]:bg-surface-2 data-[current]:bg-surface-3',
          ITEM_FOCUS,
          (onRowOpen || linked) && 'cursor-pointer',
        )}
      >
        {content}
      </div>
    )

  if (!rowActions) return element
  // An entry without actions keeps the browser's menu. The menu is not modal:
  // the rest of the list stays reachable for assistive technology while it is open.
  return (
    <ContextMenu modal={false}>
      <ContextMenuTrigger asChild disabled={menuActions.length === 0}>
        {element}
      </ContextMenuTrigger>
      {menuActions.length > 0 && (
        <ContextMenuContent aria-label={labels.moreActions}>
          <ActionMenuItems frame="context" actions={menuActions} />
        </ContextMenuContent>
      )}
    </ContextMenu>
  )
}

interface GroupHeaderProps<Row> extends EntryShared<Row> {
  item: GroupItem<Row>
  index: number
  active: boolean
  group: RowListGroup<Row> | undefined
  labelId: string
  descriptionId: string
  onToggle: (key: string) => void
  gapBefore?: number
}

/** The sentence a list shows about one group; `undefined` when it has none. */
function groupDescriptionOf<Row>(props: Pick<RecordListProps<Row>, 'groupDescription'>, item: GroupItem<Row>, group: RowListGroup<Row> | undefined): string | undefined {
  return props.groupDescription?.(groupLabelContext(item, group)) || undefined
}

/** What the renderers of a group header receive: key, rows and the group's own label. */
function groupLabelContext<Row>(item: GroupItem<Row>, group: RowListGroup<Row> | undefined): RowListGroupLabelContext<Row> {
  return {key: item.groupKey, rows: item.group.rows, label: group?.label ?? item.groupKey}
}

function GroupHeader<Row>({item, index, active, group, labelId, descriptionId, gapBefore, layout, labels, selectable, selection, measureRef, onActivate, onToggle, props}: GroupHeaderProps<Row>) {
  const {collapsed, groupKey} = item
  const ids = item.group.rows.map(props.getRowId)
  const context = groupLabelContext(item, group)
  const label = props.groupLabel ? props.groupLabel(context) : context.label
  const description = groupDescriptionOf(props, item, group)
  const summary = props.groupSummary?.(context)
  const hasSummary = summary != null && summary !== false
  // In a grid of tiles a group is a section of the page: its label is a heading.
  const Label = layout === 'tiles' ? 'h3' : 'span'
  const actions = group && props.groupActions ? visibleActions(props.groupActions(group)) : []
  const direct = actions.find(action => action.primary)
  const inMenu = actions.filter(action => action !== direct)
  const hasAggregates = group?.aggregates !== undefined && group.aggregates.length > 0
  return (
    <div
      ref={measureRef}
      data-slot="group-header"
      data-key={item.key}
      data-index={index}
      data-state={collapsed ? 'collapsed' : 'expanded'}
      tabIndex={active ? 0 : -1}
      style={gapBefore === undefined ? undefined : {marginTop: gapBefore}}
      className={cn(
        'flex min-h-row flex-wrap items-center gap-x-2 gap-y-1 py-1 font-medium',
        layout === 'rows' ? 'border-b bg-surface-2 px-cell-x' : 'rounded-md border-b px-1',
        ITEM_FOCUS,
      )}
      onFocus={() => onActivate(item.key)}
    >
      {selectable && (
        <SelectCheckbox state={selection.stateOf(ids)} label={labels.selectGroup} tabbable={false} className="shrink-0" onToggle={() => selection.toggleMany(ids)} />
      )}
      <button
        type="button"
        tabIndex={-1}
        aria-expanded={!collapsed}
        aria-label={collapsed ? labels.groupExpand : labels.groupCollapse}
        aria-describedby={description ? descriptionId : undefined}
        className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm hover:bg-foreground/10"
        onClick={() => onToggle(groupKey)}
      >
        <ChevronRight aria-hidden className={cn('size-4', !collapsed && 'rotate-90')} />
      </button>
      <Label id={labelId} className="min-w-0 truncate">
        {label}
      </Label>
      <Badge compact>
        <span aria-hidden>{item.group.count}</span>
        <span className="sr-only">{rowCountLabel(labels, item.group.count)}</span>
      </Badge>
      {description && (
        <span id={descriptionId} data-slot="group-description" className="min-w-0 truncate body-sm font-normal text-muted-foreground">
          {description}
        </span>
      )}
      {hasSummary && (
        <div data-slot="group-summary" className="ml-auto flex shrink-0 items-center gap-1.5 font-normal">
          {summary}
        </div>
      )}
      {hasAggregates && (
        <dl data-slot="aggregates" className={cn('flex flex-wrap items-baseline justify-end gap-x-4 gap-y-1', !hasSummary && 'ml-auto')}>
          {group?.aggregates?.map(aggregate => (
            <div key={aggregate.label} className="flex items-baseline gap-1">
              <dt className="caption font-normal text-muted-foreground">{aggregate.label}</dt>
              <dd data-tone={aggregate.tone} className={cn('body-sm font-medium tabular-nums', aggregate.tone && TONE_TEXT[aggregate.tone])}>
                {aggregate.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {actions.length > 0 && (
        <div data-slot="group-actions" className={cn('flex shrink-0 items-center gap-1 font-normal', !hasAggregates && !hasSummary && 'ml-auto')}>
          {direct && <ActionButton action={direct} size="xs" variant="ghost" menuAlign="end" tabIndex={active ? 0 : -1} />}
          <ActionMenu actions={inMenu} size="xs" label={labels.groupActions} tabIndex={active ? 0 : -1} />
        </div>
      )}
    </div>
  )
}

function SkeletonEntries({layout, minTileWidth}: {layout: 'rows' | 'tiles'; minTileWidth: string}) {
  const entries = Array.from({length: SKELETON_ENTRIES}, (_, index) => index)
  if (layout === 'tiles') {
    return (
      <Grid aria-hidden minItemWidth={minTileWidth} gap="md">
        {entries.map(index => (
          <Card key={index} className="flex flex-col gap-2 p-4">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
          </Card>
        ))}
      </Grid>
    )
  }
  return (
    <div aria-hidden>
      {entries.map(index => (
        <div key={index} className="flex min-h-row items-center gap-3 border-b px-cell-x py-1.5">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-1/5" />
        </div>
      ))}
    </div>
  )
}

export function RecordList<Row>(props: RecordListProps<Row>) {
  const {layout, labels, rows, getRowId, groups, maxHeight, loading = false, error = null, empty, className, slot} = props
  const minTileWidth = props.minTileWidth ?? DEFAULT_MIN_TILE_WIDTH
  const scrollRef = useRef<HTMLDivElement>(null)
  const idPrefix = useId()

  const groupsByKey = useMemo(() => new Map((groups ?? []).map(group => [group.key, group])), [groups])
  const tileWidthOf = (groupKey: string | null) => {
    const group = groupKey === null ? undefined : groupsByKey.get(groupKey)
    return (group === undefined ? undefined : props.groupTileWidth?.(group)) ?? minTileWidth
  }
  const groupModels = useMemo<GroupModel<Row>[] | null>(
    () => (groups ? groups.map(group => ({key: group.key, rows: group.rows, count: group.count ?? group.rows.length, aggregates: {}})) : null),
    [groups],
  )
  const [collapsed, setCollapsed] = useControllable<string[]>(props.collapsedGroups, props.onCollapsedGroupsChange, [])
  const collapsedSet = useMemo(() => new Set(collapsed), [collapsed])
  const items = useMemo(() => flattenItems(rows, groupModels, getRowId, collapsedSet), [rows, groupModels, getRowId, collapsedSet])
  const indexByKey = useMemo(() => indexItemsByKey(items), [items])

  const [selected, setSelected] = useControllable<string[]>(props.selection, props.onSelectionChange, [])
  const selectable = props.selection !== undefined || props.onSelectionChange !== undefined
  // Select all of a group covers its rows also while it is collapsed.
  const allIds = useMemo(
    () => (groupModels ? groupModels.flatMap(group => group.rows.map(getRowId)) : rows.map(getRowId)),
    [groupModels, rows, getRowId],
  )
  const shownIds = useMemo(() => rowItems(items).map(item => item.id), [items])
  const selection = useRowSelection({selection: selected, onChange: setSelected, allIds, shownIds})

  const noRows = allIds.length === 0
  const showSkeleton = loading && noRows && !error
  const showEmpty = !loading && noRows && !error
  const showItems = !error && !noRows
  const hasLayout = useHasLayout()
  const fills = layout === 'rows' && maxHeight === 'fill' && hasLayout
  // Without layout there is no height to fill: the list grows and renders every row.
  const virtualised = layout === 'rows' && maxHeight !== undefined && (maxHeight !== 'fill' || hasLayout)

  const getKey = useCallback((index: number) => items[index]?.key ?? String(index), [items])
  const [activeKey, setActiveKey] = useState<string | null>(null)
  // The entry open elsewhere becomes the active entry: the Tab key enters the list there and it stays in the DOM.
  const currentKey = props.currentRowId == null ? null : rowItemKey(props.currentRowId)
  const [adoptedKey, setAdoptedKey] = useState<string | null>(null)
  if (currentKey !== adoptedKey) {
    setAdoptedKey(currentKey)
    if (currentKey !== null) setActiveKey(currentKey)
  }
  const virtual = useVirtualRows({
    enabled: virtualised && showItems,
    count: items.length,
    getKey,
    scrollRef,
    initialHeight: typeof maxHeight === 'number' ? maxHeight : FALLBACK_AREA_HEIGHT,
    header: false,
    // The active entry stays in the DOM while the list scrolls away from it: it may hold the focus.
    keep: activeKey === null ? undefined : indexByKey.get(activeKey),
  })
  const renderedIndexes = useMemo(() => (virtualised ? virtual.indexes : items.map((_, index) => index)), [virtualised, virtual.indexes, items])
  const blocks = useMemo(() => toBlocks(items, renderedIndexes), [items, renderedIndexes])

  // The open entry comes into view when it changes, and once it is among the entries when they arrive later.
  const currentIndex = currentKey === null ? undefined : indexByKey.get(currentKey)
  const currentShown = currentIndex !== undefined
  const latestCurrentIndex = useRef(currentIndex)
  useLayoutEffect(() => {
    latestCurrentIndex.current = currentIndex
  })
  const {virtualizer} = virtual
  useEffect(() => {
    const index = latestCurrentIndex.current
    if (currentKey === null || !currentShown || index === undefined) return
    if (virtualised) virtualizer.scrollToIndex(index, {align: 'auto'})
    else scrollRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.scrollIntoView({block: 'nearest'})
  }, [currentKey, currentShown, virtualised, virtualizer])

  const [focusWithin, setFocusWithin] = useState(false)
  const firstRendered = renderedIndexes[0] !== undefined ? items[renderedIndexes[0]]?.key : undefined
  const tabbableKey = activeKey !== null && renderedIndexes.some(index => items[index]?.key === activeKey) ? activeKey : firstRendered

  const pendingFocus = useRef<string | null>(null)
  useLayoutEffect(() => {
    const key = pendingFocus.current
    if (key === null || !scrollRef.current) return
    const element = Array.from(scrollRef.current.querySelectorAll<HTMLElement>('[data-key]')).find(candidate => candidate.dataset.key === key)
    if (!element) return
    pendingFocus.current = null
    element.focus()
  })

  const focusItem = (index: number) => {
    const item = items[index]
    if (!item) return
    pendingFocus.current = item.key
    if (virtualised) virtual.virtualizer.scrollToIndex(index, {align: 'auto'})
    if (item.key === activeKey) {
      scrollRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.focus()
      return
    }
    setActiveKey(item.key)
  }

  const toggleGroup = (key: string) => setCollapsed(collapsedSet.has(key) ? collapsed.filter(entry => entry !== key) : [...collapsed, key])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement
    // Keys pressed in a control of an entry belong to the control.
    if (target.dataset.key === undefined) return
    const index = indexByKey.get(target.dataset.key) ?? -1
    const item = items[index]
    if (!item) return

    if ((event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) && item.kind === 'row' && contextMenuActions(props, item.row).length > 0) {
      // The keyboard opens the menu of the entry under the focus, at the focus.
      event.preventDefault()
      const anchor = target.getBoundingClientRect()
      target.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true, clientX: anchor.left, clientY: anchor.bottom}))
      return
    }
    if (layout === 'tiles' && (event.key === 'ArrowDown' || event.key === 'ArrowUp') && scrollRef.current) {
      event.preventDefault()
      focusItem(verticalTarget(scrollRef.current, items, index, event.key === 'ArrowDown' ? 1 : -1))
      return
    }
    if (isNavigationKey(event.key)) {
      event.preventDefault()
      focusItem(nextIndex(event.key, index, items.length))
      return
    }
    if (item.kind === 'group') {
      if (event.key === 'Enter' || (event.key === 'ArrowRight' && item.collapsed) || (event.key === 'ArrowLeft' && !item.collapsed)) {
        event.preventDefault()
        toggleGroup(item.groupKey)
      } else if (event.key === ' ' && selectable) {
        event.preventDefault()
        selection.toggleMany(item.group.rows.map(getRowId))
      }
      return
    }
    if (layout === 'tiles' && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
      event.preventDefault()
      focusItem(nextIndex(event.key === 'ArrowRight' ? 'ArrowDown' : 'ArrowUp', index, items.length))
    } else if (event.key === 'Enter' && props.onRowOpen) {
      event.preventDefault()
      props.onRowOpen(item.row)
    } else if (event.key === 'Enter' && props.rowHref && followRowLink(event.target as Element)) {
      event.preventDefault()
    } else if (event.key === ' ' && selectable) {
      event.preventDefault()
      selection.toggleRow(item.id, event.shiftKey)
    }
  }

  const labelledBy = props['aria-labelledby']
  const name = {'aria-labelledby': labelledBy, 'aria-label': labelledBy ? undefined : (props['aria-label'] ?? labels.region)}
  const shared: EntryShared<Row> = {
    layout,
    labels,
    selectable,
    selection,
    measureRef: virtualised ? virtual.virtualizer.measureElement : undefined,
    onActivate: setActiveKey,
    props,
  }

  const renderRows = (block: Block<Row>) => {
    const group = block.groupKey === null ? null : (groupsByKey.get(block.groupKey) ?? null)
    return block.rows.map(({item, index}) => (
      <Entry
        key={item.key}
        item={item}
        index={index}
        active={item.key === tabbableKey}
        current={item.key === currentKey}
        focused={focusWithin && item.key === activeKey}
        group={group}
        gapBefore={virtualised ? virtual.gapBefore.get(index) : undefined}
        {...shared}
      />
    ))
  }
  const listOf = (block: Block<Row>, listName: {'aria-labelledby'?: string; 'aria-label'?: string}) =>
    layout === 'tiles' ? (
      <Grid role="list" {...listName} minItemWidth={tileWidthOf(block.groupKey)} gap="md">
        {renderRows(block)}
      </Grid>
    ) : (
      <div role="list" {...listName}>
        {renderRows(block)}
      </div>
    )

  const grouped = groupModels !== null
  const body = showItems && (
    <div
      {...(grouped ? {role: 'group', ...name} : {})}
      className={cn(layout === 'tiles' ? 'flex flex-col gap-4' : '-mb-px', loading && 'cursor-progress')}
      style={virtualised ? {paddingTop: virtual.paddingTop, paddingBottom: virtual.paddingBottom} : undefined}
    >
      {blocks.map(block => {
        if (block.groupKey === null) return <div key="rows">{listOf(block, name)}</div>
        const header = block.header
        // A group whose header is outside the rendered window has no element that names it.
        const labelId = header ? `${idPrefix}-group-${header.index}` : ''
        const descriptionId = `${labelId}-description`
        const groupName = header ? {'aria-labelledby': labelId} : {}
        const described = header && groupDescriptionOf(props, header.item, groupsByKey.get(block.groupKey)) !== undefined ? {'aria-describedby': descriptionId} : {}
        return (
          <div key={`group:${block.groupKey}`} role="group" {...groupName} {...described} className={layout === 'tiles' ? 'flex flex-col gap-3' : undefined}>
            {header && (
              <GroupHeader
                item={header.item}
                index={header.index}
                active={header.item.key === tabbableKey}
                group={groupsByKey.get(block.groupKey)}
                labelId={labelId}
                descriptionId={descriptionId}
                gapBefore={virtualised ? virtual.gapBefore.get(header.index) : undefined}
                onToggle={toggleGroup}
                {...shared}
              />
            )}
            {block.rows.length > 0 && listOf(block, groupName)}
          </div>
        )
      })}
    </div>
  )

  return (
    <div
      data-slot={slot}
      // Filling: the frame takes at most the height of its parent and the scroll area shrinks inside it.
      className={cn('relative', layout === 'rows' && 'overflow-hidden rounded-lg border bg-card', fills && 'flex max-h-full min-h-0 flex-col', className)}
    >
      <LoadingLine active={loading && showItems} className="top-0" />
      <div
        ref={scrollRef}
        aria-busy={loading || undefined}
        style={virtualised && !fills ? {maxHeight} : undefined}
        // Positioned: what is positioned inside an entry or a header scrolls with it.
        className={cn(virtualised && 'relative overflow-auto')}
        onKeyDown={onKeyDown}
        onFocus={() => setFocusWithin(true)}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocusWithin(false)
        }}
      >
        {error && <ErrorBlock error={error} labels={labels} />}
        {showSkeleton && <SkeletonEntries layout={layout} minTileWidth={minTileWidth} />}
        {showEmpty && <EmptyBlock empty={empty} labels={labels} />}
        {body}
      </div>
      <div role="status" className="sr-only">
        {loading ? labels.loading : null}
      </div>
    </div>
  )
}
