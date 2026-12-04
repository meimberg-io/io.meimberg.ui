'use client'

// PriorityCheck — the circle a task is ticked off with, carrying its priority
// and its status: the ring and a light fill in the colour of its pressure,
// filled with a white check once done, half filled while in progress, a dashed
// ring while it waits. With `onCheckedChange` it is a check box (Space and
// Enter tick it off and back); without it only reads.
//
// Feedback: under a fine pointer it grows a little and shows a soft ring of its
// colour; the check springs in when it is ticked off. Under a coarse pointer
// the area that takes a tap is 44 px.

import {useId} from 'react'
import {useLabels} from '../i18n/context'
import {cn} from '../lib/cn'
import type {Pressure} from '../lib/visual-language'
import {Check} from '../particles/icons'

export type PriorityCheckState = 'open' | 'progress' | 'waiting' | 'done'

export interface PriorityCheckLabels {
  /** The words of the five levels of priority, from pressure 1 to 5. */
  urgent: string
  high: string
  medium: string
  normal: string
  low: string
  /** The status the circle shows, read after the priority. */
  open: string
  progress: string
  waiting: string
  done: string
}

const defaultLabels: PriorityCheckLabels = {
  urgent: 'Urgent',
  high: 'High',
  medium: 'Medium',
  normal: 'Normal',
  low: 'Low',
  open: 'Open',
  progress: 'In progress',
  waiting: 'Waiting',
  done: 'Done',
}

/** The word of each level of priority among the labels. */
const PRIORITY_WORD: Record<Pressure, 'urgent' | 'high' | 'medium' | 'normal' | 'low'> = {1: 'urgent', 2: 'high', 3: 'medium', 4: 'normal', 5: 'low'}

/** 20 in a row, 28 in the head of a record. */
export type PriorityCheckSize = 16 | 20 | 28

export interface PriorityCheckProps {
  pressure: Pressure
  state: PriorityCheckState
  /** Ticks the task off (`true`) or back (`false`). Without it the circle only reads. */
  onCheckedChange?: (checked: boolean) => void
  /** What is ticked off, e.g. the title of the task: the accessible name. */
  label: string
  /** Default 20. */
  size?: PriorityCheckSize
  disabled?: boolean
  labels?: Partial<PriorityCheckLabels>
  className?: string
}

const COLOR: Record<Pressure, string> = {
  1: 'tint-pressure-1',
  2: 'tint-pressure-2',
  3: 'tint-pressure-3',
  4: 'tint-pressure-4',
  5: 'tint-pressure-5',
}

const SIZE_CLASS: Record<PriorityCheckSize, string> = {
  16: 'size-4 [&_svg]:size-2.5',
  20: 'size-5 [&_svg]:size-3',
  28: 'size-7 [&_svg]:size-4',
}

const FILL: Record<PriorityCheckState, string> = {
  open: 'fill-tinted',
  progress: 'fill-half',
  waiting: 'border-dashed fill-tinted',
  done: 'bg-(--role-c)',
}

const CIRCLE = 'relative inline-flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-(--role-c) p-0 text-white'

export function PriorityCheck({pressure, state, onCheckedChange, label, size = 20, disabled = false, labels, className}: PriorityCheckProps) {
  const l = useLabels('priorityCheck', defaultLabels, labels)
  const descriptionId = useId()
  const checked = state === 'done'
  const description = `${l[PRIORITY_WORD[pressure]]}, ${l[state]}`
  const mark = (
    <Check
      aria-hidden
      strokeWidth={3}
      className={cn('motion-spring', checked ? 'scale-100 opacity-100' : 'scale-50 opacity-0')}
    />
  )
  const look = cn(CIRCLE, COLOR[pressure], SIZE_CLASS[size], FILL[state], className)

  if (onCheckedChange === undefined) {
    return (
      <span role="img" aria-label={`${label}: ${description}`} data-slot="priority-check" data-state={state} data-pressure={pressure} className={look}>
        {mark}
      </span>
    )
  }
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      aria-describedby={descriptionId}
      disabled={disabled}
      data-slot="priority-check"
      data-state={state}
      data-pressure={pressure}
      onClick={event => {
        event.stopPropagation()
        onCheckedChange(!checked)
      }}
      className={cn(
        look,
        'cursor-pointer transition-[background-color,box-shadow,scale]',
        'pointer-fine:hover:scale-108 pointer-fine:hover:ring-3 pointer-fine:hover:ring-halo active:scale-94',
        'motion-reduce:hover:scale-100 motion-reduce:active:scale-100',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 disabled:hover:ring-0',
        'pointer-coarse:before:absolute pointer-coarse:before:left-1/2 pointer-coarse:before:top-1/2 pointer-coarse:before:size-tap pointer-coarse:before:-translate-1/2 pointer-coarse:before:content-[""]',
      )}
    >
      {mark}
      <span id={descriptionId} hidden>
        {description}
      </span>
    </button>
  )
}
