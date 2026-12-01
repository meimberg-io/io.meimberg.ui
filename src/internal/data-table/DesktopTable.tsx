'use client'

import {Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent} from 'react'
import {cn} from '../../lib/cn'
import {getFieldValue, type FieldDefinition} from '../../lib/fields'
import {acceptsTypedStart, adjacentColumn, adjacentEditableColumn, cellId, editorKindOf, isCellEditable, isPrintableKey, sameValue} from './cell-edit'
import {formatAggregate, type CellFormatOptions} from './cell-format'
import {DataRow, FooterRow, GroupRow, HintRow, SkeletonRow, contextMenuActions, type RowContext} from './BodyRows'
import type {EditMove, EditResult} from './CellEditor'
import type {GridEditing} from './GridCell'
import {dataAttributes, tableName} from './frame-props'
import {HeaderCell} from './HeaderCell'
import {focusableIndex, indexItemsByKey, rowItemKey} from './list-model'
import {isNavigationKey, nextIndex} from './keyboard'
import {LoadingLine} from './LoadingLine'
import {followRowLink} from '../row-link'
import {EmptyBlock, ErrorBlock} from './StateBlocks'
import type {DataTableProps} from './types'
import {useCellEditing} from './use-cell-editing'
import type {DataTableModel} from './use-data-table'
import {readDensityLength, useScrollState, useVirtualRows} from './virtual'

const SKELETON_ROWS = 8
const FALLBACK_AREA_HEIGHT = 480

interface DesktopTableProps<Row extends object> {
  model: DataTableModel<Row>
  props: DataTableProps<Row>
  format: CellFormatOptions
  /** Reports the width in px each column with sums needs for its widest sum, padding included. */
  onSumWidths?: (update: (current: Readonly<Record<string, number>>) => Readonly<Record<string, number>>) => void
}

function sameWidths(a: Readonly<Record<string, number>>, b: Readonly<Record<string, number>>): boolean {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every(key => a[key] === b[key])
}

