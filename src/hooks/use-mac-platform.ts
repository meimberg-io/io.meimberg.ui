'use client'

import {useSyncExternalStore} from 'react'
import {isMacPlatform} from '../lib/shortcut'

const subscribe = () => () => {}

/**
 * Whether shortcuts print in the Mac notation. The server and the first render on the client print the other
 * notation, so hydration matches; the client then switches to the platform's.
 */
export function useMacPlatform(): boolean {
  return useSyncExternalStore(subscribe, isMacPlatform, () => false)
}
