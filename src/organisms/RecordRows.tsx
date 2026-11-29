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

import {useCallback, useEffect, useMemo, useState, type ReactNode} from 'react'
import {useFormState, useWatch} from 'react-hook-form'
import {Button} from '../atoms/Button'
import {recordFormShared, registerFormLabel, useResolvedRecordForm} from '../hooks/form-context'
import {useLabels} from '../i18n/context'
import {fillLabel} from '../internal/collection/labels'
import type {Action, RowActions} from '../lib/actions'
import type {FieldDefinition} from '../lib/fields'
import type {RecordRowsLabels, RecordRowsProps} from '../lib/record-components'
import {FieldValue} from '../molecules/FieldValue'
import {Plus, Trash2} from '../particles/icons'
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
}

const NO_ROWS: never[] = []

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

  const tableFields = useMemo(() => [...fields], [fields])
  const tableRowId = useCallback(
    (row: Child) => {
      const index = indexOf.get(row) ?? -1
      return getRowId ? getRowId(row, index) : (ownIdOf(row) ?? String(index))
    },
    [indexOf, getRowId],
  )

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

  const canDelete = (row: Child) =>
    writable && (typeof deletable === 'function' ? deletable(row) : (deletable ?? createRow !== undefined))

  const offersDelete = writable && (deletable === undefined ? createRow !== undefined : deletable !== false)
  const tableRowActions =
    rowActions !== undefined || offersDelete
      ? (row: Child): RowActions => {
          const index = indexOf.get(row) ?? -1
          const own = rowActions?.(row, index) ?? []
          const deleteAction: Action = {
            id: 'delete',
            label: l.delete,
            icon: Trash2,
            tone: 'destructive',
            run: () => setPendingDelete({index, row}),
          }
          return {menu: canDelete(row) ? [...own, deleteAction] : own}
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
      const elements = recordFormShared(form).elements
      if (element === null) elements.delete(name)
      else elements.set(name, element)
    },
    [form, name],
  )

  return (
    <div ref={register} tabIndex={-1} data-slot="record-rows" className="flex min-w-0 flex-col gap-2 outline-none">
      <DataTable<Child>
        aria-label={ariaLabel}
        fields={tableFields}
        rows={rows}
        getRowId={tableRowId}
        columns={columns}
        pinned={pinned}
        rowActions={tableRowActions}
        onCellCommit={writable ? commitCell : undefined}
        cells={cells}
        empty={empty ?? <p className="body-sm px-4 py-6 text-center text-muted-foreground">{l.empty}</p>}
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
