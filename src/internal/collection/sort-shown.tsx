'use client'

// Whether a control above the list shows the sorting (`ListPage sortOptions`). The filter row then sets no chip for a
// sorting that differs from the view's: the row shows only what no control expresses (E-12).

import {createContext, useContext} from 'react'

const SortShown = createContext(false)

export const SortShownProvider = SortShown.Provider

export function useSortShown(): boolean {
  return useContext(SortShown)
}
