'use client'

// A list of records as rows or as tiles. The frame around an entry (checkbox,
// actions, context menu, focus) and the mechanics (grouping, selection,
// keyboard, states) are the list's; what an entry shows is the caller's. Rows,
// tiles and entries of a flow take parts (title, meta, …), which the list lays
// out (E-08). Rows and tiles follow their own width: a narrow one puts the
// meta under the title and its direct action into the menu (A-19).
//
// The entries are list items and not options of a listbox: an entry holds
// controls of its own (checkbox, action button, menu, whatever the caller
// renders), which an option must not, and selecting is one thing an entry
// offers beside opening it, not the purpose of the list.
//
// Three layouts: `rows` one entry per line, `tiles` a grid of cards, `flow`
// entries that wrap like words, sized by their weight, e.g. a tag cloud.
//
// With `groupMove` an entry can change its group: dragged onto another group,
// which the list highlights while the entry is over it, or through "Move to"
// in its menu, the way the keyboard and assistive technology take. With
// `rowDraggable` entries are dragged onto targets of the app as well; the drag
// carries the row id as `text/plain` and as `ROW_DRAG_TYPE`.

import {useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject} from 'react'
import {visibleActions, type Action, type RowActions} from '../../lib/actions'
import {cn} from '../../lib/cn'
import type {Tone} from '../../lib/variants'
import {ActionButton} from '../../atoms/ActionButton'
import {ActionMenu, ActionMenuItems} from '../../atoms/ActionMenu'
import {Grid} from '../../layout/Grid'
import {Count} from '../../particles/Count'
import {ChevronRight, FolderInput} from '../../particles/icons'
import {Card} from '../../ui/card'
import {ContextMenu, ContextMenuContent, ContextMenuTrigger} from '../../ui/context-menu'
import {Skeleton} from '../../ui/skeleton'
import {useListPageContext} from '../../hooks/list-page-context'
import {useHasLayout} from '../collection/use-has-layout'
import {contextMenuActions} from '../data-table/BodyRows'
import {isNavigationKey, nextIndex} from '../data-table/keyboard'
import {LoadingLine} from '../data-table/LoadingLine'
import {groupCountLabel} from '../data-table/labels'
import {
  flattenItems,
  focusableIndex,
  indexItemsByKey,
  rowItemKey,
  rowItems,
  type GroupItem,
  type GroupModel,
  type HintItem,
  type ListItem,
  type RowItem,
} from '../data-table/list-model'
import {SelectCheckbox} from '../data-table/SelectCheckbox'
import {EMPHASIS_TINT} from '../data-table/table-styles'
import {EmptyBlock, ErrorBlock} from '../data-table/StateBlocks'
import {useControllable} from '../data-table/useControllable'
import {useRowSelection, type RowSelection} from '../data-table/use-row-selection'
import {useVirtualRows} from '../data-table/virtual'
import {DefaultRowLink, followRowLink, ROW_LINK_SLOT, rowLinkClick} from '../row-link'
import {GroupMarkView} from '../collection/group-mark'
import {TILE_HOVER} from '../tile-link'

/** How long after a new set of entries arrives an entry that mounts still rises in. */
const ENTRANCE_WINDOW_MS = 250
import {toggleOnGroupHeadClick} from '../group-head-toggle'
import {MetaItems, shownMetaItems} from '../../organisms/MetaRow'
import {PRESSURE_BAND} from '../../lib/visual-language'
import type {RowListLabels} from './labels'
import type {EntryRoleParts, EntryRoles} from './role-parts'
import {RowFormScope} from './RowFormScope'
import {useGlideOnResize} from '../glide'
import {useHeldTileWidth} from '../held-tile-width'
import {useListPageDetail} from '../../hooks/list-detail-context'
import {ROW_DRAG_TYPE, type RecordListBaseProps, type RowListGroup, type RowListGroupLabelContext, type RowListItemContext, type RowParts, type TileParts} from './types'

const SKELETON_ENTRIES = 6
/** Widths of the placeholders of a flow, so the skeleton wraps like words. */
const SKELETON_FLOW_WIDTHS = ['w-16', 'w-24', 'w-12', 'w-20', 'w-28', 'w-14', 'w-24', 'w-16', 'w-20', 'w-12']
const FALLBACK_AREA_HEIGHT = 480
/** The room between two group cards of a list of rows, in px. */
const GROUP_GAP = 16
/** The edge of a group card of a list of rows, in px. */
const CARD_EDGE = 1
/** The least height of the head of a group card, its bottom hairline included: more room than a row. */
const GROUP_HEAD_MIN_HEIGHT = '3rem'
const DEFAULT_MIN_TILE_WIDTH = '18rem'

const ITEM_FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'

/** The element of a heading by its level; below `h6` the outline has no deeper level. */
const HEADING_TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const
const headingIndexOf = (level: number) => Math.min(Math.max(level, 1), HEADING_TAGS.length) - 1

const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  ai: 'text-ai-text',
  destructive: 'text-destructive-text',
}

/** The bar on the leading edge of a tile with a tone. */
const TONE_BAR: Record<Tone, string> = {
  neutral: 'mark-neutral',
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  info: 'bg-info',
  ai: 'bg-ai',
  destructive: 'bg-destructive',
}

/** The type steps of an entry of a flow, from the lightest weight to the heaviest. */
const WEIGHT_STEPS = ['caption', 'body', 'heading-3', 'heading-2'] as const
/** The step of an entry of a flow without `weight`, or of a flow whose entries all weigh the same. */
const DEFAULT_WEIGHT_STEP = 1

/** The type step of each weight between the lightest and the heaviest of `weights`. */
function weightStepOf(weights: readonly number[]): (weight: number) => number {
  const finite = weights.filter(Number.isFinite)
  if (finite.length === 0) return () => DEFAULT_WEIGHT_STEP
  const min = Math.min(...finite)
  const max = Math.max(...finite)
  if (max === min) return () => DEFAULT_WEIGHT_STEP
  const last = WEIGHT_STEPS.length - 1
  return weight => (Number.isFinite(weight) ? Math.round(((Math.min(max, Math.max(min, weight)) - min) / (max - min)) * last) : 0)
}

