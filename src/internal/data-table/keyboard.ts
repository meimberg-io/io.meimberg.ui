export type NavigationKey = 'ArrowDown' | 'ArrowUp' | 'Home' | 'End' | 'PageDown' | 'PageUp'

const PAGE_STEP = 10

export function isNavigationKey(key: string): key is NavigationKey {
  return key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End' || key === 'PageDown' || key === 'PageUp'
}

/** The index the focus moves to; `current` is -1 when nothing is active. */
export function nextIndex(key: NavigationKey, current: number, count: number): number {
  if (count === 0) return -1
  const last = count - 1
  switch (key) {
    case 'ArrowDown':
      return Math.min(last, current + 1)
    case 'ArrowUp':
      return Math.max(0, current === -1 ? 0 : current - 1)
    case 'Home':
      return 0
    case 'End':
      return last
    case 'PageDown':
      return Math.min(last, Math.max(0, current) + PAGE_STEP)
    case 'PageUp':
      return Math.max(0, current - PAGE_STEP)
  }
}
