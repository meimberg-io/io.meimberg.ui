// Rules of editing in the cell: which cells are editable, which editor a field
// type gets, when a value counts as changed, where the focus goes after an
// edit.

import {isFieldEditable, numericInputOf, type FieldDefinition, type FieldReference} from '../../lib/fields'
import {isMissingValue} from './cell-format'
import type {ColumnView} from './use-data-table'

/**
 * How an editor behaves on the keyboard.
 * - `input`: free text; Enter commits, the value is final on blur.
 * - `picker`: a trigger that opens a list; Enter opens it, choosing commits.
 * - `multi`: a trigger that opens a list that stays open while toggling; Enter on the closed trigger commits.
 * - `toggle`: no editor; Space or a click flips the value.
 */
export type EditorKind = 'input' | 'picker' | 'multi' | 'toggle'

export function editorKindOf<Row>(field: FieldDefinition<Row>): EditorKind | null {
  switch (field.type) {
    case 'text':
    case 'number':
    case 'currency':
    case 'percent':
    case 'duration':
    case 'time':
      return 'input'
    case 'date':
    case 'datetime':
    case 'month':
    case 'select':
    case 'reference':
    case 'person':
      return 'picker'
    case 'multiSelect':
      return 'multi'
    case 'boolean':
      return 'toggle'
    case 'dateRange':
    case 'richText':
    case 'files':
    case 'color':
      return null
  }
}

/** Whether typing a character into the focused cell starts an edit that replaces the value; a slider and a rating take no text. */
export function acceptsTypedStart<Row>(field: FieldDefinition<Row>): boolean {
  return editorKindOf(field) === 'input' && numericInputOf(field) === 'field'
}

/** Editing is on, the record may be changed, the field has no dependencies and an editor exists for its type. */
export function isCellEditable<Row>(field: FieldDefinition<Row>, row: Row, editingOn: boolean): boolean {
  return editingOn && field.dependsOn === undefined && editorKindOf(field) !== null && isFieldEditable(field, row)
}

function referenceId(value: unknown): string | undefined {
  return typeof value === 'object' && value !== null && 'id' in value ? String((value as FieldReference).id) : undefined
}

/** Whether two values of a field are the same: missing values equal each other, lists compare by content, references by id. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (isMissingValue(a) || isMissingValue(b)) return isMissingValue(a) && isMissingValue(b)
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((entry, index) => sameValue(entry, b[index]))
  const idA = referenceId(a)
  const idB = referenceId(b)
  if (idA !== undefined && idB !== undefined) return idA === idB
  return a === b
}

export function cellId(rowKey: string, columnId: string): string {
  return `${rowKey}\u0000${columnId}`
}

/** A key that types a character into an input: one character, no shortcut modifier. */
export function isPrintableKey(event: {key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean}): boolean {
  return event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey
}

/** The column the focus moves to from `columnId` in `direction`, among the columns that can hold a cell focus. */
export function adjacentColumn<Row>(views: readonly ColumnView<Row>[], columnId: string, direction: 1 | -1): string | null {
  const ids = views.filter(view => view.kind === 'field').map(view => view.id)
  const index = ids.indexOf(columnId)
  if (index === -1) return null
  return ids[index + direction] ?? null
}

/** The next column after `columnId` in `direction` whose cell is editable for `row`, or `null`. */
export function adjacentEditableColumn<Row>(
  views: readonly ColumnView<Row>[],
  columnId: string,
  direction: 1 | -1,
  row: Row,
  editingOn: boolean,
): string | null {
  let current: string | null = columnId
  for (;;) {
    current = adjacentColumn(views, current, direction)
    if (current === null) return null
    const field = views.find(view => view.id === current)?.field
    if (field && isCellEditable(field, row, editingOn)) return current
  }
}

/** The message of a failed save. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return typeof error === 'string' ? error : ''
}
