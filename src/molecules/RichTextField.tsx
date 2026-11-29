'use client'

// RichTextField — formatted text as one field (gap 37). The value is Markdown:
// it reads as rendered text and edits in the Markdown editor. Heavy (TipTap),
// so it lives on the subpath `@meimberg/ui/molecules/rich-text-field`;
// `FieldInput` loads it only when a form shows such a field.
//
// `edit` stands open; `onCommit` runs when the focus leaves the editor with
// its toolbar and popovers. Where the text reads and is empty, `placeholder`
// stands as its empty text, else the label `empty`. `read` shows the text with an edit button; the
// editor it opens turns back into text when the focus leaves it or on "Done",
// which is when `onCommit` runs.

import {useId, useRef, useState} from 'react'
import {Button} from '../atoms/Button'
import {useLabels} from '../i18n/context'
import {useFocusLeave} from '../internal/focus-leave'
import {cn} from '../lib/cn'
import type {RichTextFieldLabels, RichTextFieldProps} from '../lib/record-components'
import {MarkdownEditor} from '../organisms/markdown-editor'
import {EditIcon} from '../particles/icons'
import {useFormFieldId, useFormFieldLabelId} from './FormField'
import {MarkdownRenderer} from './markdown-renderer'

export type {RichTextFieldLabels, RichTextFieldProps} from '../lib/record-components'

const defaultLabels: RichTextFieldLabels = {
  edit: 'Edit',
  done: 'Done',
  empty: 'No text',
}

const DEFAULT_MIN_ROWS = 4

/** The text of a `richText` value as it reads, or the empty label. */
function RichTextView({value, empty, className}: {value: string; empty: string; className?: string}) {
  if (value.trim() === '') return <p className={cn('body-sm text-muted-foreground', className)}>{empty}</p>
  return <MarkdownRenderer value={value} className={className} />
}

export function RichTextField({
  value,
  onChange,
  onCommit,
  mode = 'edit',
  readOnly = false,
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
      <div data-slot="rich-text-field" data-mode="read" className={className}>
        <RichTextView value={value} empty={placeholder ?? l.empty} />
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
    <div data-slot="rich-text-field" data-mode="read" className={cn('group/rich-text flex min-w-0 items-start gap-2', className)}>
      <RichTextView value={value} empty={placeholder ?? l.empty} className="min-w-0 flex-1" />
      {!disabled && (
        <Button
          ref={editRef}
          type="button"
          variant="ghost"
          size="sm"
          icon={EditIcon}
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
