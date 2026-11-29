import {useSyncExternalStore} from 'react'

/** Below Tailwind's `md` (48rem): the query of its `max-md:` variant, so script and classes switch at the same width. */
const NARROW_QUERY = '(width < 48rem)'

function subscribe(onChange: () => void) {
  const query = window.matchMedia(NARROW_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

const isNarrow = () => window.matchMedia(NARROW_QUERY).matches
const onServer = () => false

/**
 * `true` below 768 px (Tailwind `md`). Runtime mobile/desktop switch matching the design system's `md:` breakpoint.
 * The first render on the client already knows the width. On the server and while React hydrates what the server
 * rendered it is `false`; the render after hydration has the width.
 */
export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribe, isNarrow, onServer)
}
