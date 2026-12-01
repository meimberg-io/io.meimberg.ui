'use client'

// RichTextField — formatted text as one field (gap 37). The value is Markdown:
// it reads as rendered text and edits in the Markdown editor. With
// `format="html"` the value is HTML, e.g. a mail body, which only reads. Heavy (TipTap),
// so it lives on the subpath `@meimberg/ui/organisms/rich-text-field`;
// `FieldInput` loads it only when a form shows such a field.
//
// `edit` stands open; `onCommit` runs when the focus leaves the editor with
// its toolbar and popovers. Where the text reads (`read`, `readOnly`) it stands
// as text: `readOnly` on a surface of its own with the border of a field, so two
// such fields never run into each other, `read` without a frame and toolbar; a
// click on the text or the edit button, which shows on hover and with the
// focus, opens the editor; its headings read at most at the size of the body text,
// below the labels and section titles around it. A long text reads in a
// limited height with "Show more"; an empty one shows `placeholder`, else the
// label `empty`, on the surface. `read` puts an edit button at the head of the
// surface; the editor it opens turns back into text when the focus leaves it or
// on "Done", which is when `onCommit` runs.

import {useId, useLayoutEffect, useRef, useState} from 'react'
import {Button} from '../atoms/Button'
import {useLabels} from '../i18n/context'
import {useFocusLeave} from '../internal/focus-leave'
import {cn} from '../lib/cn'
import type {RichTextFieldLabels, RichTextFieldProps} from '../lib/record-components'
import {MarkdownEditor} from './markdown-editor'
import {EditIcon} from '../particles/icons'
import {useFormFieldId, useFormFieldLabelId} from '../hooks/form-field-context'
import {MarkdownRenderer, type MarkdownFormat} from '../atoms/markdown-renderer'

export type {RichTextFieldLabels, RichTextFieldProps} from '../lib/record-components'

const defaultLabels: RichTextFieldLabels = {
  edit: 'Edit',
  done: 'Done',
  empty: 'No text',
  showMore: 'Show more',
  showLess: 'Show less',
}

const DEFAULT_MIN_ROWS = 4
const DEFAULT_MAX_HEIGHT = 240

/** The surface a text that only reads stands on: the border and radius of a field, muted. */
const SURFACE = 'min-w-0 rounded-[var(--radius)] border-[1.5px] border-border'

/** The text of a `richText` value as it reads, in the damped typography, or the empty label. */
function RichTextView({value, format, empty, className}: {value: string; format: MarkdownFormat; empty: string; className?: string}) {
  if (value.trim() === '') return <p className={cn('body-sm text-muted-foreground', className)}>{empty}</p>
  return <MarkdownRenderer value={value} format={format} typography="damped" className={className} />
}

/** The text in at most `maxHeight` px, with a button that shows it whole while it is longer. */
function LimitedText({value, format, empty, maxHeight, labels}: {value: string; format: MarkdownFormat; empty: string; maxHeight: number | false; labels: RichTextFieldLabels}) {
  const contentId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const [overflows, setOverflows] = useState(false)
  const [expanded, setExpanded] = useState(false)

  useLayoutEffect(() => {
    const element = ref.current
    if (element === null || maxHeight === false) return
    const measure = () => setOverflows(element.scrollHeight > maxHeight + 1)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [maxHeight, value])

  const limited = maxHeight !== false && !expanded
  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <div
        ref={ref}
        id={contentId}
        data-slot="rich-text-content"
        data-limited={(limited && overflows) || undefined}
        className={cn('w-full min-w-0', limited && 'overflow-hidden', limited && overflows && 'mask-b-from-[calc(100%-2.5rem)]')}
        style={limited ? {maxHeight} : undefined}
      >
        <RichTextView value={value} format={format} empty={empty} />
      </div>
      {overflows && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={contentId}
          className="caption cursor-pointer rounded-sm font-medium text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setExpanded(current => !current)}
        >
          {expanded ? labels.showLess : labels.showMore}
        </button>
      )}
    </div>
  )
}

