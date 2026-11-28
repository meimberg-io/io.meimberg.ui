export type CheckState = boolean | 'indeterminate'

/** Checked when all `ids` are selected, indeterminate when some are, unchecked otherwise. */
export function checkStateOf(ids: readonly string[], selected: ReadonlySet<string>): CheckState {
  if (ids.length === 0) return false
  let count = 0
  for (const id of ids) if (selected.has(id)) count += 1
  if (count === 0) return false
  return count === ids.length ? true : 'indeterminate'
}

/** Adds or removes `ids`, keeping the order of the others. */
export function setSelected(selection: readonly string[], ids: readonly string[], on: boolean): string[] {
  if (!on) {
    const remove = new Set(ids)
    return selection.filter(id => !remove.has(id))
  }
  const present = new Set(selection)
  return [...selection, ...ids.filter(id => !present.has(id))]
}

/** The ids from `anchorId` to `targetId` in `ordered`, both included; just the target when the anchor is not in the list. */
export function rangeBetween(ordered: readonly string[], anchorId: string | null, targetId: string): string[] {
  const to = ordered.indexOf(targetId)
  const from = anchorId === null ? -1 : ordered.indexOf(anchorId)
  if (to === -1) return []
  if (from === -1) return [targetId]
  return ordered.slice(Math.min(from, to), Math.max(from, to) + 1)
}
