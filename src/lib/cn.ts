import {clsx, type ClassValue} from 'clsx'
import {extendTailwindMerge} from 'tailwind-merge'

// Density spacing keys from `tokens/density.css` (`--spacing-*`).
const DENSITY_SPACING = ['field', 'row', 'row-head', 'cell-x', 'cell-y', 'density', 'section', 'card-x', 'card-y', 'tap']

const twMerge = extendTailwindMerge({
  extend: {theme: {spacing: DENSITY_SPACING, borderRadius: ['control', 'card']}},
})

/** Merges Tailwind classes deterministically (clsx + tailwind-merge, aware of the density spacing keys). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
