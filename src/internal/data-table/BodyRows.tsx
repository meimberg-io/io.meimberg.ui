'use client'

import type {ReactNode} from 'react'
import {ActionButton} from '../../molecules/ActionButton'
import {ActionMenu} from '../../molecules/ActionMenu'
import {Badge} from '../../atoms/Badge'
import {cn} from '../../lib/cn'
import {getFieldValue} from '../../lib/fields'
import {ChevronRight} from '../../particles/icons'
import {Skeleton} from '../../ui/skeleton'
import {formatAggregate, type CellFormatOptions} from './cell-format'
import {FieldCell} from './cells'
import {defaultGroupLabel} from './group-label'
import {fillLabel} from './labels'
import type {GroupItem, RowItem} from './list-model'
import {SelectCheckbox} from './SelectCheckbox'
import {summaryCells, type SummaryCell} from './summary'
import {edgeClass, pinStyle} from './table-styles'
import type {DataTableProps} from './types'
import type {ColumnView, DataTableModel} from './use-data-table'

export interface RowContext<Row extends object> {
  model: DataTableModel<Row>
  props: DataTableProps<Row>
  format: CellFormatOptions
  scroll: {atStart: boolean; atEnd: boolean}
}

/** The header row is row 1 of the table. */
const ROW_INDEX_OFFSET = 2

const PINNED_BODY = 'z-10 bg-card group-hover:bg-surface-2 group-aria-selected:bg-surface-2'
const PINNED_SUMMARY = 'z-10 bg-surface-2'
const ROW_FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'

function bodyCellClass<Row extends object>(view: ColumnView<Row>, ctx: RowContext<Row>, summary = false): string {
  return cn(
    'h-row truncate border-b px-cell-x align-middle',
    view.numeric && 'text-right',
    view.pin && (summary ? PINNED_SUMMARY : PINNED_BODY),
    edgeClass(view, ctx.scroll),
  )
}

function RowActionsCell<Row extends object>({row, ctx, tabbable}: {row: Row; ctx: RowContext<Row>; tabbable: boolean}) {
  const actions = ctx.props.rowActions?.(row) ?? {}
  const primary = actions.primary && !actions.primary.hidden ? actions.primary : undefined
  return (
    <div className="flex items-center justify-end gap-1">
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
  const onOpen = props.onRowOpen ? () => props.onRowOpen?.(item.row) : undefined
  return (
    <tr
      ref={measureRef}
      data-key={item.key}
      data-index={index}
      aria-rowindex={index + ROW_INDEX_OFFSET}
      aria-selected={model.selectable ? selected : undefined}
      tabIndex={active ? 0 : -1}
      className={cn('group hover:bg-surface-2 aria-selected:bg-surface-2', ROW_FOCUS)}
      onFocus={() => onActivate(item.key)}
    >
      {model.columnViews.map(view => {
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
        } else if (view.field) {
          content = (
            <FieldCell
              field={view.field}
              row={item.row}
              value={getFieldValue(view.field, item.row)}
              format={ctx.format}
              override={props.cells?.[view.field.id]}
              onOpen={onOpen}
              tabbable={active}
            />
          )
        }
        return (
          <td key={view.id} style={pinStyle(view)} className={cn(bodyCellClass(view, ctx), view.kind === 'actions' && 'overflow-visible')}>
            {content}
          </td>
        )
      })}
    </tr>
  )
}

function AggregateText<Row extends object>({view, value, ctx}: {view: ColumnView<Row>; value: number | null | undefined; ctx: RowContext<Row>}) {
  if (!view.field) return null
  return <span className="block text-right font-medium tabular-nums">{formatAggregate(view.field, value, ctx.format)}</span>
}

function summaryCellElement<Row extends object>(
  cell: SummaryCell<Row>,
  ctx: RowContext<Row>,
  options: {
    label: ReactNode
    selectCell: ReactNode
    aggregates: Record<string, number | null>
    sticky: 'bottom' | null
  },
): ReactNode {
  const base = 'truncate border-b px-cell-x align-middle bg-surface-2'
  const stickyClass = options.sticky === 'bottom' ? 'sticky bottom-0 z-20 border-t' : ''
  switch (cell.kind) {
    case 'select':
      return (
        <td key={cell.key} style={pinStyle(cell.view)} className={cn('h-row', base, stickyClass, 'z-20', edgeClass(cell.view, ctx.scroll))}>
          {options.selectCell}
        </td>
      )
    case 'actions':
      return <td key={cell.key} style={pinStyle(cell.view)} className={cn('h-row', base, stickyClass, 'z-20', edgeClass(cell.view, ctx.scroll))} />
    case 'label': {
      const first = cell.views[0]!
      return (
        <td key={cell.key} colSpan={cell.colSpan} className={cn('h-row', base, stickyClass)}>
          <div className="sticky flex min-w-0 items-center gap-2" style={{left: first.pin === 'start' ? first.offset : 0}}>
            {options.label}
          </div>
        </td>
      )
    }
    case 'aggregate':
      return (
        <td key={cell.key} style={pinStyle(cell.view)} className={cn('h-row', base, stickyClass, cell.view.pin && 'z-10')}>
          <AggregateText view={cell.view} value={options.aggregates[cell.view.id]} ctx={ctx} />
        </td>
      )
    case 'empty':
      return <td key={cell.key} style={pinStyle(cell.view)} className={cn('h-row', base, stickyClass, cell.view.pin && 'z-10')} />
  }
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
  const label =
    field === null
      ? group.key
      : props.groupLabel
        ? props.groupLabel({field, key: group.key, rows: group.rows})
        : defaultGroupLabel(field, group, ctx.format, model.labels.noValue)
  const aggregateIds = new Set(model.aggregateFields.map(f => f.id))
  const cells = summaryCells(model.columnViews, aggregateIds)

  return (
    <tr
      ref={measureRef}
      data-key={item.key}
      data-index={index}
      aria-rowindex={index + ROW_INDEX_OFFSET}
      data-state={collapsed ? 'collapsed' : 'expanded'}
      tabIndex={active ? 0 : -1}
      className={cn('bg-surface-2 font-medium', ROW_FOCUS)}
      onFocus={() => onActivate(item.key)}
    >
      {cells.map(cell =>
        summaryCellElement(cell, ctx, {
          label: (
            <>
              <button
                type="button"
                tabIndex={-1}
                aria-expanded={!collapsed}
                aria-label={collapsed ? model.labels.groupExpand : model.labels.groupCollapse}
                className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm hover:bg-foreground/10"
                onClick={() => model.toggleGroup(group.key)}
              >
                <ChevronRight aria-hidden className={cn('size-4', !collapsed && 'rotate-90')} />
              </button>
              <span className="truncate">{label}</span>
              <Badge compact>
                <span aria-hidden>{group.count}</span>
                <span className="sr-only">{fillLabel(model.labels.rowCount, {count: group.count})}</span>
              </Badge>
            </>
          ),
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
              <span className="text-muted-foreground">{fillLabel(model.labels.rowCount, {count: model.totals.count})}</span>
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
        <td key={view.id} style={pinStyle(view)} className={bodyCellClass(view, ctx)}>
          {view.kind === 'field' && <Skeleton className="h-4 w-3/4" />}
        </td>
      ))}
    </tr>
  )
}
