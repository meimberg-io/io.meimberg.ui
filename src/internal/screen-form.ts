'use client'

// The form a component takes by the width of the screen: its narrow form below
// Tailwind's `md`, its wide form from there. The server does not know the
// width, so on the server and while React hydrates, a component renders both
// forms, and these classes show the right one by CSS. The render after
// hydration drops the other form; the one shown keeps its place in the tree and
// stays mounted.

import {useSyncExternalStore} from 'react'
import {useIsMobile} from '../hooks/use-mobile'

export type ScreenForm = 'narrow' | 'wide' | 'both'

/** On the narrow form while both stand. Important: it wins over a display class the form's root carries. */
export const NARROW_FORM_CLASS = 'md:hidden!'
/** On the wide form while both stand. */
export const WIDE_FORM_CLASS = 'max-md:hidden!'

const subscribe = () => () => {}
const afterHydration = () => false
const whileHydrating = () => true

export function useScreenForm(): ScreenForm {
  const narrow = useIsMobile()
  const hydrating = useSyncExternalStore(subscribe, afterHydration, whileHydrating)
  if (hydrating) return 'both'
  return narrow ? 'narrow' : 'wide'
}
