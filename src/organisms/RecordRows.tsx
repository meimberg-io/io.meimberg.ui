'use client'

// RecordRows — rows that belong to the record itself, e.g. the positions of an
// order (R-20), as an editable table bound to the array field `name` of the
// surrounding `Form`: add, edit in the cell, delete after a question, sums in
// the footer from the fields' aggregates.
//
// The rows save as their record saves (R-17). Explicit: every change lands in
// the form and goes with the record. Per field: each change goes to
// `commitRow` at once; a changed cell is checked against the schema first, by
// its dotted name (`positions.2.amount`), and saved only when it holds. Without
// `saveRow` a per-field form shows the rows read only.
//
// Errors of a row, from the schema or the server, mark their cell and stand
// below the table with the row's name, so a message says which row it means.
//
// A table that numbers or moves its rows shows them in their own order: its
// columns do not sort.

import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode} from 'react'
import {useFormState, useWatch} from 'react-hook-form'
import {Button} from '../atoms/Button'
import {recordFormShared, registerFormLabel, useResolvedRecordForm} from '../hooks/form-context'
import {useLabels} from '../i18n/context'
import {fillLabel} from '../internal/collection/labels'
import {rowItemKey} from '../internal/data-table/list-model'
import type {Action, RowActions} from '../lib/actions'
import type {FieldDefinition} from '../lib/fields'
import type {RecordRowsLabels, RecordRowsProps} from '../lib/record-components'
import {FieldValue} from '../molecules/FieldValue'
import {ArrowDown, ArrowUp, Plus, Trash2} from '../particles/icons'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog'
import {DataTable, type DataTableCellCommitContext, type DataTableCellContext} from './DataTable'

export type {RecordRowsLabels, RecordRowsProps} from '../lib/record-components'

export const DEFAULT_RECORD_ROWS_LABELS: RecordRowsLabels = {
  add: 'Add row',
  delete: 'Delete row',
  empty: 'No rows yet',
  deleteTitle: 'Delete this row?',
  deleteDescription: 'The row is removed from the list.',
  deleteConfirm: 'Delete',
  deleteCancel: 'Cancel',
  row: 'Row {position}',
  position: 'No.',
  moveUp: 'Move up',
  moveDown: 'Move down',
  rowCount: '{count} rows',
  rowCountOne: '{count} row',
}

const NO_ROWS: never[] = []

/** Id of the position column of `numbered`; no field of the rows can be a column under it. */
const POSITION_COLUMN = '#position'

/** The node of react-hook-form's errors at a dotted name. */
function errorNodeAt(errors: unknown, name: string): unknown {
  let node = errors
  for (const segment of name.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined
    node = (node as Record<string, unknown>)[segment]
  }
  return node
}

function messageOf(node: unknown): string | undefined {
  if (typeof node !== 'object' || node === null) return undefined
  const message = (node as {message?: unknown}).message
  if (typeof message === 'string' && message !== '') return message
  const root = (node as {root?: {message?: unknown}}).root
  return typeof root?.message === 'string' && root.message !== '' ? root.message : undefined
}

/** The id a row carries itself, if any. */
function ownIdOf(row: object): string | undefined {
  const id = (row as {id?: unknown}).id
  return typeof id === 'string' || typeof id === 'number' ? String(id) : undefined
}

interface RowError {
  index: number
  field: string
  message: string
}

/** The messages at the fields of the rows, by row and in the order of the fields. */
function rowErrorsOf<Child>(node: unknown, fields: readonly FieldDefinition<Child>[]): RowError[] {
  if (typeof node !== 'object' || node === null) return []
  const list: RowError[] = []
  for (const [key, entry] of Object.entries(node)) {
    if (!/^\d+$/.test(key) || typeof entry !== 'object' || entry === null) continue
    for (const field of fields) {
      const message = messageOf((entry as Record<string, unknown>)[field.id])
      if (message !== undefined) list.push({index: Number(key), field: field.id, message})
    }
  }
  return list.sort((a, b) => a.index - b.index)
}

