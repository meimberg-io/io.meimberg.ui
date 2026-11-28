'use client'

import {cn} from '../../lib/cn'
import {Minus} from '../../particles/icons'
import {Checkbox} from '../../ui/checkbox'
import type {CheckState} from './selection'

interface SelectCheckboxProps {
  state: CheckState
  label: string
  onToggle: (shiftKey: boolean) => void
  tabbable?: boolean
  className?: string
}

/** Checkbox with a dash for the indeterminate state; a click reports whether Shift was held. */
export function SelectCheckbox({state, label, onToggle, tabbable = true, className}: SelectCheckboxProps) {
  return (
    <span className={cn('relative inline-flex', className)}>
      <Checkbox
        checked={state}
        aria-label={label}
        tabIndex={tabbable ? 0 : -1}
        className="data-[state=indeterminate]:bg-primary data-[state=indeterminate]:[&_svg]:hidden"
        onCheckedChange={() => {}}
        onClick={event => {
          event.stopPropagation()
          onToggle(event.shiftKey)
        }}
      />
      {state === 'indeterminate' && <Minus aria-hidden className="pointer-events-none absolute inset-0 m-auto size-3 text-primary-foreground" />}
    </span>
  )
}
