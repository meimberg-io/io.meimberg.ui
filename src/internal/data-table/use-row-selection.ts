// The selection of a list of rows, shared by the table and the row list:
// one row, a range from the row toggled before, a group, all rows.

import {useMemo, useRef} from 'react'
import {checkStateOf, rangeBetween, setSelected, type CheckState} from './selection'

export interface RowSelectionOptions {
  selection: string[]
  onChange: (ids: string[]) => void
  /** Every row id, rows of collapsed groups included: what "select all" covers. */
  allIds: readonly string[]
  /** The ids of the rows that are shown, in display order: what a range runs over. */
  shownIds: readonly string[]
}

export interface RowSelection {
  isSelected: (id: string) => boolean
  selectedCount: number
  allState: CheckState
  toggleAll: () => void
  /** Toggles one row; with `range` every shown row between the row toggled before and this one follows it. */
  toggleRow: (id: string, range: boolean) => void
  stateOf: (ids: readonly string[]) => CheckState
  /** Selects `ids` unless all of them are selected; then it removes them. */
  toggleMany: (ids: readonly string[]) => void
}

export function useRowSelection({selection, onChange, allIds, shownIds}: RowSelectionOptions): RowSelection {
  const selectedSet = useMemo(() => new Set(selection), [selection])
  const anchor = useRef<string | null>(null)
  const allState = checkStateOf(allIds, selectedSet)
  return {
    isSelected: id => selectedSet.has(id),
    selectedCount: selection.length,
    allState,
    toggleAll: () => onChange(setSelected(selection, allIds, allState !== true)),
    toggleRow: (id, range) => {
      const on = !selectedSet.has(id)
      const ids = range && anchor.current !== null ? rangeBetween(shownIds, anchor.current, id) : [id]
      anchor.current = id
      onChange(setSelected(selection, ids, on))
    },
    stateOf: ids => checkStateOf(ids, selectedSet),
    toggleMany: ids => onChange(setSelected(selection, ids, checkStateOf(ids, selectedSet) !== true)),
  }
}