/** A click on one of these inside an entry belongs to the control, not to the entry. */
const INTERACTIVE = 'a[href], button, input, select, textarea, label, [role="button"], [role="checkbox"], [role="menuitem"], [contenteditable="true"]'

/** How the entries of a grouped list change their group (R-12 menu, drag and drop). */
export interface RecordListGroupMove<Row> {
  /** Whether the row may change its group at all, e.g. its grouping field is editable for it. */
  canMove: (row: Row) => boolean
  /** Whether the row may go into the group `key`. */
  accepts: (row: Row, key: string) => boolean
  /** The group's name in the menu "Move to". */
  label: (key: string) => string
  /** Moves the row into the group `key`; a promise marks the entry busy until it settles. */
  move: (row: Row, key: string) => void | Promise<void>
}

export interface RecordListProps<Row> extends RecordListBaseProps<Row> {
  layout: 'rows' | 'tiles' | 'flow'
  labels: RowListLabels
  /** Rows: the parts of a row, laid out by the list. */
  renderRow?: (row: Row, context: RowListItemContext<Row>) => RowParts
  /** Tiles and flow: the parts of an entry, laid out by the list; a flow shows leading, title and meta. */
  renderTile?: (row: Row, context: RowListItemContext<Row>) => TileParts
  /**
   * Rows only: height of the scroll area; with it the entries are virtualised. `fill` takes the height of the
   * parent, which needs a definite one.
   */
  maxHeight?: number | string
  /** Tiles only: the narrowest a tile gets, as a CSS length. */
  minTileWidth?: string
  /** Tiles only: `hold` keeps the width of the tiles while a detail area stands beside the list (`useHeldTileWidth`). */
  tileWidth?: 'fill' | 'hold'
  /** Tiles only: the narrowest a tile of one group gets; `undefined` keeps `minTileWidth`. */
  groupTileWidth?: (group: RowListGroup<Row>) => string | undefined
  /** Tiles only: the tone of a tile, shown as a bar on its leading edge; in a flow as a dot before the content. */
  tileTone?: (row: Row) => Tone | undefined
  /** Tiles and flow: the whole entry stands out, with a surface tinted in the primary colour and no frame. */
  tileEmphasis?: (row: Row) => boolean
  /** Flow only: the weight of an entry; the type size steps from the lightest entry of the list to the heaviest. */
  weight?: (row: Row) => number
  /** Entries change their group by drag and drop and through "Move to" in their menu. */
  groupMove?: RecordListGroupMove<Row>
  /** Rows and tiles: what the roles of the collection's fields add to an entry (check, due date, context, done). */
  entryRoles?: EntryRoles<Row>
  /** `data-slot` of the root element. */
  slot: string
}

/** Consecutive rendered entries of one group: its header when it is rendered, its hint, then its rows. */
interface Block<Row> {
  groupKey: string | null
  header: {item: GroupItem<Row>; index: number} | null
  hint: {item: HintItem<Row>; index: number} | null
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
      block = {groupKey, header: null, hint: null, rows: []}
      blocks.push(block)
    }
    if (item.kind === 'group') block.header = {item, index}
    else if (item.kind === 'hint') block.hint = {item, index}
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
  const linear = focusableIndex(items, current, Math.min(last, Math.max(0, current + step)))
  if (items[current]?.kind !== 'row') return linear
  const elements = new Map(Array.from(container.querySelectorAll<HTMLElement>('[data-key]')).map(element => [element.dataset.key, element]))
  const origin = elements.get(items[current]!.key)?.getBoundingClientRect()
  if (!origin || origin.width === 0) return linear
  for (let index = current + step; index >= 0 && index <= last; index += step) {
    const item = items[index]!
    if (item.kind === 'group') return index
    if (item.kind === 'hint') continue
    const rect = elements.get(item.key)?.getBoundingClientRect()
    if (rect && Math.abs(rect.left - origin.left) < 1 && Math.abs(rect.top - origin.top) >= 1) return index
  }
  return step === 1 ? last : 0
}

/**
 * Where ArrowDown or ArrowUp leads in a flow: to the entry of the next line in that direction whose middle stands
 * nearest to the middle of the current one; a group header on the way takes the focus. Without a layout the
 * entries count as one line each.
 */
function flowVerticalTarget<Row>(container: HTMLElement, items: readonly ListItem<Row>[], current: number, step: 1 | -1): number {
  const last = items.length - 1
  const linear = focusableIndex(items, current, Math.min(last, Math.max(0, current + step)))
  if (items[current]?.kind !== 'row') return linear
  const elements = new Map(Array.from(container.querySelectorAll<HTMLElement>('[data-key]')).map(element => [element.dataset.key, element]))
  const origin = elements.get(items[current]!.key)?.getBoundingClientRect()
  if (!origin || origin.width === 0) return linear
  const middle = (rect: DOMRect) => rect.left + rect.width / 2
  let lineTop: number | null = null
  let best = -1
  let bestDistance = Infinity
  for (let index = current + step; index >= 0 && index <= last; index += step) {
    const item = items[index]!
    if (item.kind === 'group') return best === -1 ? index : best
    if (item.kind === 'hint') continue
    const rect = elements.get(item.key)?.getBoundingClientRect()
    if (!rect) continue
    if (lineTop === null) {
      if (Math.abs(rect.top - origin.top) < 1) continue
      lineTop = rect.top
    } else if (Math.abs(rect.top - lineTop) >= 1) break
    const distance = Math.abs(middle(rect) - middle(origin))
    if (distance < bestDistance) {
      best = index
      bestDistance = distance
    }
  }
  return best === -1 ? current : best
}

