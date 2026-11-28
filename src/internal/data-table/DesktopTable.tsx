'use client'

import {useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent} from 'react'
import {cn} from '../../lib/cn'
import type {CellFormatOptions} from './cell-format'
import {DataRow, FooterRow, GroupRow, SkeletonRow, type RowContext} from './BodyRows'
import {HeaderCell} from './HeaderCell'
import {indexItemsByKey} from './list-model'
import {isNavigationKey, nextIndex} from './keyboard'
import {EmptyBlock, ErrorBlock} from './StateBlocks'
import type {DataTableProps} from './types'
import type {DataTableModel} from './use-data-table'
import {useScrollState, useVirtualRows} from './virtual'

const SKELETON_ROWS = 8
const FALLBACK_AREA_HEIGHT = 480

interface DesktopTableProps<Row extends object> {
  model: DataTableModel<Row>
  props: DataTableProps<Row>
  format: CellFormatOptions
}

export function DesktopTable<Row extends object>({model, props, format}: DesktopTableProps<Row>) {
  const {maxHeight, loading = false, error = null, className} = props
  const {items, columnViews, labels} = model
  const scrollRef = useRef<HTMLDivElement>(null)
  const scroll = useScrollState(scrollRef)
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const pendingFocus = useRef<string | null>(null)

  const noRows = props.rows.length === 0
  const showSkeleton = loading && noRows && !error
  const showEmpty = !loading && noRows && !error
  const showRows = !error && !showSkeleton && !showEmpty
  const virtualised = maxHeight !== undefined

  const indexByKey = useMemo(() => indexItemsByKey(items), [items])
  const virtual = useVirtualRows({
    enabled: virtualised && showRows,
    count: items.length,
    getKey: index => items[index]?.key ?? String(index),
    scrollRef,
    initialHeight: typeof maxHeight === 'number' ? maxHeight : FALLBACK_AREA_HEIGHT,
  })
  const renderedIndexes = useMemo(
    () => (virtualised ? virtual.indexes : items.map((_, index) => index)),
    [virtualised, virtual.indexes, items],
  )

  const firstRendered = renderedIndexes[0] !== undefined ? items[renderedIndexes[0]]?.key : undefined
  const tabbableKey = activeKey !== null && renderedIndexes.some(index => items[index]?.key === activeKey) ? activeKey : firstRendered

  useLayoutEffect(() => {
    const key = pendingFocus.current
    if (key === null || !scrollRef.current) return
    const row = Array.from(scrollRef.current.querySelectorAll<HTMLElement>('tr[data-key]')).find(element => element.dataset.key === key)
    if (!row) return
    pendingFocus.current = null
    row.focus()
  })

  const ctx: RowContext<Row> = {model, props, format, scroll}

  const focusItem = (index: number) => {
    const item = items[index]
    if (!item) return
    setActiveKey(item.key)
    pendingFocus.current = item.key
    if (virtualised) virtual.virtualizer.scrollToIndex(index, {align: 'auto'})
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement
    if (target.tagName !== 'TR' || target.dataset.key === undefined) return
    const index = indexByKey.get(target.dataset.key) ?? -1
    const item = items[index]
    if (!item) return

    if (isNavigationKey(event.key)) {
      event.preventDefault()
      focusItem(nextIndex(event.key, index, items.length))
      return
    }
    if (item.kind === 'group') {
      if (event.key === 'Enter' || (event.key === 'ArrowRight' && item.collapsed) || (event.key === 'ArrowLeft' && !item.collapsed)) {
        event.preventDefault()
        model.toggleGroup(item.groupKey)
      } else if (event.key === ' ' && model.selectable) {
        event.preventDefault()
        model.toggleGroupSelection(item.group, props.getRowId)
      }
      return
    }
    if (event.key === 'Enter' && props.onRowOpen) {
      event.preventDefault()
      props.onRowOpen(item.row)
    } else if (event.key === ' ' && model.selectable) {
      event.preventDefault()
      model.toggleRow(item.id, event.shiftKey)
    }
  }

  const hasFooter = model.showFooter && showRows
  const rowCountForAria = items.length + 1 + (hasFooter ? 1 : 0)

  return (
    <div className={cn('overflow-hidden rounded-lg border bg-card', className)} data-slot="data-table">
      <div
        ref={scrollRef}
        role="region"
        aria-label={labels.region}
        aria-busy={loading || undefined}
        tabIndex={scroll.scrolls ? 0 : undefined}
        style={{maxHeight}}
        className="scroll-pb-row scroll-pt-row-head overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        onScroll={scroll.measure}
        onKeyDown={onKeyDown}
      >
        <table
          aria-rowcount={rowCountForAria}
          aria-colcount={columnViews.length}
          className="body table-fixed border-separate border-spacing-0"
          style={{width: model.totalSize, minWidth: '100%'}}
        >
          <colgroup>
            {columnViews.map(view => (
              <col key={view.id} style={{width: view.size}} />
            ))}
          </colgroup>
          <thead>
            <tr aria-rowindex={1}>
              {columnViews.map(view => (
                <HeaderCell key={view.id} view={view} model={model} scroll={scroll} />
              ))}
            </tr>
          </thead>
          <tbody className={cn(loading && !noRows && 'opacity-60')} aria-hidden={showSkeleton || undefined}>
            {showSkeleton && Array.from({length: SKELETON_ROWS}, (_, index) => <SkeletonRow key={index} ctx={ctx} />)}
            {showRows && virtual.paddingTop > 0 && <SpacerRow height={virtual.paddingTop} span={columnViews.length} />}
            {showRows &&
              renderedIndexes.map(index => {
                const item = items[index]
                if (!item) return null
                const shared = {
                  index,
                  measureRef: virtualised ? virtual.virtualizer.measureElement : undefined,
                  active: item.key === tabbableKey,
                  ctx,
                  onActivate: setActiveKey,
                }
                return item.kind === 'group' ? <GroupRow key={item.key} item={item} {...shared} /> : <DataRow key={item.key} item={item} {...shared} />
              })}
            {showRows && virtual.paddingBottom > 0 && <SpacerRow height={virtual.paddingBottom} span={columnViews.length} />}
          </tbody>
          {hasFooter && (
            <tfoot>
              <FooterRow ctx={ctx} ariaRowIndex={items.length + 2} />
            </tfoot>
          )}
        </table>
        {error && (
          <div className="sticky left-0">
            <ErrorBlock error={error} labels={labels} />
          </div>
        )}
        {showEmpty && (
          <div className="sticky left-0">
            <EmptyBlock empty={props.empty} labels={labels} />
          </div>
        )}
      </div>
      <div role="status" className="sr-only">
        {loading ? labels.loading : null}
      </div>
    </div>
  )
}

function SpacerRow({height, span}: {height: number; span: number}) {
  return (
    <tr aria-hidden style={{height}}>
      <td colSpan={span} style={{height, padding: 0, border: 0}} />
    </tr>
  )
}
