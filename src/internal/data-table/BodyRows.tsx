'use client'

import {useId, type MouseEvent, type ReactNode} from 'react'
import {ActionButton} from '../../molecules/ActionButton'
import {ActionMenu, ActionMenuItems} from '../../molecules/ActionMenu'
import {Badge} from '../../atoms/Badge'
import {visibleActions, type Action} from '../../lib/actions'
import {cn} from '../../lib/cn'
import {getAggregateTone, getFieldValue} from '../../lib/fields'
import {ChevronRight} from '../../particles/icons'
import {ContextMenu, ContextMenuContent, ContextMenuTrigger} from '../../ui/context-menu'
import {Skeleton} from '../../ui/skeleton'
import {formatAggregate, type CellFormatOptions} from './cell-format'
import {FieldCell, TONE_TEXT} from './cells'
import {GridCell, type GridEditing} from './GridCell'
import {groupContextOf} from './group-label'
import {GroupMarkView, groupMarkOf} from '../collection/group-mark'
import {groupCountLabel, rowCountLabel, type DataTableLabels} from './labels'
import type {GroupItem, HintItem, RowItem} from './list-model'
import {SelectCheckbox} from './SelectCheckbox'
import {useCoarsePointer} from './use-coarse-pointer'
import {summaryCells, type SummaryCell} from './summary'
import {bodyCellClass, cellPaddingClass, edgeClass, emphasisClass, focusLinesClass, pinStyle, wrapLinesOfView} from './table-styles'
import type {DataTableProps} from './types'
import type {ColumnView, DataTableModel} from './use-data-table'

export interface RowContext<Row extends object> {
  model: DataTableModel<Row>
  props: DataTableProps<Row>
  format: CellFormatOptions
  scroll: {atStart: boolean; atEnd: boolean}
  /** Set when the table is a grid with editing in the cell. */
  edit?: GridEditing<Row>
}

/** The header row is row 1 of the table. */
const ROW_INDEX_OFFSET = 2

const ROW_FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'

/** What in a group header acts on its own: a click there does not toggle the group. */
const ROW_CONTROLS = 'a[href], button, input, [role="checkbox"], [role="menuitem"], [data-slot="select-cell"]'

/** The actions of the context menu of a row: the primary action first, then the menu. */
export function contextMenuActions<Row>(props: Pick<DataTableProps<Row>, 'rowActions'>, row: Row): Action[] {
  const actions = props.rowActions?.(row)
  return visibleActions([...(actions?.primary ? [actions.primary] : []), ...(actions?.menu ?? [])])
}

function RowActionsCell<Row extends object>({row, ctx, tabbable}: {row: Row; ctx: RowContext<Row>; tabbable: boolean}) {
  const actions = ctx.props.rowActions?.(row) ?? {}
  const primary = actions.primary && !actions.primary.hidden ? actions.primary : undefined
  return (
    // The buttons take the control size of the tier, so a row with actions keeps the height of the tier.
    <div data-slot="row-actions" className="flex items-center justify-end gap-1 [&_button]:size-row-control">
      {primary && (
        <span className="hover-reveal inline-flex">
          <ActionButton action={primary} iconOnly size="sm" tabIndex={tabbable ? 0 : -1} />
        </span>
      )}
      {actions.menu && <ActionMenu actions={actions.menu} label={ctx.model.labels.moreActions} tabIndex={tabbable ? 0 : -1} />}
    </div>
  )
}

interface ItemRowProps {
  /** Position in the item list; the virtualiser measures the row by it. */
  index: number
  measureRef?: (element: Element | null) => void
}

interface DataRowProps<Row extends object> extends ItemRowProps {
  item: RowItem<Row>
  active: boolean
  ctx: RowContext<Row>
  onActivate: (key: string) => void
}

