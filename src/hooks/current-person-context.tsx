'use client'

// The person who uses the app, set once (`UiProviders currentPerson` or
// `UiCurrentPersonProvider`) and read by the field action `me`, which sets it as
// the value of a `person` field. Without it the action is not offered.

import {createContext, useContext, type ReactNode} from 'react'
import type {FieldReference} from '../lib/fields'

const CurrentPersonContext = createContext<FieldReference | null>(null)

export interface UiCurrentPersonProviderProps {
  /** The signed-in person as a candidate of a `person` field; `null` for none. */
  currentPerson: FieldReference | null
  children: ReactNode
}

/** Sets the current person for everything inside. `UiProviders` sets it through its `currentPerson`. */
export function UiCurrentPersonProvider({currentPerson, children}: UiCurrentPersonProviderProps) {
  return <CurrentPersonContext.Provider value={currentPerson}>{children}</CurrentPersonContext.Provider>
}

/** The current person from the providers; `null` when the app sets none. */
export function useCurrentPerson(): FieldReference | null {
  return useContext(CurrentPersonContext)
}
