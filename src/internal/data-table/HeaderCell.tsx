'use client'

import {cn} from '../../lib/cn'
import {ArrowDown, ArrowUp} from '../../particles/icons'
import {fillLabel} from './labels'
import {ResizeHandle} from './ResizeHandle'
import {SelectCheckbox} from './SelectCheckbox'
import {edgeClass, pinStyle} from './table-styles'
import type {ColumnView, DataTableModel} from './use-data-table'

interface HeaderCellProps<Row extends object> {
  view: ColumnView<Row>
  model: DataTableModel<Row>
  scroll: {atStart: boolean; atEnd: boolean}
}

const ARIA_SORT = {asc: 'ascending', desc: 'descending'} as const

export function HeaderCell<Row extends object>({view, model, scroll}: HeaderCellProps<Row>) {
  const {labels} = model
  const sorted = view.sortDirection
  const nextTitle = sorted === false ? labels.sortAscending : sorted === 'asc' ? labels.sortDescending : labels.sortClear

  if (view.kind === 'filler') return <th aria-hidden className="sticky top-0 z-20 h-row-head border-b bg-card" />

  let content
  if (view.kind === 'select') {
    content = <SelectCheckbox state={model.allState} label={labels.selectAll} onToggle={() => model.toggleAll()} />
  } else if (view.kind === 'actions') {
    content = <span className="sr-only">{labels.actionsColumn}</span>
  } else if (view.sortable) {
    content = (
      <button
        type="button"
        title={nextTitle}
        className={cn(
          'inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1 rounded-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          view.numeric && 'flex-row-reverse',
        )}
        onClick={event => model.toggleSort(view.id, event.shiftKey)}
      >
        <span className="truncate">{view.field?.label}</span>
        {sorted !== false ? (
          <span className="inline-flex shrink-0 items-center text-foreground">
            {sorted === 'asc' ? <ArrowUp aria-hidden className="size-3.5" /> : <ArrowDown aria-hidden className="size-3.5" />}
            {model.sort.length > 1 && (
              <span aria-hidden className="caption tabular-nums">
                {view.sortIndex + 1}
              </span>
            )}
          </span>
        ) : (
          <ArrowUp aria-hidden className="hover-reveal size-3.5 shrink-0" />
        )}
      </button>
    )
  } else {
    content = <span className="truncate">{view.field?.label}</span>
  }

  return (
    <th
      scope="col"
      aria-sort={view.sortable ? (sorted === false ? 'none' : ARIA_SORT[sorted]) : undefined}
      style={pinStyle(view)}
      data-column={view.id}
      className={cn(
        'group sticky top-0 h-row-head border-b bg-card px-cell-x align-middle font-medium text-muted-foreground',
        view.numeric ? 'text-right' : 'text-left',
        view.pin ? 'z-30' : 'z-20',
        edgeClass(view, scroll),
      )}
    >
      <div className={cn('flex min-w-0 items-center', view.numeric && 'justify-end')}>{content}</div>
      {model.resizable && view.kind === 'field' && (
        <ResizeHandle
          label={fillLabel(labels.resizeColumn, {field: view.field?.label ?? view.id})}
          size={view.size}
          minSize={view.minSize}
          maxSize={view.maxSize}
          onResize={size => model.resize(view.id, size)}
        />
      )}
    </th>
  )
}
