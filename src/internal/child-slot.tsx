'use client'

import type {ReactNode} from 'react'

/**
 * Renders content an app passes into a frame from a component, so that it is never the direct child of a host
 * element of the library.
 *
 * Content that a server layout hands to a client component can arrive as a lazy reference: React's RSC server
 * defers an element once the row around it grows past about 3 KB, as the props of a frame with navigation data
 * do. When that reference resolves while React hydrates, React replays the fiber that suspended on it. A host
 * element replayed this way claims its server node a second time, while the hydration cursor already points at
 * its first child, so hydration fails and React renders the whole page on the client. A component claims no node, so its replay is harmless.
 */
export function ChildSlot({children}: {children?: ReactNode}): ReactNode {
  return children
}
