'use client'

// The table on narrow screens: one card per row, group headers as section
// headings. A long list is windowed against the ancestor that scrolls it, or
// the page: only the cards in view are in the DOM. A short list, and any list
// in an environment without layout, renders every card.

import {useCallback, useId} from 'react'
import {Badge} from '../../atoms/Badge'
import {ActionButton} from '../../molecules/ActionButton'
import {ActionMenu} from '../../molecules/ActionMenu'
import {visibleActions} from '../../lib/actions'
import {cn} from '../../lib/cn'
import {getAggregateTone, getFieldValue, wrapLinesOf, type FieldDefinition} from '../../lib/fields'
import {ChevronRight} from '../../particles/icons'
import {Card} from '../../ui/card'
import {Skeleton} from '../../ui/skeleton'
import {useHasLayout} from '../collection/use-has-layout'
import {CardWindow} from './CardWindow'
import {formatAggregate, type CellFormatOptions} from './cell-format'
import {FieldCell, TONE_TEXT} from './cells'
import {groupContextOf} from './group-label'
import {GroupMarkView, groupMarkOf} from '../collection/group-mark'
import {groupCountLabel, rowCountLabel} from './labels'
import type {GroupItem, HintItem, RowItem} from './list-model'
import {SelectCheckbox} from './SelectCheckbox'
import {dataAttributes, tableName} from './frame-props'
import {LoadingLine} from './LoadingLine'
import {EmptyBlock, ErrorBlock} from './StateBlocks'
import type {DataTableProps} from './types'
import type {DataTableModel} from './use-data-table'

const SKELETON_CARDS = 8
/** From this many cards and group headings on the list is windowed. */
const WINDOW_FROM = 60
const WINDOW_INITIAL = 20
/** `gap-3` of the list in px. */
const CARD_GAP = 12
const GROUP_HEADING_HEIGHT = 44
const CARD_PADDING = 32
const CARD_LINE = 28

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
      href={props.rowHref?.(item.row)}
      linkComponent={props.linkComponent}
      tabbable
      // A card has the room a table cell lacks: a wrapping field shows its whole text.
      lines={wrapLinesOf(field) > 1 ? 'all' : undefined}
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
  const groupContext = field === null ? null : groupContextOf(field, group, format, model.labels.noValue)
  const label = groupContext === null ? group.key : props.groupLabel ? props.groupLabel(groupContext) : groupContext.label
  const descriptionId = useId()
  const description = groupContext === null ? undefined : props.groupDescription?.(groupContext) || undefined
  const summary = groupContext === null ? undefined : props.groupSummary?.(groupContext)
  const actions = groupContext === null || props.groupActions === undefined ? [] : visibleActions(props.groupActions(groupContext))
  const direct = actions.find(action => action.primary)
  const inMenu = actions.filter(action => action !== direct)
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
            aria-describedby={description ? descriptionId : undefined}
            className="flex w-full cursor-pointer items-center gap-2 rounded-sm text-left font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => model.toggleGroup(group.key)}
          >
            <ChevronRight aria-hidden className={cn('size-4 shrink-0', !collapsed && 'rotate-90')} />
            {field !== null && <GroupMarkView mark={groupMarkOf(field, group.key, group.rows)} />}
            <span className="truncate">{label}</span>
            <Badge compact>
              <span aria-hidden>{group.partial === true ? `${group.count}+` : group.count}</span>
              <span className="sr-only">{groupCountLabel(model.labels, group.count, group.partial)}</span>
            </Badge>
          </button>
        </h3>
        {summary != null && summary !== false && (
          <div data-slot="group-summary" className="flex shrink-0 items-center gap-1.5">
            {summary}
          </div>
        )}
        {actions.length > 0 && (
          <div data-slot="group-actions" className="flex shrink-0 items-center gap-1">
            {direct && <ActionButton action={direct} size="xs" variant="ghost" menuAlign="end" />}
            {inMenu.length > 0 && <ActionMenu actions={inMenu} size="xs" label={model.labels.groupActions} />}
          </div>
        )}
      </div>
      {description && (
        <p id={descriptionId} data-slot="group-description" className="body-sm text-muted-foreground">
          {description}
        </p>
      )}
      <AggregateLines model={model} aggregates={group.aggregates} format={format} />
    </section>
  )
}

/** The hint of an expanded group without rows (`groupEmpty`), under its heading. */
function GroupHint<Row extends object>({item, model, props, format}: MobileListProps<Row> & {item: HintItem<Row>}) {
  const field = model.groupField
  if (field === null || props.groupEmpty === undefined) return null
  return (
    <p data-slot="group-empty" className="body-sm px-1 text-muted-foreground">
      {props.groupEmpty(groupContextOf(field, item.group, format, model.labels.noValue))}
    </p>
  )
}

export function MobileList<Row extends object>({model, props, format}: MobileListProps<Row>) {
  const {loading = false, error = null, className} = props
  const noRows = props.rows.length === 0
  const shared = {model, props, format}
  const {items} = model
  const hasLayout = useHasLayout()
  const windowed = hasLayout && items.length >= WINDOW_FROM
  const cardHeight = CARD_PADDING + model.fields.length * CARD_LINE
  const getKey = useCallback((index: number) => items[index]?.key ?? String(index), [items])
  const estimateSize = useCallback((index: number) => (items[index]?.kind === 'group' ? GROUP_HEADING_HEIGHT : cardHeight), [items, cardHeight])
  const renderItem = (index: number) => {
    const item = items[index]
    if (!item) return null
    if (item.kind === 'hint') return <GroupHint item={item} {...shared} />
    return item.kind === 'group' ? <GroupHeading item={item} {...shared} /> : <RowCard item={item} {...shared} />
  }
  const named = props['aria-label'] !== undefined || props['aria-labelledby'] !== undefined
  return (
    <div
      className={cn('relative flex flex-col gap-3', className)}
      {...dataAttributes(props)}
      {...(named ? {role: 'group', ...tableName(props, model.labels)} : {})}
      data-slot="data-table"
      aria-busy={loading || undefined}
    >
      <LoadingLine active={loading && !error && !noRows} className="top-0" />
      {error && <ErrorBlock error={error} labels={model.labels} />}
      {!error && loading && noRows && Array.from({length: SKELETON_CARDS}, (_, index) => (
        <Card key={index} aria-hidden className="flex flex-col gap-2 p-4">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-3/4" />
        </Card>
      ))}
      {!error && !loading && noRows && <EmptyBlock empty={props.empty} labels={model.labels} />}
      {!error && !noRows && windowed && (
        <CardWindow
          count={items.length}
          getKey={getKey}
          estimateSize={estimateSize}
          gap={CARD_GAP}
          renderItem={renderItem}
          initialCount={WINDOW_INITIAL}
          className={cn(loading && 'cursor-progress')}
        />
      )}
      {!error && !noRows && !windowed && (
        <div className={cn('flex flex-col gap-3', loading && 'cursor-progress')}>
          {items.map(item =>
            item.kind === 'group' ? (
              <GroupHeading key={item.key} item={item} {...shared} />
            ) : item.kind === 'hint' ? (
              <GroupHint key={item.key} item={item} {...shared} />
            ) : (
              <RowCard key={item.key} item={item} {...shared} />
            ),
          )}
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
