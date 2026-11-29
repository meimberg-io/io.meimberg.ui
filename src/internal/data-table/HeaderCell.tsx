'use client'

import {useId, useState, type ReactElement} from 'react'
import {cn} from '../../lib/cn'
import type {FieldDefinition} from '../../lib/fields'
import {ArrowDown, ArrowUp} from '../../particles/icons'
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from '../../ui/tooltip'
import {fillLabel} from './labels'
import {ResizeHandle} from './ResizeHandle'
import {SelectCheckbox} from './SelectCheckbox'
import {cellPaddingClass, edgeClass, emphasisClass, pinStyle} from './table-styles'
import type {ColumnView, DataTableModel} from './use-data-table'

interface HeaderCellProps<Row extends object> {
  view: ColumnView<Row>
  model: DataTableModel<Row>
  scroll: {atStart: boolean; atEnd: boolean}
}

const ARIA_SORT = {asc: 'ascending', desc: 'descending'} as const

/** What the header shows: the short label when the field has one; assistive technology always reads the full label. */
function HeaderLabel<Row>({field}: {field: FieldDefinition<Row> | undefined}) {
  if (field === undefined) return null
  if (field.shortLabel === undefined || field.shortLabel === field.label) return <span className="truncate">{field.label}</span>
  return (
    <>
      <span aria-hidden className="truncate">
        {field.shortLabel}
      </span>
      <span className="sr-only">{field.label}</span>
    </>
  )
}

interface HeaderTooltipProps<Row> {
  field: FieldDefinition<Row>
  /** What a click on the header does next, for a sortable column. */
  hint?: string
  numeric: boolean
  children: ReactElement
}

/**
 * Full label and description of a field whose header shows a short label or has more to say. It opens on hover and
 * on focus, and with `toggles` also on a click or a tap, which a touch screen has instead of hover.
 */
function HeaderTooltip<Row>({field, hint, numeric, toggles = false, children}: HeaderTooltipProps<Row> & {toggles?: boolean}) {
  const [open, setOpen] = useState(false)
  return (
    <TooltipProvider>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild onClick={toggles ? () => setOpen(current => !current) : undefined}>
          {children}
        </TooltipTrigger>
        <TooltipContent side="bottom" align={numeric ? 'end' : 'start'} className="flex max-w-xs flex-col gap-1 whitespace-normal text-left font-normal">
          <span className="font-medium">{field.label}</span>
          {field.description && <span className="text-muted-foreground">{field.description}</span>}
          {hint && <span className="caption text-muted-foreground">{hint}</span>}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export function HeaderCell<Row extends object>({view, model, scroll}: HeaderCellProps<Row>) {
  const {labels} = model
  const descriptionId = useId()
  const sorted = view.sortDirection
  const nextTitle = sorted === false ? labels.sortAscending : sorted === 'asc' ? labels.sortDescending : labels.sortClear
  const {field} = view
  const description = view.kind === 'field' ? field?.description : undefined
  const explained = field !== undefined && view.kind === 'field' && (description !== undefined || (field.shortLabel !== undefined && field.shortLabel !== field.label))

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
        title={explained ? undefined : nextTitle}
        className="inline-flex min-w-0 max-w-full cursor-pointer items-center rounded-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={event => model.toggleSort(view.id, event.shiftKey)}
      >
        {/*
          The arrow stands outside the label, in the padding of the cell beside it: the label keeps its width sorted
          and unsorted. After a text label, before a number's.
        */}
        <span data-slot="header-label" className="relative inline-flex min-w-0 max-w-full">
          <HeaderLabel field={field} />
          <span
            aria-hidden
            data-slot="sort-indicator"
            className={cn(
              'pointer-events-none absolute top-1/2 inline-flex -translate-y-1/2 items-center text-foreground',
              view.numeric ? 'right-full mr-px' : 'left-full ml-px',
              sorted === false && 'hover-reveal',
            )}
          >
            {sorted === 'desc' ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />}
            {sorted !== false && model.sort.length > 1 && (
              <span className={cn('absolute -top-1.5 text-[0.5625rem] leading-none tabular-nums', view.numeric ? '-left-1.5' : '-right-1.5')}>{view.sortIndex + 1}</span>
            )}
          </span>
        </span>
      </button>
    )
  } else if (explained) {
    // Something to show beyond the label: the label is a control, so the keyboard and a tap reach the tooltip.
    content = (
      <button
        type="button"
        data-slot="header-explained"
        className="inline-flex min-w-0 max-w-full cursor-help items-center rounded-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <HeaderLabel field={field} />
      </button>
    )
  } else {
    content = (
      <span className="inline-flex min-w-0 max-w-full">
        <HeaderLabel field={field} />
      </span>
    )
  }
  if (explained) {
    content = (
      <HeaderTooltip field={field} hint={view.sortable ? nextTitle : undefined} numeric={view.numeric} toggles={!view.sortable}>
        {content}
      </HeaderTooltip>
    )
  }

  return (
    <th
      scope="col"
      aria-sort={view.sortable ? (sorted === false ? 'none' : ARIA_SORT[sorted]) : undefined}
      aria-describedby={description ? descriptionId : undefined}
      style={pinStyle(view)}
      data-column={view.id}
      data-emphasis={(view.kind === 'field' && view.field?.emphasis) || undefined}
      className={cn(
        'group sticky top-0 h-row-head border-b bg-card align-middle font-medium text-muted-foreground',
        view.numeric ? 'text-right' : 'text-left',
        cellPaddingClass(view),
        view.kind === 'select' && 'cursor-pointer',
        view.pin ? 'z-30' : 'z-20',
        edgeClass(view, scroll),
        emphasisClass(view),
      )}
      // The whole cell of the select column toggles; a click on the checkbox itself does not reach it.
      onClick={view.kind === 'select' ? () => model.toggleAll() : undefined}
    >
      <div className={cn('flex min-w-0 items-center', view.numeric && 'justify-end', view.kind === 'select' && 'justify-center')}>{content}</div>
      {description && (
        // Hidden: it describes the header through `aria-describedby` without becoming part of its name.
        <span id={descriptionId} hidden>
          {description}
        </span>
      )}
      {model.resizable && view.kind === 'field' && (
        <ResizeHandle
          label={fillLabel(labels.resizeColumn, {field: view.field?.label ?? view.id})}
          size={view.size}
          minSize={view.minSize}
          maxSize={view.maxSize}
          onResize={size => model.resize(view.id, size)}
          onDrag={size => model.previewResize(view.id, size)}
          onDragEnd={model.commitResize}
        />
      )}
    </th>
  )
}
