'use client'

import {useRef, type HTMLAttributes, type ReactNode} from 'react'
import {SCROLL_FOCUS, useScrolls} from '../internal/use-scrolls'
import {cn} from '../lib/cn'

export interface ScrollableContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  /** Names the frame: it becomes a region a screen reader announces when the frame takes the focus. */
  label?: string
}

/**
 * ScrollableContent — a scrolling frame for long content, e.g. the body of a
 * detail dialog: a `surface-sunken` frame with a light border, calm padding and a
 * `max-h-96` clamp with `overflow-y-auto`.
 *
 * Content-agnostic: the content itself (MarkdownRenderer, sanitized HTML, …)
 * comes from the call site as `children`.
 *
 * While the content overflows the clamp, the frame is in the tab order with a
 * focus ring, so the keyboard can scroll it; while the content fits, it is not.
 * Where the frame cannot measure its content (no `ResizeObserver`), it is
 * always in the tab order.
 *
 * @example
 *   <ScrollableContent label="Mail body">
 *     <MarkdownRenderer value={body} />
 *   </ScrollableContent>
 */
export function ScrollableContent({className, children, label, ...rest}: ScrollableContentProps) {
  const ref = useRef<HTMLDivElement>(null)
  const scrolls = useScrolls(ref)
  return (
    <div
      ref={ref}
      role={label === undefined ? undefined : 'region'}
      aria-label={label}
      tabIndex={scrolls ? 0 : undefined}
      className={cn('surface-sunken border line-subtle rounded-md px-4 py-3 max-h-96 overflow-y-auto', SCROLL_FOCUS, className)}
      {...rest}
    >
      {children}
    </div>
  )
}
