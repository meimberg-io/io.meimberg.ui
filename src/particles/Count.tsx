'use client'

// Count — the one counter: a number on a surface drawn from its own text colour,
// so it stands out the same way on white, grey and tinted ground. A number
// above `max` reads "99+".
//
// `form="free"` is a small surface of its own beside a label. `form="flush"`
// is a compartment at the right edge of a bordered control: it stretches to the
// control's height, sets a hairline on its left and reaches over the control's
// padding with a negative margin (`--count-bleed`, default 10 px). `form="plain"`
// is the bare number in the type of the text around it, among quiet controls
// such as the row of the toolbar and the views above it.
//
// `tone="muted"` takes the muted text colour; `tone="inherit"` takes the colour
// of the element it stands in, e.g. a pressed red chip or a red group head.

import {useState, type HTMLAttributes} from 'react'
import {useUiLocale} from '../i18n/context'
import {cn} from '../lib/cn'
import {formatNumber} from '../lib/format'

export type CountForm = 'free' | 'flush' | 'plain'
export type CountTone = 'muted' | 'inherit'

export interface CountProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The number shown. */
  value: number
  /** A number above this reads "<max>+". */
  max?: number
  /** The number counts what is left over, as in "+3" for three more: it reads "+<value>". */
  sign?: boolean
  /** The number is a lower bound, as in a group that goes on beyond the rows loaded: it reads "<value>+". */
  atLeast?: boolean
  /** `free` (default): a small surface, outside a bordered control or in a segment · `flush`: a compartment at the right edge of a bordered control, the one form of a count there, with nothing after it · `plain`: the bare number in the type around it, among quiet controls. */
  form?: CountForm
  /** `muted` (default) · `inherit`: the colour of the element it stands in. */
  tone?: CountTone
}

const FORM_CLASS: Record<CountForm, string> = {
  free: 'surface-count h-5 min-w-5 rounded-sm px-1 caption font-medium',
  flush: 'surface-count-flush -mr-[var(--count-bleed,10px)] min-w-6 self-stretch rounded-r-[inherit] px-1.5 caption font-medium',
  plain: '',
}

const TONE_CLASS: Record<CountTone, string> = {
  muted: 'text-muted-foreground',
  inherit: 'text-inherit',
}

export function Count({value, max, atLeast = false, sign = false, form = 'free', tone = 'muted', className, ...rest}: CountProps) {
  const locale = useUiLocale()
  const text = max !== undefined && value > max ? `${formatNumber(max, {locale})}+` : `${sign ? '+' : ''}${formatNumber(value, {locale})}${atLeast ? '+' : ''}`
  // The way the number went last; none on the first render, so a count that is simply there does not roll.
  const [last, setLast] = useState({value, roll: undefined as 'up' | 'down' | undefined})
  if (last.value !== value) setLast({value, roll: value > last.value ? 'up' : 'down'})
  return (
    <span
      data-slot="count"
      data-form={form}
      data-roll={last.roll}
      className={cn(
        'motion-roll inline-flex shrink-0 items-center justify-center overflow-hidden leading-none tabular-nums',
        FORM_CLASS[form],
        TONE_CLASS[tone],
        className,
      )}
      {...rest}
    >
      {/* Once it has changed, keyed by the number, so the new one mounts and plays its roll; until then the bare text. */}
      {last.roll === undefined ? text : <span key={text}>{text}</span>}
    </span>
  )
}
