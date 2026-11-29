'use client'

// Tells when the focus has left a part of the page for good. React's focus
// events bubble through portals, so a popover, a menu or a list rendered
// outside the element counts as inside it.

import {useEffect, useRef, type FocusEvent} from 'react'

export interface FocusLeaveHandlers {
  onFocus: (event: FocusEvent<HTMLElement>) => void
  onBlur: (event: FocusEvent<HTMLElement>) => void
}

/**
 * Handlers for the element that holds a control and its popovers. `onLeave` runs once the focus has left the
 * element and has not come back within the same task, e.g. not when a popover takes the focus from its trigger.
 */
export function useFocusLeave(onLeave: () => void): FocusLeaveHandlers {
  const inside = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const leaveRef = useRef(onLeave)

  useEffect(() => {
    leaveRef.current = onLeave
  })

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return {
    onFocus: () => {
      inside.current = true
      window.clearTimeout(timer.current)
    },
    onBlur: () => {
      inside.current = false
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        if (!inside.current) leaveRef.current()
      }, 0)
    },
  }
}