export function RecordRows<Child extends object>({
  name,
  fields,
  createRow,
  deletable,
  getRowId,
  columns,
  pinned,
  rowActions,
  rowLabel,
  numbered = false,
  reorderable = false,
  empty,
  'aria-label': ariaLabel,
  labels,
}: RecordRowsProps<Child>) {
  const form = useResolvedRecordForm(undefined, 'RecordRows')
  const l = useLabels('recordRows', DEFAULT_RECORD_ROWS_LABELS, labels)
  const {methods} = form
  const watched = useWatch({control: methods.control, name})
  const rows = useMemo<Child[]>(() => (Array.isArray(watched) ? (watched as Child[]) : NO_ROWS), [watched])
  const {errors} = useFormState({control: methods.control, name})
  const [pendingDelete, setPendingDelete] = useState<{index: number; row: Child} | null>(null)

  const fieldMode = form.saveMode === 'field'
  const commitRow = form.commitRow
  const writable = (!fieldMode || commitRow !== null) && !form.isLocked(name)
  const indexOf = useMemo(() => new Map(rows.map((row, index) => [row, index] as const)), [rows])
  const currentRows = useCallback(() => {
    const value = methods.getValues(name) as unknown
    return Array.isArray(value) ? (value as Child[]) : []
  }, [methods, name])

  const nameOfRow = useCallback(
    (row: Child | undefined, index: number) => (row !== undefined && rowLabel ? rowLabel(row, index) : fillLabel(l.row, {position: index + 1})),
    [rowLabel, l.row],
  )

  // The error overview names a cell "{row} · {column}", e.g. "Row 2 · Price" for `positions.1.price`.
  useEffect(
    () =>
      registerFormLabel({methods}, name, path => {
        const [index, column] = path.slice(name.length + 1).split('.')
        const position = Number(index)
        if (path === name || !Number.isInteger(position)) return undefined
        const row = currentRows()[position]
        const columnLabel = fields.find(field => field.id === column)?.label
        return columnLabel === undefined ? nameOfRow(row, position) : `${nameOfRow(row, position)} · ${columnLabel}`
      }),
    [methods, name, fields, currentRows, nameOfRow],
  )

  const node = errorNodeAt(errors, name)
  const rowsMessage = messageOf(node)
  const rowErrors = rowErrorsOf(node, fields)
  const errorOfCell = new Map(rowErrors.map(error => [`${error.index}.${error.field}`, error.message]))

  const ownOrder = numbered || reorderable
  const tableFields = useMemo<FieldDefinition<Child>[]>(() => {
    const own = ownOrder ? fields.map(field => ({...field, sortable: false})) : [...fields]
    if (!numbered) return own
    const position: FieldDefinition<Child> = {
      id: POSITION_COLUMN,
      label: l.position,
      type: 'number',
      decimals: 0,
      sortable: false,
      width: 64,
      value: row => (indexOf.get(row) ?? -1) + 1,
    }
    return [position, ...own]
  }, [fields, ownOrder, numbered, l.position, indexOf])
  const tableColumns = numbered && columns !== undefined ? [POSITION_COLUMN, ...columns] : columns
  const tablePinned = numbered && pinned !== undefined && pinned.length > 0 ? [POSITION_COLUMN, ...pinned] : pinned
  const rowIdAt = useCallback(
    (row: Child, index: number) => (getRowId ? getRowId(row, index) : (ownIdOf(row) ?? String(index))),
    [getRowId],
  )
  const tableRowId = useCallback((row: Child) => rowIdAt(row, indexOf.get(row) ?? -1), [indexOf, rowIdAt])

  const commitCell = async ({row, field, value}: DataTableCellCommitContext<Child>) => {
    const index = indexOf.get(row)
    if (index === undefined) return
    const current = currentRows()
    const changed = {...current[index], [field.id]: value} as Child
    form.setFieldValue(
      name,
      current.map((entry, position) => (position === index ? changed : entry)),
    )
    if (!fieldMode || commitRow === null) return
    if (!(await methods.trigger(`${name}.${index}.${field.id}` as never))) return
    await commitRow({action: 'update', name, index, row: changed as Record<string, unknown>, field: field.id, value})
  }

  const add = async () => {
    if (createRow === undefined) return
    const row = createRow()
    const next = [...currentRows(), row]
    form.setFieldValue(name, next)
    if (fieldMode && commitRow !== null) await commitRow({action: 'create', name, index: next.length - 1, row: row as Record<string, unknown>})
  }

  const remove = async (index: number, row: Child) => {
    const current = currentRows()
    // The rows after it move up; errors kept by position would point at the wrong rows.
    methods.clearErrors(name as never)
    form.setFieldValue(
      name,
      current.filter((_, position) => position !== index),
    )
    if (fieldMode && commitRow !== null) await commitRow({action: 'delete', name, index, row: row as Record<string, unknown>})
  }

  const canMove = writable && reorderable

  const move = async (from: number, to: number) => {
    const current = currentRows()
    const row = current[from]
    if (row === undefined || to < 0 || to >= current.length || to === from) return
    const next = current.filter((_, position) => position !== from)
    next.splice(to, 0, row)
    // Errors kept by position would point at the wrong rows once the rows change places.
    methods.clearErrors(name as never)
    form.setFieldValue(name, next)
    if (fieldMode && commitRow !== null) await commitRow({action: 'move', name, from, index: to, row: row as Record<string, unknown>})
  }

  // After a move by key the focus goes with the row, to the cell it was on.
  const containerRef = useRef<HTMLDivElement | null>(null)
  const pendingFocus = useRef<{key: string; column: string | undefined} | null>(null)
  useLayoutEffect(() => {
    const target = pendingFocus.current
    if (target === null || containerRef.current === null) return
    const rowElement = Array.from(containerRef.current.querySelectorAll<HTMLElement>('tr[data-key]')).find(element => element.dataset.key === target.key)
    if (rowElement === undefined) return
    pendingFocus.current = null
    const cell = Array.from(rowElement.children).find(child => child instanceof HTMLElement && child.dataset.column === target.column)
    ;((cell as HTMLElement | undefined) ?? rowElement).focus()
  })

  // The form focuses a field inside the rows by its dotted name (`positions.1.price`): it reveals the name, then
  // focuses this wrapper, which hands the focus on to the cell, else to the row. The cards of a narrow screen keep it.
  const focusTarget = useRef<{index: number; column: string | undefined} | null>(null)
  const {registerReveal} = form
  useEffect(
    () =>
      registerReveal(target => {
        const [index, column] = target.startsWith(`${name}.`) ? target.slice(name.length + 1).split('.') : []
        const position = Number(index)
        focusTarget.current = index !== undefined && Number.isInteger(position) ? {index: position, column} : null
      }),
    [registerReveal, name],
  )
  const handFocusOn = (event: FocusEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return
    const target = focusTarget.current
    focusTarget.current = null
    const row = target === null ? undefined : currentRows()[target.index]
    if (target === null || row === undefined) return
    const key = rowItemKey(rowIdAt(row, target.index))
    const rowElement = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('tr[data-key]')).find(element => element.dataset.key === key)
    if (rowElement === undefined) return
    const cell = Array.from(rowElement.children).find(child => child instanceof HTMLElement && child.dataset.column === target.column)
    ;((cell as HTMLElement | undefined) ?? rowElement).focus()
  }

  const moveByKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!canMove || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    const target = event.target as HTMLElement
    // In a cell editor the keys belong to the editor, e.g. Alt+ArrowDown opens a select.
    if (target.tagName !== 'TR' && target.tagName !== 'TD') return
    const key = target.closest<HTMLElement>('tr[data-key]')?.dataset.key
    const current = currentRows()
    const from = current.findIndex((row, index) => rowItemKey(rowIdAt(row, index)) === key)
    if (from < 0) return
    event.preventDefault()
    event.stopPropagation()
    const to = from + (event.key === 'ArrowUp' ? -1 : 1)
    if (to < 0 || to >= current.length) return
    pendingFocus.current = {key: rowItemKey(rowIdAt(current[from]!, to)), column: target.tagName === 'TD' ? target.dataset.column : undefined}
    void move(from, to)
  }

  const canDelete = (row: Child) =>
    writable && (typeof deletable === 'function' ? deletable(row) : (deletable ?? createRow !== undefined))

  const offersDelete = writable && (deletable === undefined ? createRow !== undefined : deletable !== false)
  const tableRowActions =
    rowActions !== undefined || offersDelete || canMove
      ? (row: Child): RowActions => {
          const index = indexOf.get(row) ?? -1
          const own = rowActions?.(row, index) ?? []
          const moves: Action[] = canMove
            ? [
                {id: 'move-up', label: l.moveUp, icon: ArrowUp, shortcut: 'alt+arrowup', disabled: index <= 0, run: () => move(index, index - 1)},
                {id: 'move-down', label: l.moveDown, icon: ArrowDown, shortcut: 'alt+arrowdown', disabled: index >= rows.length - 1, run: () => move(index, index + 1)},
              ]
            : []
          const deleteAction: Action = {
            id: 'delete',
            label: l.delete,
            icon: Trash2,
            tone: 'destructive',
            run: () => setPendingDelete({index, row}),
          }
          return {menu: canDelete(row) ? [...own, ...moves, deleteAction] : [...own, ...moves]}
        }
      : undefined

  const cells: Record<string, (context: DataTableCellContext<Child>) => ReactNode> = {}
  for (const field of fields) {
    cells[field.id] = ({row, value}) => (
      <RowCell field={field} row={row} value={value} message={errorOfCell.get(`${indexOf.get(row) ?? -1}.${field.id}`)} />
    )
  }

  const register = useCallback(
    (element: HTMLDivElement | null) => {
      containerRef.current = element
      const elements = recordFormShared(form).elements
      if (element === null) elements.delete(name)
      else elements.set(name, element)
    },
    [form, name],
  )

  const tableLabels = useMemo(() => ({rowCount: l.rowCount, rowCountOne: l.rowCountOne}), [l.rowCount, l.rowCountOne])

  return (
    <div ref={register} tabIndex={-1} data-slot="record-rows" className="flex min-w-0 flex-col gap-2 outline-none" onKeyDownCapture={moveByKey} onFocus={handFocusOn}>
      <DataTable<Child>
        aria-label={ariaLabel}
        fields={tableFields}
        rows={rows}
        getRowId={tableRowId}
        columns={tableColumns}
        pinned={tablePinned}
        rowActions={tableRowActions}
        onCellCommit={writable ? commitCell : undefined}
        cells={cells}
        empty={empty ?? <p className="body-sm px-4 py-6 text-center text-muted-foreground">{l.empty}</p>}
        labels={tableLabels}
      />
      {(rowsMessage !== undefined || rowErrors.length > 0) && (
        <ul data-slot="row-errors" className="caption flex flex-col gap-0.5 text-destructive-text">
          {rowsMessage !== undefined && <li>{rowsMessage}</li>}
          {rowErrors.map(error => (
            <li key={`${error.index}.${error.field}`}>
              {nameOfRow(rows[error.index], error.index)} · {fields.find(field => field.id === error.field)?.label}: {error.message}
            </li>
          ))}
        </ul>
      )}
      {writable && createRow !== undefined && (
        <div>
          <Button type="button" variant="ghost" size="sm" icon={Plus} onClick={() => void add()}>
            {l.add}
          </Button>
        </div>
      )}
      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={open => {
          if (!open) setPendingDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{l.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>{l.deleteDescription}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{l.deleteCancel}</AlertDialogCancel>
            <AlertDialogAction
              tone="destructive"
              onClick={() => {
                if (pendingDelete !== null) void remove(pendingDelete.index, pendingDelete.row)
                setPendingDelete(null)
              }}
            >
              {l.deleteConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** A cell's value; with an error in the error colour, underlined, and the message as its description. */
function RowCell<Child>({field, row, value, message}: {field: FieldDefinition<Child>; row: Child; value: unknown; message: string | undefined}) {
  if (message === undefined) return <FieldValue field={field} row={row} value={value} align />
  return (
    <span data-invalid="" title={message} className="block text-destructive-text underline decoration-destructive decoration-dotted underline-offset-4">
      <FieldValue field={field} row={row} value={value} align />
      <span className="sr-only">{message}</span>
    </span>
  )
}
