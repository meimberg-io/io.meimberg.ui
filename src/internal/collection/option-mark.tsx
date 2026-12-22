// What stands before the label of a value in the filters: the icon of an
// option in its tone (in the colour of its text without one), else a dot in
// its own colour, else the dot of its tint, else the dot of its tone. Chips, the quick filters and the value
// lists of the filter menu show the same mark.

import type {ReactNode} from 'react'
import {BadgeDot} from '../../particles/BadgeDot'
import {cn} from '../../lib/cn'
import {CONTEXT_TINT_FILL, type ContextTint} from '../../lib/visual-language'
import type {IconComponent, Tone} from '../../lib/variants'

const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-muted-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  ai: 'text-ai-text',
  destructive: 'text-destructive-text',
}

export interface OptionMarkProps {
  icon?: IconComponent
  tone?: Tone
  /** The tint of the option: a dot in it, which wins over the dot of `tone`. */
  tint?: ContextTint
  /** A colour from the option's data: a dot in it, which wins over `tint` and `tone`. */
  color?: string
  /** Size of the icon; the dot keeps its own. Default `size-3.5`. */
  className?: string
}

/** The mark of a value, or nothing for a value without icon and tone. */
export function OptionMark({icon, tone, tint, color, className = 'size-3.5'}: OptionMarkProps): ReactNode {
  if (icon !== undefined) {
    const Glyph = icon
    return <Glyph aria-hidden data-slot="option-icon" className={cn('shrink-0', className, tone === undefined ? undefined : TONE_TEXT[tone])} />
  }
  // The one inline style: the colour comes from the data, not from a token.
  if (color !== undefined) return <span aria-hidden data-slot="option-dot" className="inline-block size-1.5 shrink-0 rounded-full" style={{backgroundColor: color}} />
  if (tint !== undefined) return <BadgeDot className={CONTEXT_TINT_FILL[tint]} />
  return tone === undefined ? null : <BadgeDot className={TONE_TEXT[tone]} />
}
