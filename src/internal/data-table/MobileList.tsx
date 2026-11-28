'use client'

import {Badge} from '../../atoms/Badge'
import {ActionButton} from '../../molecules/ActionButton'
import {ActionMenu} from '../../molecules/ActionMenu'
import {cn} from '../../lib/cn'
import {getAggregateTone, getFieldValue, type FieldDefinition} from '../../lib/fields'
import {ChevronRight} from '../../particles/icons'
import {Card} from '../../ui/card'
import {Skeleton} from '../../ui/skeleton'
import {formatAggregate, type CellFormatOptions} from './cell-format'
import {FieldCell, TONE_TEXT} from './cells'
import {defaultGroupLabel} from './group-label'
import {rowCountLabel} from './labels'
import type {GroupItem, RowItem} from './list-model'
import {SelectCheckbox} from './SelectCheckbox'
import {dataAttributes, tableName} from './frame-props'
import {EmptyBlock, ErrorBlock} from './StateBlocks'
import type {DataTableProps} from './types'
import type {DataTableModel} from './use-data-table'

const SKELETON_CARDS = 8

interface MobileListProps<Row extends object> {
  model: DataTableModel<Row>
  props: DataTableProps<Row>
  format: CellFormatOptions
}

function primaryFieldOf<Row>(fields: readonly FieldDefinition<Row>[]): FieldDefinition<Row> | undefined {
  return fields.find(field => field.type === 'text' && field.primary) ?? fields[0]
}

function RowCard<Row extends object>({item, model, props, format}: MobileListProps<Row> & {item: RowItem<Row>}) {
  const primary = primaryFieldOf(model.fields)
  const selected = model.isSelected(item.id)
  const actions = props.rowActions?.(item.row)
  const onOpen = props.onRowOpen ? () => props.onRowOpen?.(item.row) : undefined
  const renderField = (field: FieldDefinition<Row>) => (
    <FieldCell
      field={field}
      row={item.row}
      value={getFieldValue(field, item.row)}
      format={format}
      override={props.cells?.[field.id]}
      onOpen={onOpen}
      tabbable
    />
  )
  return (
    <Card data-key={item.key} data-selected={selected || undefined} className="flex flex-col gap-2 p-4 data-[selected]:bg-surface-2">
      <div className="flex items-start gap-3">
        {model.selectable && (
          <SelectCheckbox state={selected} label={model.labels.selectRow} className="mt-1" onToggle={range => model.toggleRow(item.id, range)} />
        )}
        <div className="min-w-0 flex-1 font-medium">{primary && renderField(primary)}</div>
        {actions && (
          <div className="flex shrink-0 items-center gap-1">
            {actions.primary && !actions.primary.hidden && <ActionButton action={actions.primary} iconOnly size="sm" />}
            {actions.menu && <ActionMenu actions={actions.menu} label={model.labels.moreActions} />}
          </div>
        )}
      </div>
      {model.fields
        .filter(field => field !== primary)
        .map(field => (
          <div key={field.id} className="flex items-start justify-between gap-3">
            <span className="caption shrink-0 text-muted-foreground">{field.label}</span>
            <span className="body-sm min-w-0 text-right">{renderField(field)}</span>
          </div>
        ))}
    </Card>
  )
}

function AggregateLines<Row extends object>({model, aggregates, format}: {model: DataTableModel<Row>; aggregates: Record<string, number | null>; format: CellFormatOptions}) {
  if (model.aggregateFields.length === 0) return null
  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-1">
      {model.aggregateFields.map(field => {
        const tone = getAggregateTone(field, aggregates[field.id])
        return (
          <div key={field.id} className="flex gap-1">
            <dt className="caption text-muted-foreground">{field.label}</dt>
            <dd className={cn('body-sm font-medium tabular-nums', tone && TONE_TEXT[tone])}>{formatAggregate(field, aggregates[field.id], format)}</dd>
          </div>
        )
      })}
    </dl>
  )
}

function GroupHeading<Row extends object>({item, model, props, format}: MobileListProps<Row> & {item: GroupItem<Row>}) {
  const {group, collapsed} = item
  const field = model.groupField
  const label =
    field === null
      ? group.key
      : props.groupLabel
        ? props.groupLabel({field, key: group.key, rows: group.rows})
        : defaultGroupLabel(field, group, format, model.labels.noValue)
  return (
    <section data-key={item.key} className="flex flex-col gap-1 px-1 pt-2">
      <div className="flex items-center gap-2">
        {model.selectable && (
          <SelectCheckbox
            state={model.groupState(group, props.getRowId)}
            label={model.labels.selectGroup}
            onToggle={() => model.toggleGroupSelection(group, props.getRowId)}
          />
        )}
        <h3 className="min-w-0 flex-1">
          <button
            type="button"
            aria-expanded={!collapsed}
            className="flex w-full cursor-pointer items-center gap-2 rounded-sm text-left font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => model.toggleGroup(group.key)}
          >
            <ChevronRight aria-hidden className={cn('size-4 shrink-0', !collapsed && 'rotate-90')} />
            <span className="truncate">{label}</span>
            <Badge compact>
              <span aria-hidden>{group.count}</span>
              <span className="sr-only">{rowCountLabel(model.labels, group.count)}</span>
            </Badge>
          </button>
        </h3>
      </div>
      <AggregateLines model={model} aggregates={group.aggregates} format={format} />
    </section>
  )
}

/** The table on narrow screens: one card per row, group headers as section headings. */
export function MobileList<Row extends object>({model, props, format}: MobileListProps<Row>) {
  const {loading = false, error = null, className} = props
  const noRows = props.rows.length === 0
  const shared = {model, props, format}
  const named = props['aria-label'] !== undefined || props['aria-labelledby'] !== undefined
  return (
    <div
      className={cn('flex flex-col gap-3', className)}
      {...dataAttributes(props)}
      {...(named ? {role: 'group', ...tableName(props, model.labels)} : {})}
      data-slot="data-table"
      aria-busy={loading || undefined}
    >
      {error && <ErrorBlock error={error} labels={model.labels} />}
      {!error && loading && noRows && Array.from({length: SKELETON_CARDS}, (_, index) => (
        <Card key={index} aria-hidden className="flex flex-col gap-2 p-4">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-3/4" />
        </Card>
      ))}
      {!error && !loading && noRows && <EmptyBlock empty={props.empty} labels={model.labels} />}
      {!error && !(noRows) && (
        <div className={cn('flex flex-col gap-3', loading && 'opacity-60')}>
          {model.items.map(item => (item.kind === 'group' ? <GroupHeading key={item.key} item={item} {...shared} /> : <RowCard key={item.key} item={item} {...shared} />))}
        </div>
      )}
      {!error && !noRows && model.showFooter && (
        <Card className="flex flex-col gap-1 p-4">
          <div className="flex items-baseline gap-2 font-medium">
            <span>{model.labels.totals}</span>
            <span className="text-muted-foreground">{rowCountLabel(model.labels, model.totals.count)}</span>
          </div>
          <AggregateLines model={model} aggregates={model.totals.aggregates} format={format} />
        </Card>
      )}
      <div role="status" className="sr-only">
        {loading ? model.labels.loading : null}
      </div>
    </div>
  )
}
