// Helpers shared by the list pickers (`Combobox`, `MultiSelect`).

export interface ListItem {
  id: string
  label: unknown
  sub?: unknown
  disabled?: boolean
}

function defaultFilter(item: ListItem, query: string): boolean {
  const haystack = `${String(item.label ?? '')} ${String(item.sub ?? '')}`.toLowerCase()
  return haystack.includes(query.toLowerCase())
}

export function filterItems<T extends ListItem>(
  items: ReadonlyArray<T>, query: string, searchable: boolean, filterItem?: (item: T, query: string) => boolean,
): ReadonlyArray<T> {
  if (!searchable || query.trim() === '') return items
  const f = filterItem ?? defaultFilter
  return items.filter(item => f(item, query))
}

/** Next enabled index from `from` in direction `step`; -1 when there is none. */
export function findEnabled<T extends ListItem>(list: ReadonlyArray<T>, from: number, step: 1 | -1): number {
  for (let i = from; i >= 0 && i < list.length; i += step) {
    if (!list[i].disabled) return i
  }
  return -1
}

/** One group of a grouped list with its items, each with its index in the whole list. */
export interface ItemRun<T, G> {
  /** `null` for the items of no listed group, which stand first. */
  group: G | null
  items: {item: T; index: number}[]
}

/**
 * The items in the order of their groups: those of no listed group first, then each group's in the order of
 * `groups`, each keeping its own order. Groups without an item are left out. Without `groups` one run of all items.
 */
export function groupItems<T extends {group?: string}, G extends {id: string}>(
  items: ReadonlyArray<T>, groups: ReadonlyArray<G> | undefined,
): {items: T[]; runs: ItemRun<T, G>[]} {
  if (groups === undefined || groups.length === 0) return {items: [...items], runs: items.length === 0 ? [] : [{group: null, items: items.map((item, index) => ({item, index}))}]}
  const known = new Set(groups.map(group => group.id))
  const order: (G | null)[] = [null, ...groups]
  const ordered: T[] = []
  const runs: ItemRun<T, G>[] = []
  for (const group of order) {
    const members = items.filter(item => (group === null ? item.group === undefined || !known.has(item.group) : item.group === group.id))
    if (members.length === 0) continue
    runs.push({group, items: members.map((item, offset) => ({item, index: ordered.length + offset}))})
    ordered.push(...members)
  }
  return {items: ordered, runs}
}
