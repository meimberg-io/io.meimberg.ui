// Whether the chips around stand quiet: in the row of the toolbar's card a chip that is off has no surface and no
// border of its own, only the pointer's hover; a chip that is on keeps its tinted surface and border. Elsewhere a chip
// that is off stands on the surface of a control.

import {createContext, useContext} from 'react'
import {CHIP_OFF, CHIP_OFF_QUIET} from './chip-form'

export const QuietChipsContext = createContext(false)

export function useQuietChips(): boolean {
  return useContext(QuietChipsContext)
}

/** The surface of a chip that is off where it stands. */
export function useChipOff(): string {
  return useQuietChips() ? CHIP_OFF_QUIET : CHIP_OFF
}
