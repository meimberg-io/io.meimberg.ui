'use client'

// A body cell of a table with editing in the cell: a grid cell with its own
// focus stop, the editor when it is open, and the marks of a value that is
// being saved or was rejected.

import {useId, type MutableRefObject} from 'react'
import {cn} from '../../lib/cn'
import {getFieldValue, type FieldDefinition} from '../../lib/fields'
import {EditIcon} from '../../particles/icons'
import {Spinner} from '../../particles/Spinner'
import {cellId, editorKindOf, isCellEditable} from './cell-edit'
import {CellEditor, type EditMove, type EditResult} from './CellEditor'
import {FieldCell} from './cells'
import type {RowItem} from './list-model'
import {bodyCellClass, pinStyle, wrapLinesOfView} from './table-styles'
import type {RowContext} from './BodyRows'
import type {EditSession, SaveState} from './use-cell-editing'
import type {ColumnView} from './use-data-table'

export interface GridEditing<Row extends object> {
  /** The column that holds the cell focus stop. */
  activeColumn: string
  session: EditSession | null
  saves: Record<string, SaveState>
  flushRef: MutableRefObject<(() => void) | null>
  draftRef: MutableRefObject<unknown>
  onCellFocus: (rowKey: string, columnId: string) => void
  start: (rowKey: string, columnId: string, startText?: string) => void
  toggle: (rowKey: string, row: Row, field: FieldDefinition<Row>) => void
  finish: (rowKey: string, row: Row, field: FieldDefinition<Row>, result: EditResult, move: EditMove) => void
}

const CELL_FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
const AFFORDANCE = 'pointer-events-none absolute top-1/2 size-3 -translate-y-1/2'

interface GridCellProps<Row extends object> {
  view: ColumnView<Row>
  field: FieldDefinition<Row>
  item: RowItem<Row>
  /** The row holds the focus stop of the body. */
  rowActive: boolean
  ctx: RowContext<Row>
  edit: GridEditing<Row>
}

export function GridCell<Row extends object>({view, field, item, rowActive, ctx, edit}: GridCellProps<Row>) {
  const {labels} = ctx.model
  const id = cellId(item.key, view.id)
  const errorId = `${useId()}-error`
  const save = edit.saves[id]
  const pending = save?.status === 'pending'
  const failed = save?.status === 'error'
  const editable = !pending && isCellEditable(field, item.row, true)
  const open = edit.session?.rowKey === item.key && edit.session.columnId === view.id
  const stored = getFieldValue(field, item.row)
  const shown = save ? save.value : stored
  const toggles = editorKindOf(field) === 'toggle'
  const side = view.numeric ? 'left-1' : 'right-1'
  const message = failed ? `${labels.saveFailed}: ${save.message ?? ''}` : undefined
  const onOpen = ctx.props.onRowOpen ? () => ctx.props.onRowOpen?.(item.row) : undefined

  return (
    <td
      role="gridcell"
      data-column={view.id}
      tabIndex={rowActive && edit.activeColumn === view.id ? 0 : -1}
      aria-invalid={failed || undefined}
      aria-busy={pending || undefined}
      aria-describedby={failed ? errorId : undefined}
      data-editable={editable || undefined}
      data-emphasis={field.emphasis || undefined}
      title={message}
      style={pinStyle(view)}
      className={cn(
        bodyCellClass(view, ctx.scroll),
        'group/cell relative',
        CELL_FOCUS,
        open && 'overflow-visible',
        editable && !failed && 'hover:inset-ring-1 hover:inset-ring-border',
        editable && toggles && 'cursor-pointer',
        failed && 'inset-ring-1 inset-ring-destructive',
      )}
      onFocus={() => edit.onCellFocus(item.key, view.id)}
      onDoubleClick={() => {
        if (editable && !toggles) edit.start(item.key, view.id)
      }}
      onClick={() => {
        if (editable && toggles) edit.toggle(item.key, item.row, field)
      }}
    >
      {open ? (
        <CellEditor
          field={field}
          row={item.row}
          initial={shown}
          startText={edit.session?.startText}
          labels={labels}
          durationDisplay={ctx.props.durationDisplay}
          custom={ctx.props.editors?.[field.id]}
          flushRef={edit.flushRef}
          draftRef={edit.draftRef}
          onFinish={(result, move) => edit.finish(item.key, item.row, field, result, move)}
        />
      ) : (
        <>
          <FieldCell
            field={field}
            row={item.row}
            value={shown}
            format={ctx.format}
            override={ctx.props.cells?.[field.id]}
            onOpen={onOpen}
            href={ctx.props.rowHref?.(item.row)}
            linkComponent={ctx.props.linkComponent}
            tabbable={false}
            lines={wrapLinesOfView(view)}
          />
          {pending && (
            <>
              <Spinner className={cn(AFFORDANCE, side, 'text-muted-foreground')} />
              <span className="sr-only">{labels.saving}</span>
            </>
          )}
          {failed && (
            <span id={errorId} className="sr-only">
              {message}
            </span>
          )}
          {editable && !toggles && (
            <EditIcon aria-hidden className={cn(AFFORDANCE, side, 'text-muted-foreground opacity-0 group-hover/cell:opacity-100 group-focus-visible/cell:opacity-100')} />
          )}
        </>
      )}
    </td>
  )
}