export function DataRow<Row extends object>({item, index, measureRef, active, ctx, onActivate}: DataRowProps<Row>) {
  const {model, props} = ctx
  const selected = model.isSelected(item.id)
  const current = props.currentRowId === item.id
  const onOpen = props.onRowOpen ? () => props.onRowOpen?.(item.row) : undefined
  const menuActions = props.rowActions ? contextMenuActions(props, item.row) : []
  const rowElement = (
    <tr
      ref={measureRef}
      data-key={item.key}
      data-index={index}
      data-current={current || undefined}
      aria-rowindex={index + ROW_INDEX_OFFSET}
      aria-selected={model.selectable ? selected : undefined}
      aria-current={current || undefined}
      tabIndex={active && !ctx.edit ? 0 : -1}
      className={cn('group hover:bg-surface-2 aria-selected:bg-surface-2 data-[current]:bg-surface-3', ROW_FOCUS)}
      onFocus={() => onActivate(item.key)}
    >
      {model.columnViews.map((view, position) => {
        let content: ReactNode = null
        if (view.kind === 'select') {
          content = (
            <SelectCheckbox
              state={selected}
              label={model.labels.selectRow}
              tabbable={false}
              onToggle={range => model.toggleRow(item.id, range)}
            />
          )
        } else if (view.kind === 'actions') {
          content = <RowActionsCell row={item.row} ctx={ctx} tabbable={active} />
        } else if (view.field && ctx.edit) {
          return <GridCell key={view.id} view={view} field={view.field} item={item} rowActive={active} ctx={ctx} edit={ctx.edit} />
        } else if (view.field) {
          content = (
            <FieldCell
              field={view.field}
              row={item.row}
              value={getFieldValue(view.field, item.row)}
              format={ctx.format}
              override={props.cells?.[view.field.id]}
              onOpen={onOpen}
              href={props.rowHref?.(item.row)}
              linkComponent={props.linkComponent}
              tabbable={active}
              lines={wrapLinesOfView(view)}
            />
          )
        }
        return (
          <td
            key={view.id}
            aria-hidden={view.kind === 'filler' || undefined}
            data-emphasis={view.field?.emphasis || undefined}
            style={pinStyle(view)}
            className={cn(
              bodyCellClass(view, ctx.scroll),
              focusLinesClass(view, position, model.columnViews.length),
              view.kind === 'actions' && 'overflow-visible',
              view.kind === 'select' && 'cursor-pointer',
            )}
            // The whole cell of the select column toggles the row; a click on the checkbox itself does not reach it.
            onClick={view.kind === 'select' ? event => model.toggleRow(item.id, event.shiftKey) : undefined}
          >
            {content}
          </td>
        )
      })}
    </tr>
  )
  if (!props.rowActions) return rowElement
  // A row without actions keeps the browser's menu. The menu is not modal:
  // the rest of the table stays reachable for assistive technology while it is open.
  return (
    <ContextMenu modal={false}>
      <ContextMenuTrigger asChild disabled={menuActions.length === 0}>
        {rowElement}
      </ContextMenuTrigger>
      {menuActions.length > 0 && (
        <ContextMenuContent aria-label={model.labels.moreActions}>
          <ActionMenuItems frame="context" actions={menuActions} />
        </ContextMenuContent>
      )}
    </ContextMenu>
  )
}

function AggregateText<Row extends object>({view, value, ctx}: {view: ColumnView<Row>; value: number | null | undefined; ctx: RowContext<Row>}) {
  if (!view.field) return null
  const tone = getAggregateTone(view.field, value)
  return <span className={cn('font-medium tabular-nums', tone && TONE_TEXT[tone])}>{formatAggregate(view.field, value, ctx.format)}</span>
}