export function DesktopTable<Row extends object>({model, props, format, onSumWidths}: DesktopTableProps<Row>) {
  const {maxHeight, loading = false, error = null, className} = props
  const {items, columnViews, labels} = model
  const scrollRef = useRef<HTMLDivElement>(null)
  const scroll = useScrollState(scrollRef)
  const sumProbeRef = useRef<HTMLSpanElement>(null)
  const {aggregateFields, totals, groups, showFooter} = model
  const fontEpoch = useFontEpoch()

  // Every sum of the page, those of groups out of the window included, is measured in the font of a sum: a column
  // is never narrower than its widest sum, so no sum is cut. A web font that arrives later changes the widths, so
  // the measurement runs again once fonts have loaded.
  useLayoutEffect(() => {
    const probe = sumProbeRef.current
    const frame = scrollRef.current
    if (onSumWidths === undefined || probe === null || frame === null) return
    const padding = readDensityLength(frame, '--density-cell-padding-x', 1) * 2
    const next: Record<string, number> = {}
    for (const field of aggregateFields) {
      const values = [...(showFooter ? [totals.aggregates[field.id]] : []), ...(groups ?? []).map(group => group.aggregates[field.id])]
      let widest = 0
      for (const value of values) {
        if (value === undefined) continue
        probe.textContent = formatAggregate(field, value, format)
        widest = Math.max(widest, probe.getBoundingClientRect().width)
      }
      if (widest > 0) next[field.id] = Math.ceil(widest + padding)
    }
    probe.textContent = ''
    onSumWidths(current => (sameWidths(current, next) ? current : next))
  }, [onSumWidths, aggregateFields, totals, groups, showFooter, format, fontEpoch])
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const [activeColumn, setActiveColumn] = useState<string | null>(null)
  // The row open elsewhere becomes the active row: the Tab key enters the table there and it stays in the DOM.
  const currentKey = props.currentRowId == null ? null : rowItemKey(props.currentRowId)
  const [adoptedKey, setAdoptedKey] = useState<string | null>(null)
  if (currentKey !== adoptedKey) {
    setAdoptedKey(currentKey)
    if (currentKey !== null) setActiveKey(currentKey)
  }
  const pendingFocus = useRef<{key: string; columnId?: string} | null>(null)
  const flushRef = useRef<(() => void) | null>(null)
  const draftRef = useRef<unknown>(undefined)
  const editingOn = props.onCellCommit !== undefined
  const cellEditing = useCellEditing<Row>(props.onCellCommit)
  const {session, setSession, saves} = cellEditing

  const noRows = props.rows.length === 0
  const showSkeleton = loading && noRows && !error
  const showEmpty = !loading && noRows && !error
  const showRows = !error && !showSkeleton && !showEmpty
  const virtualised = maxHeight !== undefined

  const indexByKey = useMemo(() => indexItemsByKey(items), [items])
  // The latest list, for callbacks that run after a save has finished.
  const latest = useRef({items, indexByKey})
  useEffect(() => {
    latest.current = {items, indexByKey}
  })
  const getKey = useCallback((index: number) => items[index]?.key ?? String(index), [items])
  const virtual = useVirtualRows({
    enabled: virtualised && showRows,
    count: items.length,
    getKey,
    scrollRef,
    initialHeight: typeof maxHeight === 'number' ? maxHeight : FALLBACK_AREA_HEIGHT,
    // The active row stays in the DOM while the rows scroll away from it: it may hold the focus.
    keep: activeKey === null ? undefined : indexByKey.get(activeKey),
  })
  const renderedIndexes = useMemo(
    () => (virtualised ? virtual.indexes : items.map((_, index) => index)),
    [virtualised, virtual.indexes, items],
  )

  // The open row comes into view when it changes, and once it is among the rows when they arrive later.
  const currentShown = currentKey !== null && indexByKey.has(currentKey)
  const {virtualizer} = virtual
  useEffect(() => {
    if (currentKey === null || !currentShown) return
    const index = latest.current.indexByKey.get(currentKey)
    if (index === undefined) return
    if (virtualised) virtualizer.scrollToIndex(index, {align: 'auto'})
    else Array.from(scrollRef.current?.querySelectorAll<HTMLElement>('tr[data-key]') ?? []).find(row => row.dataset.key === currentKey)?.scrollIntoView({block: 'nearest'})
  }, [currentKey, currentShown, virtualised, virtualizer])

  const firstRendered = renderedIndexes.map(index => items[index]).find(item => item !== undefined && item.kind !== 'hint')?.key
  const tabbableKey = activeKey !== null && renderedIndexes.some(index => items[index]?.key === activeKey) ? activeKey : firstRendered

  const columnIds = columnViews.filter(view => view.kind === 'field').map(view => view.id)
  const focusColumn = activeColumn !== null && columnIds.includes(activeColumn) ? activeColumn : (columnIds[0] ?? '')

  useLayoutEffect(() => {
    const target = pendingFocus.current
    if (target === null || !scrollRef.current) return
    const row = Array.from(scrollRef.current.querySelectorAll<HTMLElement>('tr[data-key]')).find(element => element.dataset.key === target.key)
    if (!row) return
    pendingFocus.current = null
    const cell = editingOn ? Array.from(row.children).find(child => (child as HTMLElement).dataset.column === target.columnId) : undefined
    ;((cell as HTMLElement | undefined) ?? row).focus()
  })

  const focusItem = (index: number, columnId?: string) => {
    const item = latest.current.items[index]
    if (!item) return
    setActiveKey(item.key)
    if (columnId !== undefined && item.kind === 'row') setActiveColumn(columnId)
    pendingFocus.current = {key: item.key, columnId}
    if (virtualised) virtual.virtualizer.scrollToIndex(index, {align: 'auto'})
  }

  const fieldOf = (columnId: string): FieldDefinition<Row> | undefined => columnViews.find(view => view.id === columnId)?.field

  const startEdit = (rowKey: string, columnId: string, startText?: string) => {
    const item = items[indexByKey.get(rowKey) ?? -1]
    const field = fieldOf(columnId)
    if (!item || item.kind !== 'row' || !field || !isCellEditable(field, item.row, true)) return
    if (saves[cellId(rowKey, columnId)]?.status === 'pending') return
    setSession({rowKey, columnId, startText})
  }

  const toggleBoolean = (rowKey: string, row: Row, field: FieldDefinition<Row>) => {
    const stored = getFieldValue(field, row)
    const save = saves[cellId(rowKey, field.id)]
    const next = (save ? save.value : stored) !== true
    if (sameValue(stored, next)) cellEditing.revert(rowKey, field.id)
    else void cellEditing.save(rowKey, row, field, next)
  }

  const finishEdit = (rowKey: string, row: Row, field: FieldDefinition<Row>, result: EditResult, move: EditMove) => {
    const saving = cellEditing.finish(rowKey, field.id, row, field, getFieldValue(field, row), result)
    const index = indexByKey.get(rowKey) ?? -1
    let target: {index: number; columnId: string} | null = {index, columnId: field.id}
    if (move === 'leave') target = null
    else if (move === 'down') {
      const below = items.findIndex((item, position) => position > index && item.kind === 'row')
      if (below !== -1) target = {index: below, columnId: field.id}
    } else if (move === 'next' || move === 'previous') {
      const column = adjacentEditableColumn(columnViews, field.id, move === 'next' ? 1 : -1, row, true)
      if (column !== null) target = {index, columnId: column}
    }
    if (target && target.index !== -1) focusItem(target.index, target.columnId)
    // A rejection brings the focus back to the cell, unless the user has moved on since.
    const movedTo = target && items[target.index] ? {key: items[target.index]!.key, columnId: target.columnId} : null
    void saving?.then(saved => {
      if (saved || !movedTo) return
      const active = document.activeElement
      const activeCell = active instanceof HTMLElement ? active.closest<HTMLElement>('td[data-column]') : null
      const activeRow = activeCell?.parentElement
      const at = (key: string, columnId: string) => activeRow?.dataset.key === key && activeCell?.dataset.column === columnId
      const untouched = active === null || active === document.body || at(movedTo.key, movedTo.columnId) || at(rowKey, field.id)
      if (!untouched) return
      const position = latest.current.indexByKey.get(rowKey)
      if (position !== undefined) focusItem(position, field.id)
    })
  }

  const editingIndex = session ? indexByKey.get(session.rowKey) : undefined
  const editedRow = useRef<{index: number; columnId: string} | null>(null)

  // An open editor outlives a re-render but not its row. A row that has left the visible window commits its edit
  // before it is unmounted; a row that left it in one jump commits the last draft. A row that is gone leaves the
  // focus on its neighbour. A row that only moves (re-sort, another group) keeps the editor and its focus: React
  // restores the focus after it has moved the row in the DOM.
  useEffect(() => {
    if (!session) {
      editedRow.current = null
      return
    }
    if (editingIndex === undefined) {
      const gone = editedRow.current
      setSession(null)
      const active = document.activeElement
      if (gone && (active === null || active === document.body)) focusItem(Math.min(gone.index, latest.current.items.length - 1), gone.columnId)
      return
    }
    editedRow.current = {index: editingIndex, columnId: session.columnId}
    if (!virtualised) return
    if (!renderedIndexes.includes(editingIndex)) {
      const item = items[editingIndex]
      const field = columnViews.find(view => view.id === session.columnId)?.field
      if (item?.kind === 'row' && field) finishEdit(session.rowKey, item.row, field, {commit: true, value: draftRef.current}, 'leave')
      return
    }
    const range = virtual.virtualizer.range
    if (range && (editingIndex < range.startIndex || editingIndex > range.endIndex)) flushRef.current?.()
  })

  const edit: GridEditing<Row> | undefined = editingOn
    ? {
        activeColumn: focusColumn,
        session,
        saves,
        flushRef,
        draftRef,
        onCellFocus: (rowKey, columnId) => {
          setActiveKey(rowKey)
          setActiveColumn(columnId)
        },
        start: startEdit,
        toggle: toggleBoolean,
        finish: finishEdit,
      }
    : undefined

  const ctx: RowContext<Row> = {model, props, format, scroll, edit}

  /** The keys of a focused cell: open the editor, flip a boolean, move between columns. */
  const onCellKeyDown = (event: KeyboardEvent<HTMLDivElement>, rowKey: string, rowId: string, row: Row, columnId: string) => {
    const field = fieldOf(columnId)
    if (!field) return
    const pending = saves[cellId(rowKey, columnId)]?.status === 'pending'
    const editable = isCellEditable(field, row, true) && !pending
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      const column = adjacentColumn(columnViews, columnId, event.key === 'ArrowRight' ? 1 : -1)
      if (column !== null) focusItem(indexByKey.get(rowKey) ?? -1, column)
    } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      if (!props.onRowOpen) return
      event.preventDefault()
      props.onRowOpen(row)
    } else if (event.key === 'Enter' || event.key === 'F2') {
      if (editable && editorKindOf(field) !== 'toggle') {
        event.preventDefault()
        startEdit(rowKey, columnId)
      } else if (event.key === 'Enter' && props.onRowOpen && !pending) {
        event.preventDefault()
        props.onRowOpen(row)
      } else if (event.key === 'Enter' && props.rowHref && !pending && followRowLink((event.target as HTMLElement).closest('tr'))) {
        event.preventDefault()
      }
    } else if (event.key === 'Escape') {
      if (saves[cellId(rowKey, columnId)]) cellEditing.revert(rowKey, columnId)
    } else if (event.key === ' ') {
      if (editable && editorKindOf(field) === 'toggle') {
        event.preventDefault()
        toggleBoolean(rowKey, row, field)
      } else if (model.selectable) {
        event.preventDefault()
        model.toggleRow(rowId, event.shiftKey)
      }
    } else if (editable && acceptsTypedStart(field) && isPrintableKey(event)) {
      event.preventDefault()
      startEdit(rowKey, columnId, event.key)
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement
    const cell = editingOn && target.tagName === 'TD' && target.dataset.column !== undefined ? target : null
    const rowElement = cell ? cell.parentElement : target
    if (!rowElement || rowElement.tagName !== 'TR' || rowElement.dataset.key === undefined) return
    const index = indexByKey.get(rowElement.dataset.key) ?? -1
    const item = items[index]
    if (!item) return

    if ((event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) && item.kind === 'row' && contextMenuActions(props, item.row).length > 0) {
      // The keyboard opens the menu of the row under the focus, at the focus.
      event.preventDefault()
      const anchor = target.getBoundingClientRect()
      rowElement.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true, clientX: anchor.left, clientY: anchor.bottom}))
      return
    }
    if (isNavigationKey(event.key)) {
      event.preventDefault()
      focusItem(focusableIndex(items, index, nextIndex(event.key, index, items.length)), editingOn ? focusColumn : undefined)
      return
    }
    if (item.kind === 'hint') return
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
    if (cell) {
      onCellKeyDown(event, item.key, item.id, item.row, cell.dataset.column ?? '')
      return
    }
    if (event.key === 'Enter' && props.onRowOpen) {
      event.preventDefault()
      props.onRowOpen(item.row)
    } else if (event.key === 'Enter' && props.rowHref && followRowLink(rowElement)) {
      event.preventDefault()
    } else if (event.key === ' ' && model.selectable) {
      event.preventDefault()
      model.toggleRow(item.id, event.shiftKey)
    }
  }

  const name = tableName(props, labels)
  const hasFooter = model.showFooter && showRows
  const rowCountForAria = items.length + 1 + (hasFooter ? 1 : 0)

  return (
    <div className={cn('relative overflow-hidden rounded-card border bg-card', className)} {...dataAttributes(props)} data-slot="data-table">
      {/* Outside the scroll area, so it stays under the header row while the rows scroll. */}
      <LoadingLine active={loading && showRows} className="top-row-head" />
      <span ref={sumProbeRef} aria-hidden data-slot="sum-probe" className="pointer-events-none invisible absolute top-0 left-0 font-medium whitespace-nowrap tabular-nums" />
      {/* `relative`: the visually hidden texts of cells are positioned against the scroll area and scroll with the rows.
          A group, not a region: a table inside a section of the same name would repeat that section's landmark. */}
      <div
        ref={scrollRef}
        role="group"
        {...name}
        aria-busy={loading || undefined}
        tabIndex={scroll.scrolls ? 0 : undefined}
        style={{maxHeight}}
        className="relative scroll-pb-row scroll-pt-row-head overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        onScroll={scroll.measure}
        onKeyDown={onKeyDown}
      >
        <table
          role={editingOn ? 'grid' : undefined}
          {...name}
          aria-rowcount={rowCountForAria}
          aria-colcount={columnViews.filter(view => view.kind !== 'filler').length}
          className="body table-fixed border-separate border-spacing-0"
          style={{width: model.totalSize, minWidth: '100%'}}
        >
          <colgroup>
            {columnViews.map(view => (
              <col key={view.id} style={view.kind === 'filler' ? undefined : {width: view.size}} />
            ))}
          </colgroup>
          <thead>
            <tr aria-rowindex={1}>
              {columnViews.map(view => (
                <HeaderCell key={view.id} view={view} model={model} scroll={scroll} />
              ))}
            </tr>
          </thead>
          <tbody className={cn(loading && !noRows && 'cursor-progress')} aria-hidden={showSkeleton || undefined}>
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
                const gap = virtualised ? virtual.gapBefore.get(index) : undefined
                // One fragment per item whether a gap stands before it or not: the row is not mounted again when the gap goes.
                return (
                  <Fragment key={item.key}>
                    {gap !== undefined && <SpacerRow key="gap" height={gap} span={columnViews.length} />}
                    {item.kind === 'group' ? (
                      <GroupRow key="row" item={item} {...shared} />
                    ) : item.kind === 'hint' ? (
                      <HintRow key="row" item={item} index={index} measureRef={shared.measureRef} ctx={ctx} />
                    ) : (
                      <DataRow key="row" item={item} {...shared} />
                    )}
                  </Fragment>
                )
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

/** Counts the font loads of the document, so a measurement of text can run again when a web font arrives. */
function useFontEpoch(): number {
  const [epoch, setEpoch] = useState(0)
  useEffect(() => {
    const fonts = typeof document === 'undefined' ? undefined : document.fonts
    if (fonts === undefined) return
    let live = true
    const bump = () => {
      if (live) setEpoch(value => value + 1)
    }
    void fonts.ready.then(bump)
    fonts.addEventListener('loadingdone', bump)
    return () => {
      live = false
      fonts.removeEventListener('loadingdone', bump)
    }
  }, [])
  return epoch
}
