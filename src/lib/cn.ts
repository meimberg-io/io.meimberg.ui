import {clsx, type ClassValue} from 'clsx'
import {extendTailwindMerge} from 'tailwind-merge'

// Named spacing keys from `tokens/system.css` (`--spacing-*`).
const NAMED_SPACING = ['field', 'row', 'row-control', 'row-head', 'cell-x', 'cell-y', 'card-x', 'card-y', 'tap']

const twMerge = extendTailwindMerge({
  extend: {theme: {spacing: NAMED_SPACING, borderRadius: ['control', 'card']}},
})

/** Merges Tailwind classes deterministically (clsx + tailwind-merge, aware of the named spacing keys). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