function summaryCellElement<Row extends object>(
  cell: SummaryCell<Row>,
  ctx: RowContext<Row>,
  options: {
    label: ReactNode
    selectCell: ReactNode
    aggregates: Record<string, number | null>
    sticky: 'bottom' | null
    /** Passive content at the end of the label cell, before the sums. */
    summary?: ReactNode
    /** Toggles what the checkbox of the select cell toggles; the whole cell is its click target. */
    onSelect?: () => void
    /** What the cell of the actions column holds, e.g. the actions of a group. */
    actionsCell?: ReactNode
    /** The focus lines of a pinned cell, for a row that takes the focus. */
    focusLines?: string
  },
): ReactNode {
  const frame = 'border-b align-middle bg-surface-2'
  const base = cn('truncate', frame)
  const padded = cn(base, 'px-cell-x')
  const stickyClass = options.sticky === 'bottom' ? 'sticky bottom-0 z-20 border-t' : ''
  switch (cell.kind) {
    case 'select':
      return (
        <td
          key={cell.key}
          data-slot="select-cell"
          style={pinStyle(cell.view)}
          className={cn('h-row', base, cellPaddingClass(cell.view), stickyClass, 'z-20', edgeClass(cell.view, ctx.scroll), options.focusLines, options.onSelect && 'cursor-pointer')}
          onClick={options.onSelect}
        >
          {options.selectCell}
        </td>
      )
    case 'actions':
      return (
        <td
          key={cell.key}
          style={pinStyle(cell.view)}
          className={cn(
            'h-row',
            base,
            cellPaddingClass(cell.view),
            stickyClass,
            'z-20',
            edgeClass(cell.view, ctx.scroll),
            options.focusLines,
            options.actionsCell != null && 'overflow-visible',
          )}
        >
          {options.actionsCell}
        </td>
      )
    case 'filler':
      return <td key={cell.key} aria-hidden className={cn('h-row', padded, stickyClass)} />
    case 'label': {
      const first = cell.views[0]!
      // Where the label comes to rest while the columns scroll sideways: after the columns pinned before it.
      const pinnedBefore =
        first.pin === 'start' ? first.offset : ctx.model.columnViews.reduce((width, view) => (view.pin === 'start' ? width + view.size : width), 0)
      return (
        // The cell does not clip: a cell that clips would be the box the label sticks to, and the label would scroll away with it.
        <td key={cell.key} colSpan={cell.colSpan} className={cn('h-row', frame, 'px-cell-x whitespace-nowrap', stickyClass)}>
          <div className="flex min-w-0 items-center gap-2">
            {/* The label slides inside this area only, so it never covers the summary or the sum at the end of the cell. */}
            <div className="min-w-0 flex-1">
              <div
                data-slot="summary-label"
                className="sticky flex w-fit max-w-full min-w-0 items-center gap-2"
                style={{left: `calc(${pinnedBefore}px + var(--density-cell-padding-x))`}}
              >
                {options.label}
              </div>
            </div>
            {options.summary != null && options.summary !== false && (
              <div data-slot="group-summary" className="flex shrink-0 items-center gap-1.5 font-normal">
                {options.summary}
              </div>
            )}
            {cell.aggregate && (
              <span className="shrink-0">
                <AggregateText view={cell.aggregate} value={options.aggregates[cell.aggregate.id]} ctx={ctx} />
              </span>
            )}
          </div>
        </td>
      )
    }
    case 'aggregate':
      return (
        // The sum is inline, so a cell too narrow for it cuts it off with an ellipsis.
        <td
          key={cell.key}
          data-emphasis={cell.view.field?.emphasis || undefined}
          style={pinStyle(cell.view)}
          className={cn('h-row text-right', padded, stickyClass, cell.view.pin && 'z-10', options.focusLines, emphasisClass(cell.view))}
        >
          <AggregateText view={cell.view} value={options.aggregates[cell.view.id]} ctx={ctx} />
        </td>
      )
    case 'empty':
      return (
        <td
          key={cell.key}
          data-emphasis={cell.view.field?.emphasis || undefined}
          style={pinStyle(cell.view)}
          className={cn('h-row', padded, stickyClass, cell.view.pin && 'z-10', options.focusLines, emphasisClass(cell.view))}
        />
      )
  }
}

/** The actions of a group in the actions column: the first one marked `primary` as an icon button, the rest in a menu. */
function GroupActionsCell({actions, labels, tabbable}: {actions: Action[]; labels: DataTableLabels; tabbable: boolean}) {
  const direct = actions.find(action => action.primary)
  const inMenu = actions.filter(action => action !== direct)
  return (
    <div data-slot="group-actions" className="flex items-center justify-end gap-1 font-normal [&_button]:size-row-control">
      {direct && <ActionButton action={direct} iconOnly size="sm" menuAlign="end" tabIndex={tabbable ? 0 : -1} />}
      {inMenu.length > 0 && <ActionMenu actions={inMenu} label={labels.groupActions} tabIndex={tabbable ? 0 : -1} />}
    </div>
  )
}

interface GroupRowProps<Row extends object> extends ItemRowProps {
  item: GroupItem<Row>
  active: boolean
  ctx: RowContext<Row>
  onActivate: (key: string) => void
}

