import type {MouseEvent} from 'react'

/** What in a group head is a control of its own: a click on it does what the control does, never toggles the group. */
const GROUP_HEAD_CONTROLS = 'a[href], button, input, [role="checkbox"], [role="menuitem"], [data-slot="select-cell"]'

/**
 * A click on a group head anywhere outside its controls toggles the group. A click inside a portal of the head, such as
 * its action menu, and a click that ends a text selection leave it as it is.
 */
export function toggleOnGroupHeadClick(event: MouseEvent<HTMLElement>, toggle: () => void) {
  const target = event.target as HTMLElement
  if (!event.currentTarget.contains(target) || target.closest(GROUP_HEAD_CONTROLS)) return
  const selection = typeof window === 'undefined' ? null : window.getSelection()
  if (selection !== null && !selection.isCollapsed && event.currentTarget.contains(selection.anchorNode)) return
  toggle()
}
