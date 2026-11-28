'use client'

// Whether the environment lays the document out. jsdom does not: every
// element has a height of zero there. A list that fills the height of its
// parent has nothing to fill then and would render no row, so it renders all
// of them instead. A test in jsdom therefore sees every row of a list page.

import {useSyncExternalStore} from 'react'

const subscribe = () => () => {}
const hasLayout = () => document.documentElement.clientHeight > 0
const assumeLayout = () => true

export function useHasLayout(): boolean {
  return useSyncExternalStore(subscribe, hasLayout, assumeLayout)
}