export function GroupRow<Row extends object>({item, index, measureRef, active, ctx, onActivate}: GroupRowProps<Row>) {
  const {model, props} = ctx
  const {group, collapsed} = item
  const field = model.groupField
  const groupContext = field === null ? null : groupContextOf(field, group, ctx.format, model.labels.noValue)
  const label = groupContext === null ? group.key : props.groupLabel ? props.groupLabel(groupContext) : groupContext.label
  const aggregateIds = new Set(model.aggregateFields.map(f => f.id))
  const cells = summaryCells(model.columnViews, aggregateIds)
  const descriptionId = useId()
  const description = groupContext === null ? undefined : props.groupDescription?.(groupContext) || undefined
  const summary = groupContext === null ? undefined : props.groupSummary?.(groupContext)
  const actions = groupContext === null || props.groupActions === undefined ? [] : visibleActions(props.groupActions(groupContext))
  // A finger finds the small toggle hard to hit: with a coarse pointer the whole header toggles.
  const coarsePointer = useCoarsePointer()
  const onRowClick = coarsePointer
    ? (event: MouseEvent<HTMLTableRowElement>) => {
        const target = event.target as HTMLElement
        if (!event.currentTarget.contains(target) || target.closest(ROW_CONTROLS)) return
        model.toggleGroup(group.key)
      }
    : undefined

  return (
    <tr
      ref={measureRef}
      data-key={item.key}
      data-index={index}
      aria-rowindex={index + ROW_INDEX_OFFSET}
      aria-describedby={description ? descriptionId : undefined}
      data-state={collapsed ? 'collapsed' : 'expanded'}
      tabIndex={active ? 0 : -1}
      className={cn('group bg-surface-2 font-medium', ROW_FOCUS, coarsePointer && 'cursor-pointer')}
      onFocus={() => onActivate(item.key)}
      onClick={onRowClick}
    >
      {cells.map((cell, position) =>
        summaryCellElement(cell, ctx, {
          focusLines: cell.kind === 'label' || cell.kind === 'filler' ? undefined : focusLinesClass(cell.view, position, cells.length),
          label: (
            <>
              <button
                type="button"
                tabIndex={-1}
                aria-expanded={!collapsed}
                aria-label={collapsed ? model.labels.groupExpand : model.labels.groupCollapse}
                aria-describedby={description ? descriptionId : undefined}
                className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm hover:bg-foreground/10"
                onClick={() => model.toggleGroup(group.key)}
              >
                <ChevronRight aria-hidden className={cn('size-4', !collapsed && 'rotate-90')} />
              </button>
              {field !== null && <GroupMarkView mark={groupMarkOf(field, group.key, group.rows)} />}
              <span className="truncate">{label}</span>
              <Badge compact>
                <span aria-hidden>{group.partial === true ? `${group.count}+` : group.count}</span>
                <span className="sr-only">{groupCountLabel(model.labels, group.count, group.partial)}</span>
              </Badge>
              {description && (
                <span id={descriptionId} data-slot="group-description" className="min-w-0 flex-1 truncate body-sm font-normal text-muted-foreground">
                  {description}
                </span>
              )}
            </>
          ),
          summary,
          actionsCell: actions.length > 0 ? <GroupActionsCell actions={actions} labels={model.labels} tabbable={active} /> : undefined,
          onSelect: model.selectable ? () => model.toggleGroupSelection(group, props.getRowId) : undefined,
          selectCell: model.selectable ? (
            <SelectCheckbox
              state={model.groupState(group, props.getRowId)}
              label={model.labels.selectGroup}
              tabbable={false}
              onToggle={() => model.toggleGroupSelection(group, props.getRowId)}
            />
          ) : null,
          aggregates: group.aggregates,
          sticky: null,
        }),
      )}
    </tr>
  )
}

/** The hint of an expanded group without rows (`groupEmpty`), over the width of the table; it takes no focus. */
export function HintRow<Row extends object>({item, index, measureRef, ctx}: ItemRowProps & {item: HintItem<Row>; ctx: RowContext<Row>}) {
  const {model, props} = ctx
  const field = model.groupField
  if (field === null || props.groupEmpty === undefined) return null
  const content = props.groupEmpty(groupContextOf(field, item.group, ctx.format, model.labels.noValue))
  return (
    <tr ref={measureRef} data-index={index} data-slot="group-empty" aria-rowindex={index + ROW_INDEX_OFFSET}>
      <td colSpan={model.columnViews.length} className="h-row border-b px-cell-x py-2 align-middle">
        {/* The hint stays at the start of the visible width while the columns scroll sideways. */}
        <div className="body-sm sticky w-fit max-w-full text-muted-foreground" style={{left: 'var(--density-cell-padding-x)'}}>
          {content}
        </div>
      </td>
    </tr>
  )
}

export function FooterRow<Row extends object>({ctx, ariaRowIndex}: {ctx: RowContext<Row>; ariaRowIndex: number}) {
  const {model} = ctx
  const aggregateIds = new Set(model.aggregateFields.map(f => f.id))
  const cells = summaryCells(model.columnViews, aggregateIds)
  return (
    <tr aria-rowindex={ariaRowIndex} className="font-medium">
      {cells.map(cell =>
        summaryCellElement(cell, ctx, {
          label: (
            <>
              <span>{model.labels.totals}</span>
              <span className="text-muted-foreground">{rowCountLabel(model.labels, model.totals.count)}</span>
            </>
          ),
          selectCell: null,
          aggregates: model.totals.aggregates,
          sticky: 'bottom',
        }),
      )}
    </tr>
  )
}

export function SkeletonRow<Row extends object>({ctx}: {ctx: RowContext<Row>}) {
  return (
    <tr>
      {ctx.model.columnViews.map(view => (
        <td key={view.id} style={pinStyle(view)} className={bodyCellClass(view, ctx.scroll)}>
          {view.kind === 'field' && <Skeleton className="h-4 w-3/4" />}
        </td>
      ))}
    </tr>
  )
}
