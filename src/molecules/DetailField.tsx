'use client'

// DetailField — a read-only row of a detail: the label in a column beside a
// free slot for the value, such as text, a badge or an error block. It stands
// in the columns of `RecordField` with `layout="inline"`, so read-only rows
// and fields of a form line up, and like it stacks the label above the value
// where the row is narrower than 28rem.

import type {ReactNode} from 'react'
import {INLINE_FIELD_COLUMNS, INLINE_FIELD_CONTAINER} from '../internal/inline-field-frame'
import {cn} from '../lib/cn'

interface Props {
  /** The label in the first column. */
  label: ReactNode
  /** The value: text, a badge, a select, an error block. */
  children: ReactNode
  /**
   * `start` (default) for values of several lines, e.g. error blocks or long identifiers: the value starts at the
   * top. `center` centres a value of one line in the height of a field.
   */
  align?: 'start' | 'center'
  className?: string
}

export function DetailField({label, children, align = 'start', className}: Props) {
  return (
    <div data-slot="detail-field" className={cn(INLINE_FIELD_CONTAINER, className)}>
      <div className={INLINE_FIELD_COLUMNS}>
        <span className="caption mb-1.5 flex text-muted-foreground @min-[28rem]:mb-0 @min-[28rem]:min-h-field @min-[28rem]:items-center">{label}</span>
        <div className={cn('flex min-h-field min-w-0', align === 'center' ? 'items-center' : 'flex-col justify-center')}>{children}</div>
      </div>
    </div>
  )
}
