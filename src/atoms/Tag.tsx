'use client'

// Tag — a keyword. The only fully round element of the system: 20 px high,
// without a border, a soft fill in the tint of its vocabulary (`tint`, one of
// the tints of a context) or neutral without one. `onRemove` adds the button
// that removes it. `TagAddButton` is the empty place of a row of tags: the same
// shape, dashed.
//
// The values of a field with `input: 'tags'` are tags everywhere: in a cell, a
// row, a record and a filter.

import type {ButtonHTMLAttributes, HTMLAttributes} from 'react'
import {useLabels} from '../i18n/context'
import {cn} from '../lib/cn'
import {CONTEXT_TINT_ROLE, type ContextTint} from '../lib/visual-language'
import {AddIcon, CloseIcon} from '../particles/icons'

export interface TagLabels {
  /** Accessible name of the remove button; `{label}` is the text of the tag. */
  remove: string
  /** Text of `TagAddButton` without children. */
  add: string
}

const defaultLabels: TagLabels = {
  remove: 'Remove {label}',
  add: 'Add tag',
}

const SHAPE = 'inline-flex h-5 max-w-full shrink-0 items-center gap-1 rounded-full px-2 text-[11px] leading-none font-medium whitespace-nowrap'

export interface TagProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The text of the tag. */
  label: string
  /** The tint of the tag's vocabulary; neutral without one. */
  tint?: ContextTint
  /** Adds the remove button. */
  onRemove?: () => void
  /** The remove button does nothing and reads disabled. */
  disabled?: boolean
  labels?: Partial<TagLabels>
}

export function Tag({label, tint, onRemove, disabled = false, labels, className, ...rest}: TagProps) {
  const l = useLabels('tag', defaultLabels, labels)
  return (
    <span
      data-slot="tag"
      data-tint={tint}
      className={cn(SHAPE, 'state-soft', tint === undefined ? 'tint-neutral' : CONTEXT_TINT_ROLE[tint], onRemove !== undefined && 'pr-1', className)}
      {...rest}
    >
      <span className="truncate">{label}</span>
      {onRemove !== undefined && (
        <button
          type="button"
          aria-label={l.remove.replace('{label}', label)}
          disabled={disabled}
          onClick={onRemove}
          className="inline-flex size-3.5 shrink-0 cursor-pointer items-center justify-center rounded-full hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-[11px]"
        >
          <CloseIcon aria-hidden />
        </button>
      )}
    </span>
  )
}

export interface TagAddButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** The text beside the plus. Default: `labels.add`. */
  children?: string
  labels?: Partial<TagLabels>
}

/** The empty place of a row of tags: dashed, in the shape of a tag. */
export function TagAddButton({children, labels, className, type = 'button', ...rest}: TagAddButtonProps) {
  const l = useLabels('tag', defaultLabels, labels)
  return (
    <button
      type={type}
      data-slot="tag-add"
      className={cn(
        SHAPE,
        'cursor-pointer border border-dashed border-border text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-[11px]',
        className,
      )}
      {...rest}
    >
      <AddIcon aria-hidden />
      {children ?? l.add}
    </button>
  )
}