interface EntryShared<Row> {
  layout: 'rows' | 'tiles' | 'flow'
  labels: RowListLabels
  selectable: boolean
  selection: RowSelection
  measureRef?: (element: Element | null) => void
  onActivate: (key: string) => void
  /** The type step of an entry of a flow. */
  weightStep: (row: Row) => number
  /** The level of the heading the list stands under; group labels and tile titles take the levels below it. */
  headingLevel: number
  /** Ids of the rows whose move into another group has not settled yet. */
  moving: ReadonlySet<string>
  /** The row being dragged. */
  draggedRow: Row | null
  /** A new set of entries is arriving: an entry that mounts now rises in, one after the other by its index. */
  entering: boolean
  /** The drag of an entry; `undefined` while no entry can be dragged. */
  drag?: {
    canDrag: (row: Row) => boolean
    start: (item: RowItem<Row>, dataTransfer: DataTransfer) => void
    end: (item: RowItem<Row>, dropped: boolean) => void
  }
  props: Pick<
    RecordListProps<Row>,
    | 'rowActions'
    | 'onRowOpen'
    | 'rowHref'
    | 'linkComponent'
    | 'renderRow'
    | 'renderTile'
    | 'getRowId'
    | 'groupLabel'
    | 'groupDescription'
    | 'groupSummary'
    | 'groupActions'
    | 'rowForm'
    | 'tileTone'
    | 'tileEmphasis'
    | 'groupEmpty'
    | 'entryRoles'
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

function Entry<Row>({
  item,
  index,
  active,
  current,
  focused,
  group,
  gapBefore,
  layout,
  labels,
  selectable,
  selection,
  measureRef,
  onActivate,
  weightStep,
  headingLevel,
  moving,
  draggedRow,
  drag,
  entering,
  props,
}: EntryProps<Row>) {
  // Taken once, when the entry mounts: an entry that scrolls or pages in later appears without an effect.
  const [rises] = useState(entering)
  const {rowActions, onRowOpen, renderRow, renderTile, rowForm, linkComponent: Link = DefaultRowLink} = props
  const tone = layout === 'rows' ? undefined : props.tileTone?.(item.row)
  const emphasis = layout !== 'rows' && props.tileEmphasis?.(item.row) === true
  const busy = moving.has(item.id)
  const draggable = drag !== undefined && drag.canDrag(item.row)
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

  const itemContext: RowListItemContext<Row> = {selected, focused, group}
  const roles: EntryRoleParts | undefined = layout === 'flow' ? undefined : props.entryRoles?.(item.row, rowForm !== undefined)
  const done = roles?.done === true
  const withRowForm = (node: ReactNode) =>
    rowForm ? (
      <RowFormScope row={item.row} id={item.id} spec={rowForm}>
        {node}
      </RowFormScope>
    ) : (
      node
    )
  const hasActions = actions !== undefined && (primary !== undefined || actions.menu !== undefined)
  // The menu holds every action of the entry, the direct one first, as the context menu does. The direct action also
  // stands as a button while the entry is wide enough; a narrow row or tile shows the menu alone (A-19).
  const menuItems = primary === undefined ? (actions?.menu ?? []) : [primary, ...(actions?.menu ?? [])]
  const primaryShows = layout === 'rows' ? 'hidden @md/entry:inline-flex' : layout === 'tiles' ? 'hidden @2xs/entry:inline-flex' : 'inline-flex'
  // With the direct action alone the menu only stands where the button does not.
  const menuShows = actions?.menu !== undefined || primary === undefined ? 'inline-flex' : layout === 'rows' ? 'inline-flex @md/entry:hidden' : layout === 'tiles' ? 'inline-flex @2xs/entry:hidden' : 'hidden'
  const actionsAt = (style?: CSSProperties, className?: string) => hasActions && (
    <div data-slot="actions" style={style} className={cn('flex shrink-0 items-center gap-1', className)}>
      {primary && (
        <span className={cn('hover-reveal', primaryShows, linked && 'relative z-1')}>
          <ActionButton action={primary} iconOnly size="md" tabIndex={active ? 0 : -1} />
        </span>
      )}
      <span className={cn(menuShows, linked && 'relative z-1')}>
        <ActionMenu actions={menuItems} label={labels.moreActions} tabIndex={active ? 0 : -1} />
      </span>
    </div>
  )
  const actionsNode = actionsAt()
  const checkbox = selectable && (
    <SelectCheckbox
      state={selected}
      label={labels.selectRow}
      tabbable={false}
      className={cn('shrink-0', linked && 'relative z-1')}
      onToggle={range => selection.toggleRow(item.id, range)}
    />
  )
  let body: ReactNode
  if (layout === 'rows') {
    const parts: RowParts = renderRow?.(item.row, itemContext) ?? {title: null}
    const has = (part: ReactNode) => part != null && part !== false
    const meta = shownMetaItems(parts.meta)
    const hasCheck = has(roles?.check)
    // The columns of the roles stand in every row of a wide list, empty where a record has no value; a narrow row shows only what it has.
    const roleColumn = (slot: string, content: ReactNode, width: string) => (
      <span data-slot={slot} className={cn('inline-flex h-7 shrink-0 items-center', width, !has(content) && 'hidden @md/entry:inline-flex')}>
        {content}
      </span>
    )
    const hasMeta = meta.length > 0 || roles?.dueColumn === true || roles?.contextColumn === true
    // A wide row keeps title and meta in one line, the meta at its end; a narrow one (the row's own width, not the
    // screen's) gives the title up to two lines and puts the meta under it.
    body = (
      <>
        {checkbox}
        {withRowForm(
          <>
            {hasCheck && (
              <span data-slot="row-check" className="flex h-6 shrink-0 items-center self-start @md/entry:self-center">
                {roles!.check}
              </span>
            )}
            {has(parts.leading) && (
              <span data-slot="row-leading" className="flex shrink-0 items-center self-start @md/entry:self-center [&>svg]:size-4">
                {parts.leading}
              </span>
            )}
            <div data-slot="content" className="flex min-w-0 flex-1 flex-col gap-0.5 @md/entry:flex-row @md/entry:items-center @md/entry:gap-3">
              <div className="flex min-w-0 flex-col @md/entry:min-w-[40%] @md/entry:flex-1">
                <span
                  id={contentId}
                  data-slot="row-title"
                  className={cn('line-clamp-2 min-w-0 caption [overflow-wrap:anywhere] @md/entry:line-clamp-1', done && 'text-muted-foreground line-through')}
                >
                  {parts.title}
                </span>
                {has(parts.description) && (
                  <span data-slot="row-description" className="caption min-w-0 truncate text-muted-foreground">
                    {parts.description}
                  </span>
                )}
              </div>
              {hasMeta && (
                <div data-slot="row-meta" className="caption flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground @md/entry:justify-end">
                  {roles?.dueColumn === true && roleColumn('row-due', roles.due, '@md/entry:w-24 @md/entry:justify-end')}
                  <MetaItems items={meta} linkComponent={Link} columns />
                  {roles?.contextColumn === true && roleColumn('row-context', roles.context, '@md/entry:w-6')}
                </div>
              )}
            </div>
          </>,
        )}
        {actionsNode}
      </>
    )
  } else {
    const parts: TileParts = renderTile?.(item.row, itemContext) ?? {title: null}
    const has = (part: ReactNode) => part != null && part !== false
    const meta = shownMetaItems(parts.meta)
    if (layout === 'flow') {
      body = (
        <>
          {checkbox}
          {withRowForm(
            <span data-slot="content" className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap">
              {has(parts.leading) && (
                <span data-slot="tile-leading" className="inline-flex shrink-0 items-center [&_svg]:size-[1em]">
                  {parts.leading}
                </span>
              )}
              <span id={contentId} data-slot="tile-title" className="min-w-0 truncate">
                {parts.title}
              </span>
              {meta.length > 0 && (
                <span data-slot="tile-meta" className="inline-flex items-center gap-1.5 text-[0.8em] text-muted-foreground tabular-nums">
                  <MetaItems items={meta} linkComponent={Link} height="line" />
                </span>
              )}
            </span>,
          )}
          {actionsNode}
        </>
      )
    } else {
      // The tile's title is a heading one level below the group's heading, or below the list's own heading.
      const Title = HEADING_TAGS[headingIndexOf(headingLevel + (group === null ? 1 : 2))]
      const hasLeading = has(parts.leading)
      const hasCheck = has(roles?.check)
      const hasDue = has(roles?.due)
      const hasContext = has(roles?.context)
      const hasMeta = meta.length > 0 || hasDue || hasContext
      // Check, leading and meta share the first line of the head with checkbox and actions; the title then has a line
      // of its own under them, as wide as the tile. Without them the title stands in the first line.
      const titleBelow = hasLeading || hasMeta || hasCheck
      const columns = [selectable ? 'auto' : null, hasCheck ? 'auto' : null, hasLeading ? '2.5rem' : null, 'minmax(0, 1fr)', hasActions ? 'auto' : null].filter(Boolean)
      const main = (selectable ? 1 : 0) + (hasCheck ? 1 : 0) + (hasLeading ? 1 : 0) + 1
      const at = (column: number | string, row = 1): CSSProperties => ({gridColumn: column, gridRow: row})
      body = withRowForm(
        <>
          {has(parts.media) && (
            // Edge to edge: the media takes back the tile's padding; the tile's overflow clips it at the corners.
            <div data-slot="tile-media" className="-mx-4 -mt-4 flex min-w-0 flex-col">
              {parts.media}
            </div>
          )}
          <div
            data-slot="tile-head"
            className={cn('grid gap-x-3 gap-y-2', titleBelow ? 'items-center' : 'items-start')}
            style={{gridTemplateColumns: columns.join(' ')}}
          >
            {checkbox && (
              <div data-slot="tile-select" className={cn('flex', !titleBelow && 'mt-[3px]')} style={at(1)}>
                {checkbox}
              </div>
            )}
            {hasCheck && (
              <div data-slot="tile-check" className="flex" style={at((selectable ? 1 : 0) + 1)}>
                {roles!.check}
              </div>
            )}
            {hasLeading && (
              <div
                data-slot="tile-leading"
                style={at(main - 1)}
                className="flex size-10 items-center justify-center overflow-hidden rounded-md bg-surface-2 text-muted-foreground [&>img]:size-full [&>img]:object-cover [&>svg]:size-5"
              >
                {parts.leading}
              </div>
            )}
            <Title
              id={contentId}
              data-slot="tile-title"
              style={titleBelow ? at('1 / -1', 2) : at(main)}
              className={cn('body line-clamp-2 min-w-0 font-semibold text-foreground [overflow-wrap:anywhere]', done && 'text-muted-foreground line-through')}
            >
              {parts.title}
            </Title>
            {hasMeta && (
              <div data-slot="tile-meta" style={at(main)} className="caption flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-muted-foreground">
                {hasDue && roles!.due}
                <MetaItems items={meta} linkComponent={Link} />
                {hasContext && <span className="ml-auto inline-flex">{roles!.context}</span>}
              </div>
            )}
            {actionsAt(at(main + 1), cn('-mr-1 gap-0.5', !titleBelow && '-mt-[3px]'))}
          </div>
          {has(parts.body) && (
            // The body takes the room the tile has left, so what the app puts at its end (`mt-auto`) sits on the footer.
            <div data-slot="tile-body" className="caption flex min-w-0 flex-1 flex-col gap-3">
              {parts.body}
            </div>
          )}
          {has(parts.footer) && (
            <div data-slot="tile-footer" className="caption mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-3 text-muted-foreground">
              {parts.footer}
            </div>
          )}
        </>,
      )
    }
  }
  const content = (
    <>
      {tone !== undefined &&
        (layout === 'flow' ? (
          <span aria-hidden data-slot="tile-tone" className={cn('size-2 shrink-0 rounded-full', TONE_BAR[tone])} />
        ) : (
          <span aria-hidden data-slot="tile-tone" className={cn('absolute inset-y-0 left-0 w-1', TONE_BAR[tone])} />
        ))}
      {/* With an address the whole entry is the link: it lies over the content, below the controls. */}
      {linked && (
        <Link
          href={href}
          data-slot={ROW_LINK_SLOT}
          tabIndex={-1}
          aria-labelledby={contentId}
          // A draggable entry is dragged as a whole, not as the address of its link.
          draggable={draggable ? false : undefined}
          className="absolute inset-0 rounded-[inherit] outline-none"
          onClick={rowLinkClick(onRowOpen === undefined ? undefined : () => onRowOpen(item.row))}
        />
      )}
      {body}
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
    'data-emphasis': emphasis || undefined,
    'data-done': done || undefined,
    'aria-current': current || undefined,
    'aria-busy': busy || undefined,
    'data-dragging': (draggedRow !== null && draggedRow === item.row) || undefined,
    tabIndex: active ? 0 : -1,
    style: {
      ...(gapBefore === undefined ? {} : {marginTop: gapBefore}),
      ...(rises ? {'--enter-index': index} : {}),
    } as CSSProperties,
    draggable: draggable || undefined,
    onDragStart: draggable
      ? (event: DragEvent<HTMLElement>) => {
          // A drag that starts in a control of the entry, e.g. selected text in a field, is not the entry's.
          if (event.target !== event.currentTarget) return
          event.dataTransfer.effectAllowed = 'move'
          event.dataTransfer.setData('text/plain', item.id)
          event.dataTransfer.setData(ROW_DRAG_TYPE, item.id)
          drag?.start(item, event.dataTransfer)
        }
      : undefined,
    onDragEnd: draggable
      ? (event: DragEvent<HTMLElement>) => {
          if (event.target !== event.currentTarget) return
          drag?.end(item, event.dataTransfer.dropEffect !== 'none')
        }
      : undefined,
    onFocus: () => onActivate(item.key),
    onClick,
  }
  // A tinted surface without a frame: the frame belongs to the selection and the current entry.
  const emphasisClass = emphasis && cn('tint-primary', EMPHASIS_TINT)
  const element =
    layout === 'tiles' ? (
      <Card
        {...shared}
        data-tone={tone}
        className={cn(
          'group @container/entry relative flex h-full flex-col gap-3 overflow-hidden p-4 data-[selected]:border-primary data-[selected]:bg-surface-selected data-[current]:border-primary data-[current]:bg-surface-selected',
          TILE_HOVER,
          'motion-lift',
          rises && 'motion-enter-stagger',
          emphasisClass,
          ITEM_FOCUS,
          (onRowOpen || linked) && 'cursor-pointer',
          busy && 'opacity-60',
          'data-[dragging]:opacity-50',
        )}
      >
        {content}
      </Card>
    ) : layout === 'flow' ? (
      <div
        {...shared}
        data-tone={tone}
        data-weight={weightStep(item.row)}
        className={cn(
          'group relative inline-flex max-w-full items-center gap-1.5 rounded-control border bg-card px-3 py-1 transition-colors hover-card data-[selected]:border-primary data-[selected]:bg-surface-selected data-[current]:border-primary data-[current]:bg-surface-selected',
          rises && 'motion-enter-stagger',
          WEIGHT_STEPS[weightStep(item.row)],
          emphasisClass,
          ITEM_FOCUS,
          (onRowOpen || linked) && 'cursor-pointer',
          busy && 'opacity-60',
          'data-[dragging]:opacity-50',
        )}
      >
        {content}
      </div>
    ) : (
      <div
        {...shared}
        className={cn(
          'group @container/entry relative flex min-h-row items-center gap-3 border-b px-cell-x py-1.5 hover:bg-surface-hover data-[selected]:bg-surface-selected data-[current]:bg-surface-selected',
          rises && 'motion-enter-stagger',
          ITEM_FOCUS,
          (onRowOpen || linked) && 'cursor-pointer',
          busy && 'opacity-60',
          'data-[dragging]:opacity-50',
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

function GroupHeader<Row>({item, index, active, group, labelId, descriptionId, gapBefore, layout, labels, headingLevel, selectable, selection, measureRef, onActivate, onToggle, props}: GroupHeaderProps<Row>) {
  const {collapsed, groupKey} = item
  const ids = item.group.rows.map(props.getRowId)
  const context = groupLabelContext(item, group)
  const label = props.groupLabel ? props.groupLabel(context) : context.label
  const description = groupDescriptionOf(props, item, group)
  const summary = props.groupSummary?.(context)
  const hasSummary = summary != null && summary !== false
  // In a grid of tiles and in a flow a group is a section of the page: its label is a heading.
  const Label = layout === 'rows' ? 'span' : HEADING_TAGS[headingIndexOf(headingLevel + 1)]
  const actions = group && props.groupActions ? visibleActions(props.groupActions(group)) : []
  const direct = actions.find(action => action.primary)
  const inMenu = actions.filter(action => action !== direct)
  const hasAggregates = group?.aggregates !== undefined && group.aggregates.length > 0
  // In a list of rows every group is a card of its own. The room above the card and its top edge belong to the head as
  // a transparent edge pulled up over them, so the head measures with them and a windowed list keeps its arithmetic.
  const pull = (index > 0 ? GROUP_GAP : 0) + CARD_EDGE
  // The least height of the head counts without the pulled edge: every head of a card is equally high.
  const rowsHeadStyle: CSSProperties | undefined =
    layout === 'rows' ? {borderTopWidth: pull, marginTop: (gapBefore ?? 0) - pull, minHeight: `calc(${GROUP_HEAD_MIN_HEIGHT} + ${pull}px)`} : undefined
  return (
    <div
      ref={measureRef}
      data-slot="group-header"
      data-key={item.key}
      data-index={index}
      data-state={collapsed ? 'collapsed' : 'expanded'}
      tabIndex={active ? 0 : -1}
      style={rowsHeadStyle ?? (gapBefore === undefined ? undefined : {marginTop: gapBefore})}
      data-pressure={group?.pressure}
      className={cn(
        // The whole head toggles the group, not only its small toggle.
        'flex cursor-pointer flex-wrap items-center gap-x-2 gap-y-1 font-medium',
        // The head of a group card has more room than a row, as the head of a section card does.
        layout === 'rows' ? 'border-b border-t-transparent bg-clip-padding px-cell-x py-2' : 'min-h-row rounded-md border-b px-1 py-1',
        // A loud group stands on the soft band of its pressure; a quiet one on the surface of the list.
        group?.pressure !== undefined ? PRESSURE_BAND[group.pressure] : layout === 'rows' && 'bg-surface-2',
        ITEM_FOCUS,
      )}
      onFocus={() => onActivate(item.key)}
      onClick={event => toggleOnGroupHeadClick(event, () => onToggle(groupKey))}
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
        className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm state-hover"
        onClick={() => onToggle(groupKey)}
      >
        <ChevronRight aria-hidden className={cn('size-4', !collapsed && 'rotate-90')} />
      </button>
      {/* The head gives a label of the app its form: one line, icons and images at the size of the text. */}
      <GroupMarkView mark={group?.mark} />
      <Label
        id={labelId}
        data-slot="group-label"
        className="min-w-0 truncate [&_img]:inline [&_img]:size-4 [&_img]:rounded-full [&_img]:align-[-3px] [&_svg]:inline [&_svg]:size-4 [&_svg]:align-[-3px]"
      >
        {label}
      </Label>
      <Count value={item.group.count} atLeast={item.group.partial === true} tone={group?.pressure === undefined ? 'muted' : 'inherit'} aria-hidden />
      <span className="sr-only">{groupCountLabel(labels, item.group.count, item.group.partial)}</span>
      {description && (
        <span id={descriptionId} data-slot="group-description" className="min-w-0 truncate caption font-normal text-muted-foreground">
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
              <dd data-tone={aggregate.tone} className={cn('caption font-medium tabular-nums', aggregate.tone && TONE_TEXT[aggregate.tone])}>
                {aggregate.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {actions.length > 0 && (
        <div data-slot="group-actions" className={cn('flex shrink-0 items-center gap-1 font-normal', !hasAggregates && !hasSummary && 'ml-auto')}>
          {direct && <ActionButton action={direct} size="sm" variant="ghost" menuAlign="end" tabIndex={active ? 0 : -1} />}
          <ActionMenu actions={inMenu} size="sm" label={labels.groupActions} tabIndex={active ? 0 : -1} />
        </div>
      )}
    </div>
  )
}

function SkeletonEntries({layout, minTileWidth}: {layout: 'rows' | 'tiles' | 'flow'; minTileWidth: string}) {
  const entries = Array.from({length: SKELETON_ENTRIES}, (_, index) => index)
  if (layout === 'flow') {
    return (
      <div aria-hidden className="flex flex-wrap gap-2">
        {SKELETON_FLOW_WIDTHS.map((width, index) => (
          <Skeleton key={index} className={cn('h-7 rounded-full', width)} />
        ))}
      </div>
    )
  }
  if (layout === 'tiles') {
    return (
      <Grid aria-hidden minItemWidth={minTileWidth} gap="lg">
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

/** The width of the vertical scroll bar of `ref` while `enabled`, kept current as the bar comes and goes. */
function useScrollbarWidth(ref: RefObject<HTMLDivElement | null>, enabled: boolean): number {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const element = ref.current
    if (!enabled || !element) {
      setWidth(0)
      return
    }
    const measure = () => setWidth(element.offsetWidth - element.clientWidth)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    if (element.firstElementChild) observer.observe(element.firstElementChild)
    return () => observer.disconnect()
  }, [ref, enabled])
  return width
}

export function RecordList<Row>(props: RecordListProps<Row>) {
  const {layout, labels, rows, getRowId, groups, maxHeight, loading = false, error = null, empty, className, slot} = props
  const listPage = useListPageContext()
  const headingLevel = listPage.headingLevel ?? 2
  const minTileWidth = props.minTileWidth ?? DEFAULT_MIN_TILE_WIDTH
  const scrollRef = useRef<HTMLDivElement>(null)
  const idPrefix = useId()

  const groupsByKey = useMemo(() => new Map((groups ?? []).map(group => [group.key, group])), [groups])
  const tileWidthOf = (groupKey: string | null) => {
    const group = groupKey === null ? undefined : groupsByKey.get(groupKey)
    return (group === undefined ? undefined : props.groupTileWidth?.(group)) ?? minTileWidth
  }
  const groupModels = useMemo<GroupModel<Row>[] | null>(
    () =>
      groups
        ? groups.map(group => ({key: group.key, rows: group.rows, count: group.count ?? group.rows.length, aggregates: {}, ...(group.partial === true ? {partial: true} : {})}))
        : null,
    [groups],
  )
  const [collapsed, setCollapsed] = useControllable<string[]>(props.collapsedGroups, props.onCollapsedGroupsChange, [])
  const collapsedSet = useMemo(() => new Set(collapsed), [collapsed])
  const hints = props.groupEmpty !== undefined
  const items = useMemo(() => flattenItems(rows, groupModels, getRowId, collapsedSet, hints), [rows, groupModels, getRowId, collapsedSet, hints])
  // A new set of entries, another first entry or another layout, rises in; more of the same set, paged or scrolled
  // in, does not. The window is open for the commit that brings the set, and closes right after it.
  const entranceSignature = `${layout}|${items.find(item => item.kind !== 'hint')?.key ?? ''}`
  const [entrance, setEntrance] = useState({signature: entranceSignature, open: true})
  if (entrance.signature !== entranceSignature) setEntrance({signature: entranceSignature, open: true})
  useEffect(() => {
    if (!entrance.open) return
    const timer = setTimeout(() => setEntrance(current => (current === entrance ? {...current, open: false} : current)), ENTRANCE_WINDOW_MS)
    return () => clearTimeout(timer)
  }, [entrance])
  const indexByKey = useMemo(() => indexItemsByKey(items), [items])

  const {weight} = props
  const weightSteps = useMemo(() => {
    const steps = new Map<Row, number>()
    if (layout !== 'flow' || weight === undefined) return steps
    const all = groupModels ? groupModels.flatMap(group => group.rows) : rows
    const stepOf = weightStepOf(all.map(row => weight(row)))
    for (const row of all) steps.set(row, stepOf(weight(row)))
    return steps
  }, [layout, weight, groupModels, rows])
  const weightStep = (row: Row) => weightSteps.get(row) ?? DEFAULT_WEIGHT_STEP

  // Moving an entry into another group: by drag and drop, or through "Move to" in its menu.
  const {groupMove} = props
  const groupKeyOfRow = useMemo(() => {
    const keys = new Map<Row, string>()
    for (const group of groupModels ?? []) for (const row of group.rows) keys.set(row, group.key)
    return keys
  }, [groupModels])
  const movable = groupMove !== undefined && groupModels !== null
  const [moving, setMoving] = useState<ReadonlySet<string>>(() => new Set())
  const [dragging, setDragging] = useState<{row: Row; from: string} | null>(null)
  const [dropKey, setDropKey] = useState<string | null>(null)
  // After a move through the menu the focus goes with the entry into its new group.
  const follow = useRef<{key: string; from: string} | null>(null)
  const moveRow = (row: Row, to: string, viaMenu: boolean) => {
    if (groupMove === undefined) return
    const id = getRowId(row)
    const from = groupKeyOfRow.get(row)
    if (from === undefined || from === to || !groupMove.accepts(row, to)) return
    const target = {key: rowItemKey(id), from}
    if (viaMenu) follow.current = target
    // The focus follows only the change the move brings about; once the move has had its render, it waits no longer.
    const stopFollowing = () =>
      setTimeout(() => {
        if (follow.current === target) follow.current = null
      })
    const result = groupMove.move(row, to)
    if (!(result instanceof Promise)) {
      stopFollowing()
      return
    }
    setMoving(current => new Set(current).add(id))
    const settle = () => {
      setMoving(current => {
        const next = new Set(current)
        next.delete(id)
        return next
      })
      stopFollowing()
    }
    // A failed move is the app's to report, as a failed action is; the entry stays where it is.
    void result.then(settle, settle)
  }
  const accepts = (row: Row, to: string) => groupMove !== undefined && groupKeyOfRow.get(row) !== to && groupMove.accepts(row, to)
  const moveAction = (row: Row): Action | undefined => {
    if (!movable || !groupMove.canMove(row)) return undefined
    const targets = (groupModels ?? []).filter(group => accepts(row, group.key))
    if (targets.length === 0) return undefined
    return {
      id: 'move-to-group',
      label: labels.moveToGroup,
      icon: FolderInput,
      children: targets.map(group => ({id: `move-to-group:${group.key}`, label: groupMove.label(group.key), run: () => moveRow(row, group.key, true)})),
    }
  }
  const ownRowActions = props.rowActions
  const rowActions: ((row: Row) => RowActions) | undefined = movable
    ? row => {
        const own = ownRowActions?.(row) ?? {}
        const move = moveAction(row)
        return move === undefined ? own : {...own, menu: [...(own.menu ?? []), move]}
      }
    : ownRowActions
  const listProps = rowActions === ownRowActions ? props : {...props, rowActions}
  // An entry is dragged onto another group of the list, onto a target of the app, or both.
  const {rowDraggable, onRowDragStart, onRowDragEnd} = props
  const [draggedRow, setDraggedRow] = useState<Row | null>(null)
  const canMoveRow = (row: Row) => movable && groupMove.canMove(row)
  const ownDraggable = (row: Row) => (typeof rowDraggable === 'function' ? rowDraggable(row) : rowDraggable === true)
  // Ends the drag under way once. An entry that leaves the list on its drop, e.g. handed to a target of the app, gets
  // no `dragend` of the browser any more: a drop anywhere on the page ends its drag then.
  const endDrag = useRef<{finish: (dropped: boolean) => void; detach: () => void} | null>(null)
  const latestDragEnd = useRef(onRowDragEnd)
  useLayoutEffect(() => {
    latestDragEnd.current = onRowDragEnd
  })
  useEffect(
    () => () => {
      endDrag.current?.detach()
      endDrag.current = null
    },
    [],
  )
  const drag: EntryShared<Row>['drag'] =
    movable || (rowDraggable !== undefined && rowDraggable !== false)
      ? {
          canDrag: row => canMoveRow(row) || ownDraggable(row),
          start: (item, dataTransfer) => {
            setDraggedRow(item.row)
            const from = groupKeyOfRow.get(item.row)
            if (canMoveRow(item.row) && from !== undefined) setDragging({row: item.row, from})
            endDrag.current?.detach()
            const onPageDrop = () => setTimeout(() => current.finish(true))
            const current = {
              detach: () => window.removeEventListener('drop', onPageDrop, true),
              finish: (dropped: boolean) => {
                current.detach()
                if (endDrag.current !== current) return
                endDrag.current = null
                setDraggedRow(null)
                setDragging(null)
                setDropKey(null)
                latestDragEnd.current?.({row: item.row, id: item.id, dropped})
              },
            }
            endDrag.current = current
            window.addEventListener('drop', onPageDrop, true)
            onRowDragStart?.({row: item.row, id: item.id, dataTransfer})
          },
          end: (_, dropped) => endDrag.current?.finish(dropped),
        }
      : undefined
  const dropTarget = (groupKey: string) => {
    if (dragging === null || !accepts(dragging.row, groupKey)) return {}
    return {
      'data-drop-target': dropKey === groupKey || undefined,
      onDragOver: (event: DragEvent<HTMLElement>) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        if (dropKey !== groupKey) setDropKey(groupKey)
      },
      onDragLeave: (event: DragEvent<HTMLElement>) => {
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
        setDropKey(current => (current === groupKey ? null : current))
      },
      onDrop: (event: DragEvent<HTMLElement>) => {
        event.preventDefault()
        moveRow(dragging.row, groupKey, false)
        setDragging(null)
        setDropKey(null)
      },
    }
  }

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
  // Tiles glide when the grid's width moves them to new places, e.g. as a detail area opens beside the list, and with
  // `tileWidth="hold"` keep their width meanwhile.
  const glide = useGlideOnResize<HTMLElement>()
  const pageDetail = useListPageDetail()
  const {held, width: heldWidth, ref: holdRef} = useHeldTileWidth<HTMLElement>(props.tileWidth === 'hold', pageDetail?.besideOpen ?? false)
  const fitTiles = pageDetail?.fitTiles
  useLayoutEffect(() => fitTiles?.(held), [fitTiles, held])
  const gridRef = useCallback(
    (grid: HTMLElement | null) => {
      const unglide = glide(grid)
      const unhold = holdRef(grid)
      return () => {
        unglide?.()
        unhold?.()
      }
    },
    [glide, holdRef],
  )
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
  const firstRendered = renderedIndexes.map(index => items[index]).find(item => item !== undefined && item.kind !== 'hint')?.key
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

  useLayoutEffect(() => {
    const target = follow.current
    if (target === null) return
    const index = indexByKey.get(target.key)
    const item = index === undefined ? undefined : items[index]
    if (item === undefined || item.groupKey === target.from) return
    follow.current = null
    focusItem(index!)
  })

  const toggleGroup = (key: string) => setCollapsed(collapsedSet.has(key) ? collapsed.filter(entry => entry !== key) : [...collapsed, key])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement
    // Keys pressed in a control of an entry belong to the control.
    if (target.dataset.key === undefined) return
    const index = indexByKey.get(target.dataset.key) ?? -1
    const item = items[index]
    if (!item) return

    if ((event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) && item.kind === 'row' && contextMenuActions(listProps, item.row).length > 0) {
      // The keyboard opens the menu of the entry under the focus, at the focus.
      event.preventDefault()
      const anchor = target.getBoundingClientRect()
      target.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true, clientX: anchor.left, clientY: anchor.bottom}))
      return
    }
    if (layout !== 'rows' && (event.key === 'ArrowDown' || event.key === 'ArrowUp') && scrollRef.current) {
      event.preventDefault()
      const target = layout === 'flow' ? flowVerticalTarget : verticalTarget
      focusItem(target(scrollRef.current, items, index, event.key === 'ArrowDown' ? 1 : -1))
      return
    }
    if (isNavigationKey(event.key)) {
      event.preventDefault()
      focusItem(focusableIndex(items, index, nextIndex(event.key, index, items.length)))
      return
    }
    if (item.kind === 'hint') return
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
    if (layout !== 'rows' && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
      event.preventDefault()
      focusItem(focusableIndex(items, index, nextIndex(event.key === 'ArrowRight' ? 'ArrowDown' : 'ArrowUp', index, items.length)))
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
    weightStep,
    headingLevel,
    moving,
    draggedRow,
    drag,
    entering: entrance.open,
    props: listProps,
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
      <Grid ref={gridRef} role="list" {...listName} minItemWidth={heldWidth ?? tileWidthOf(block.groupKey)} stretch={heldWidth === null} gap="lg" className="relative">
        {renderRows(block)}
      </Grid>
    ) : layout === 'flow' ? (
      <div role="list" {...listName} data-slot="flow" className="flex flex-wrap items-center gap-2">
        {renderRows(block)}
      </div>
    ) : (
      <div role="list" {...listName}>
        {renderRows(block)}
      </div>
    )

  const grouped = groupModels !== null
  const cards = layout === 'rows' && grouped && showItems
  // Group cards that fill a list page stand flush with its toolbar: their scroll bar goes into the room the page keeps
  // beside the column.
  const scrollbarWidth = useScrollbarWidth(scrollRef, cards && fills && listPage.fill === true)
  const body = showItems && (
    <div
      {...(grouped ? {role: 'group', ...name} : {})}
      className={cn(layout === 'rows' ? !grouped && '-mb-px' : 'flex flex-col gap-4', loading && 'cursor-progress')}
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
        const hint = block.hint
        const hintGroup = groupsByKey.get(block.groupKey)
        return (
          <div
            key={`group:${block.groupKey}`}
            role="group"
            {...groupName}
            {...described}
            {...dropTarget(block.groupKey)}
            style={layout === 'rows' ? {marginTop: header ? (header.index > 0 ? GROUP_GAP : 0) : -CARD_EDGE} : undefined}
            className={cn(
              layout === 'rows'
                ? cn(
                    // A card of its own: the room above it and its top edge are measured with its head (see `GroupHeader`),
                    // the bottom edge covers the hairline of its last entry. A card whose head lies outside the rendered
                    // window lays its top edge over the room before it.
                    'surface-card overflow-hidden [&>:last-child]:-mb-px',
                    // The entries tint under a dragged entry; the head keeps its tone.
                    'data-[drop-target]:[&>:not([data-slot=group-header])]:state-target data-[drop-target]:-outline-offset-2',
                  )
                : 'flex flex-col gap-3 rounded-md data-[drop-target]:state-target data-[drop-target]:outline-offset-4',
              // The group under a dragged entry: the place it lands in. On a card of rows the outline lies inward, around
              // tiles and a flow outward, clear of their own borders.
              'data-[drop-target]:outline-2 data-[drop-target]:outline-primary',
            )}
          >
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
            {hint && props.groupEmpty && (
              <div
                ref={virtualised ? virtual.virtualizer.measureElement : undefined}
                data-slot="group-empty"
                data-index={hint.index}
                style={virtualised && virtual.gapBefore.has(hint.index) ? {marginTop: virtual.gapBefore.get(hint.index)} : undefined}
                className={cn('caption text-muted-foreground', layout === 'rows' ? 'border-b px-cell-x py-3' : 'px-1')}
              >
                {props.groupEmpty({key: hint.item.groupKey, rows: [], label: hintGroup?.label ?? hint.item.groupKey})}
              </div>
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
      data-list-layout={layout}
      // Filling: the frame takes at most the height of its parent and the scroll area shrinks inside it.
      // Grouped rows stand as one card per group; otherwise the rows share one frame.
      className={cn('relative', layout === 'rows' && !cards && 'surface-card overflow-hidden', fills && 'flex max-h-full min-h-0 flex-col', className)}
      style={scrollbarWidth > 0 ? {marginRight: -scrollbarWidth} : undefined}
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
