'use client'

// The input shared by the numeric atoms: a TextField with tabular figures and an
// optional trailing text (unit, currency symbol, `%`). A single field reads its
// number from the start, as every other input; a column of a table aligns its
// figures at the end and says so through `className`.

import {createElement, forwardRef} from 'react'
import type {InputHTMLAttributes} from 'react'
import {TextField} from '../TextField'
import {cn} from '../../lib/cn'

export interface NumericInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  trailing?: string
}

export const NumericInput = forwardRef<HTMLInputElement, NumericInputProps>(function NumericInput(
  {trailing, className, style, ...rest},
  ref,
) {
  return createElement(TextField, {
    ref,
    type: 'text',
    className: cn('tabular-nums', className),
    style: trailing ? {paddingRight: `calc(${trailing.length}ch + 1.75rem)`, ...style} : style,
    trailing: trailing ? createElement('span', {className: 'body-sm text-muted-foreground'}, trailing) : undefined,
    ...rest,
  })
})
