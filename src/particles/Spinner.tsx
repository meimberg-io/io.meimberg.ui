// Spinner — the one sign of a running action: a turning circle in the current
// text colour, decorative (`aria-hidden`). What runs is said by the control
// around it, e.g. `aria-busy` on a button or a status text for screen readers.
// The size comes from `className` or from the control, as for an icon.

import {cn} from '../lib/cn'
import {LoaderCircle} from './icons'

export interface SpinnerProps {
  className?: string
}

export function Spinner({className}: SpinnerProps) {
  return <LoaderCircle aria-hidden data-slot="spinner" className={cn('animate-spin', className)} />
}
