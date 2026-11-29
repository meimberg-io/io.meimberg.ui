// The guards that ask before the user leaves unsaved changes (R-17), as one
// store for the page: a form registers a guard while it holds changes, and
// whatever navigates asks the store first. `useLeaveGuard` covers closing the
// tab and links in the document; the Next adapter covers the app's router.
//
// No React and no DOM access while the module loads.

export interface LeaveGuard {
  /** Whether the guard holds unsaved changes now. */
  active: () => boolean
  /** Asks the user; resolves `true` to leave and lose the changes. */
  confirm: () => Promise<boolean>
}

const guards: LeaveGuard[] = []

/** Adds a guard; the function it returns removes it again. The latest guard asks first. */
export function registerLeaveGuard(guard: LeaveGuard): () => void {
  guards.push(guard)
  return () => {
    const index = guards.lastIndexOf(guard)
    if (index >= 0) guards.splice(index, 1)
  }
}

/** Whether any guard holds unsaved changes. */
export function hasActiveLeaveGuard(): boolean {
  return guards.some(guard => guard.active())
}

/**
 * Asks every active guard in turn, the latest first, until one keeps the user; `true` when the user may leave.
 * Without an active guard it resolves `true` at once.
 */
export async function requestLeave(): Promise<boolean> {
  for (const guard of [...guards].reverse()) {
    if (guard.active() && !(await guard.confirm())) return false
  }
  return true
}

/** The parts of a click a guard reads. */
export interface LeaveClick {
  button: number
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
  defaultPrevented: boolean
}

/** The parts of a link a guard reads. */
export interface LeaveLink {
  /** The resolved address, as `HTMLAnchorElement.href` gives it. */
  href: string
  target: string
  hasDownload: boolean
}

/**
 * Whether a click on a link leaves the page in this tab and so has to ask: a plain left click on a link without
 * `target` other than `_self` and without `download`, to another address of the same origin. A link to another
 * origin unloads the page and is asked by `beforeunload`; a jump within the page (`#…`) leaves nothing.
 */
export function isLeavingClick(click: LeaveClick, link: LeaveLink, current: string): boolean {
  if (click.defaultPrevented || click.button !== 0) return false
  if (click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return false
  if ((link.target !== '' && link.target !== '_self') || link.hasDownload) return false
  let to: URL
  let from: URL
  try {
    to = new URL(link.href)
    from = new URL(current)
  } catch {
    return false
  }
  if (to.origin !== from.origin) return false
  return to.pathname !== from.pathname || to.search !== from.search
}
