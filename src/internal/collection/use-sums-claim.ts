'use client'

// One place for the sums of a collection: a content component that shows them
// itself (the summary row of the table) claims them while it is mounted, and
// the footer below leaves them out. The page or section holds the claims and
// hands both sides to its context.

import {useCallback, useState} from 'react'

export interface SumsClaim {
  /** At least one content component shows the sums. */
  sumsInContent: boolean
  /** Registers a claim and returns its release. */
  claimSums: () => () => void
}

export function useSumsClaim(): SumsClaim {
  const [claims, setClaims] = useState(0)
  const claimSums = useCallback(() => {
    setClaims(count => count + 1)
    return () => setClaims(count => count - 1)
  }, [])
  return {sumsInContent: claims > 0, claimSums}
}
