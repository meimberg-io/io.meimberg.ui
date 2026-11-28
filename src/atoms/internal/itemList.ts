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