export function RichTextField({
  value,
  format = 'markdown',
  onChange,
  onCommit,
  mode = 'edit',
  readOnly: givenReadOnly = false,
  maxHeight = DEFAULT_MAX_HEIGHT,
  minRows = DEFAULT_MIN_ROWS,
  toolbar = 'full',
  disabled = false,
  invalid = false,
  placeholder,
  id,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  className,
  labels,
}: RichTextFieldProps) {
  const l = useLabels('richTextField', defaultLabels, labels)
  const contextId = useFormFieldId()
  const contextLabelId = useFormFieldLabelId()
  const textId = useId()
  const [editing, setEditing] = useState(false)
  const editRef = useRef<HTMLButtonElement>(null)
  // The editor writes Markdown: HTML only reads.
  const readOnly = givenReadOnly || format === 'html'

  const finish = () => {
    if (mode === 'read') {
      setEditing(false)
      queueMicrotask(() => editRef.current?.focus())
    }
    onCommit?.()
  }

  const leave = useFocusLeave(() => {
    if (mode === 'edit' || editing) {
      if (mode === 'read') setEditing(false)
      onCommit?.()
    }
  })

  if (readOnly) {
    return (
      <div data-slot="rich-text-field" data-mode="read" className={cn(SURFACE, 'surface-sunken px-3 py-2', className)}>
        <LimitedText value={value} format={format} empty={placeholder ?? l.empty} maxHeight={maxHeight} labels={l} />
      </div>
    )
  }

  const editor = (
    <MarkdownEditor
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      disabled={disabled}
      toolbar={toolbar}
      minRows={minRows}
      autoFocus={mode === 'read'}
      id={id ?? contextId}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel === undefined ? contextLabelId : undefined}
      aria-describedby={ariaDescribedBy}
      invalid={invalid}
    />
  )

  if (mode === 'edit') {
    return (
      <div data-slot="rich-text-field" data-mode="edit" className={cn('min-w-0', className)} {...leave}>
        {editor}
      </div>
    )
  }

  if (editing) {
    return (
      <div
        data-slot="rich-text-field"
        data-mode="editing"
        className={cn('flex min-w-0 flex-col gap-2', className)}
        {...leave}
        onKeyDown={event => {
          // Escape in the editor's own popovers (portals) closes those, not the editor.
          if (event.key === 'Escape' && !event.defaultPrevented && event.currentTarget.contains(event.target as Node)) {
            event.preventDefault()
            finish()
          }
        }}
      >
        {editor}
        <div className="flex justify-end">
          <Button type="button" variant="outline" size="sm" onClick={finish}>
            {l.done}
          </Button>
        </div>
      </div>
    )
  }

  return (
    // The text reads as text: only an editable control has a frame, and the editor gets it once it opens.
    <div data-slot="rich-text-field" data-mode="read" className={cn('group/rich flex min-w-0 items-start gap-2', className)}>
      <div
        data-slot="rich-text-read"
        className={cn('min-w-0 flex-1', !disabled && 'cursor-text')}
        onClick={event => {
          // A link or "Show more" in the text does its own work; a click anywhere else opens the editor.
          if (disabled || (event.target instanceof Element && event.target.closest('a, button') !== null)) return
          setEditing(true)
        }}
      >
        <LimitedText value={value} format={format} empty={placeholder ?? l.empty} maxHeight={maxHeight} labels={l} />
      </div>
      {!disabled && (
        <Button
          ref={editRef}
          type="button"
          variant="ghost"
          size="xs"
          icon={EditIcon}
          className="-my-0.5 shrink-0 opacity-0 transition-opacity group-hover/rich:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
          id={id ?? contextId}
          aria-describedby={ariaDescribedBy}
          aria-label={ariaLabel ? `${l.edit}: ${ariaLabel}` : undefined}
          aria-labelledby={ariaLabel === undefined && contextLabelId !== undefined ? `${textId} ${contextLabelId}` : undefined}
          onClick={() => setEditing(true)}
        >
          <span id={textId}>{l.edit}</span>
        </Button>
      )}
    </div>
  )
}
