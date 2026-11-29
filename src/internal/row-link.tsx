'use client'

// The link a row of a table, a row list or tiles carries with `rowHref`: a real
// `<a>` through the app's link component, so Cmd/Ctrl-click, Shift-click and
// the middle button open the row as the browser opens any link. A plain click
// navigates, unless the content also has `onRowOpen`: that stands for opening
// the row on the page itself, e.g. in a detail panel, and then takes the plain
// click while the link keeps everything else a link offers.

import type {MouseEvent} from 'react'
import type {ActionLinkComponent} from '../molecules/ActionButton'

export const ROW_LINK_SLOT = 'row-link'

export const DefaultRowLink: ActionLinkComponent = props => <a {...props} />

/** A click with the main button and no modifier: the one a page may take over. */
export function isPlainClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

/** The click handler of a row link: the row is not opened twice, and `onOpen` takes a plain click. */
export function rowLinkClick(onOpen: (() => void) | undefined) {
  return (event: MouseEvent<HTMLAnchorElement>) => {
    event.stopPropagation()
    if (onOpen === undefined || !isPlainClick(event)) return
    event.preventDefault()
    onOpen()
  }
}

/** Follows the row link inside `element` as a plain click does, e.g. on Enter; `false` when there is none. */
export function followRowLink(element: Element | null | undefined): boolean {
  const link = element?.querySelector<HTMLAnchorElement>(`a[data-slot="${ROW_LINK_SLOT}"]`)
  if (link == null) return false
  link.click()
  return true
}
