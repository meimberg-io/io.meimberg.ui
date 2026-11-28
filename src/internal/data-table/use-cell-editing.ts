// The state of editing in the cell: which cell has an editor open and which
// values are being saved or were rejected. It lives above the rows, so a row
// that leaves the virtual window does not lose it.

import {useCallback, useEffect, useRef, useState} from 'react'
import type {FieldDefinition} from '../../lib/fields'
import {cellId, errorMessage, sameValue} from './cell-edit'
import type {EditResult} from './CellEditor'
import type {DataTableCellCommitContext} from './types'

export interface EditSession {
  rowKey: string
  columnId: string
  /** Text typed to start the edit. */
  startText?: string
}

/** A value on its way to the server (`pending`) or one the server rejected (`error`). */
export interface SaveState {
  status: 'pending' | 'error'
  /** The attempted value. */
  value: unknown
  message?: string
}

function without(saves: Record<string, SaveState>, id: string): Record<string, SaveState> {
  if (!(id in saves)) return saves
  const {[id]: _dropped, ...rest} = saves
  void _dropped
  return rest
}

export function useCellEditing<Row extends object>(onCellCommit: ((context: DataTableCellCommitContext<Row>) => void | Promise<void>) | undefined) {
  const [session, setSession] = useState<EditSession | null>(null)
  const [saves, setSaves] = useState<Record<string, SaveState>>({})
  const commitRef = useRef(onCellCommit)
  useEffect(() => {
    commitRef.current = onCellCommit
  })

  const revert = useCallback((rowKey: string, columnId: string) => {
    setSaves(previous => without(previous, cellId(rowKey, columnId)))
  }, [])

  /** Resolves with whether the value was saved. */
  const save = useCallback(async (rowKey: string, row: Row, field: FieldDefinition<Row>, value: unknown): Promise<boolean> => {
    const id = cellId(rowKey, field.id)
    setSaves(previous => ({...previous, [id]: {status: 'pending', value}}))
    try {
      await commitRef.current?.({row, field, value})
      setSaves(previous => without(previous, id))
      return true
    } catch (error) {
      setSaves(previous => ({...previous, [id]: {status: 'error', value, message: errorMessage(error)}}))
      return false
    }
  }, [])

  /**
   * Ends the edit of a cell: a changed value is saved, an unchanged or cancelled one only drops an earlier rejection.
   * Returns the save, or `null` when nothing is saved.
   */
  const finish = useCallback(
    (rowKey: string, columnId: string, row: Row, field: FieldDefinition<Row>, stored: unknown, result: EditResult): Promise<boolean> | null => {
      setSession(current => (current?.rowKey === rowKey && current.columnId === columnId ? null : current))
      if (result.commit && !sameValue(stored, result.value)) return save(rowKey, row, field, result.value)
      revert(rowKey, columnId)
      return null
    },
    [save, revert],
  )

  return {session, setSession, saves, save, revert, finish}
}

export type CellEditingModel<Row extends object> = ReturnType<typeof useCellEditing<Row>>
