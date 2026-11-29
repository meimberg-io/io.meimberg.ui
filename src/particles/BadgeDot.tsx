// BadgeDot — a 6 px dot in the current text colour (`bg-current`), e.g. in the
// `leading` slot of a `Badge` or a `Chip`, which give it their tone.

import {cn} from '../lib/cn'

export interface BadgeDotProps {
  className?: string
}

export function BadgeDot({className}: BadgeDotProps) {
  return <span aria-hidden className={cn('inline-block size-1.5 shrink-0 rounded-full bg-current', className)} />
}
