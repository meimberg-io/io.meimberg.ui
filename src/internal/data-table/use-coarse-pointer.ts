'use client'

// Whether the primary pointer is coarse, i.e. a finger: the media query the
// `pointer-coarse:` variant of the tokens reads. Sizes that live in script,
// such as the widths of the control columns of a table, follow it. On the
// server and without `matchMedia` the pointer counts as fine.

import {useSyncExternalStore} from 'react'

const QUERY = '(pointer: coarse)'

function media(): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(QUERY) : null
}

function subscribe(onChange: () => void): () => void {
  const list = media()
  if (list === null) return () => {}
  list.addEventListener('change', onChange)
  return () => list.removeEventListener('change', onChange)
}

const isCoarse = () => media()?.matches ?? false
const assumeFine = () => false

export function useCoarsePointer(): boolean {
  return useSyncExternalStore(subscribe, isCoarse, assumeFine)
}
