'use client'

// The title of a record edited in place as one of its fields (`titleField`),
// for the record page and the dialogs: it reads as the heading and becomes an
// input on click, Enter or F2. Enter and leaving it commit, which saves the
// field in field mode; Escape restores the value it opened with. In field mode
// the saving state stands beside it; the error stands where the caller puts
// it, named by `errorId`. An empty title reads as the field's `placeholder`,
// else its label. `SaveStatus` is the saving state of a field.

import {useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode} from 'react'
import {useController} from 'react-hook-form'
import {TextField} from '../atoms/TextField'
import {recordFormShared, type AnyRecordForm} from '../hooks/form-context'
import {cn} from '../lib/cn'
import {fieldPlaceholderOf, isFieldEditable, type FieldDefinition} from '../lib/fields'
import type {FieldSaveStatus, RecordFieldLabels} from '../lib/record-components'
import {Check} from '../particles/icons'
import {Spinner} from '../particles/Spinner'
import {fillLabel} from './collection/labels'

/** The labels a title takes from `recordField`. */
export type RecordTitleLabels = Pick<RecordFieldLabels, 'edit' | 'saving' | 'saved'>

export const DEFAULT_RECORD_TITLE_LABELS: RecordTitleLabels = {
  saving: 'Saving…',
  saved: 'Saved',
  edit: 'Edit {field}',
}

export interface RecordTitleProps {
  form: AnyRecordForm
  name: string
  /** Shown while the field is empty and cannot be edited. */
  fallback: ReactNode
  /** Id of the element that holds the title's error, while there is one. */
  errorId: string | undefined
  labels: RecordTitleLabels
  /** The type scale of the heading: `page` for a record page, `dialog` for the head of a dialog. Default `page`. */
  size?: 'page' | 'dialog'
}

function editsTitle(field: FieldDefinition<unknown>, record: unknown): boolean {
  return record === undefined ? field.editable !== undefined && field.editable !== false : isFieldEditable(field, record)
}

/** The error of the title field for the heading: its first message, while the field has one. */
export function titleErrorOf(form: AnyRecordForm, name: string | undefined): string | undefined {
  return name === undefined ? undefined : form.errors.find(entry => entry.name === name)?.message
}

export function RecordTitle({form, name, fallback, errorId, labels: l, size = 'page'}: RecordTitleProps) {
  const definition = form.fields.find(candidate => candidate.id === name)
  if (definition === undefined) throw new Error(`No field "${name}" among the fields of the form.`)
  const {field, fieldState} = useController({name, control: form.methods.control})
  const [editing, setEditing] = useState(false)
  // Set before the input unmounts, so a blur while it leaves the document does not finish a second time.
  const editingRef = useRef(false)
  const openedWith = useRef<unknown>(undefined)
  const refocus = useRef(false)
  const textRef = useRef<HTMLButtonElement | null>(null)
  const fieldRef = field.ref

  const register = useCallback(
    (element: HTMLElement | null) => {
      fieldRef(element)
      const elements = recordFormShared(form).elements
      if (element === null) {
        if (elements.get(name)?.isConnected === false) elements.delete(name)
      } else elements.set(name, element)
    },
    [fieldRef, form, name],
  )
  const registerText = useCallback(
    (element: HTMLButtonElement | null) => {
      textRef.current = element
      register(element)
    },
    [register],
  )

  useEffect(() => {
    if (editing || !refocus.current) return
    refocus.current = false
    textRef.current?.focus()
  }, [editing])

  const value = typeof field.value === 'string' ? field.value : ''
  const emptyText = fieldPlaceholderOf(definition, form.record) ?? definition.label
  const invalid = fieldState.error !== undefined
  const editable = editsTitle(definition, form.record)
  const status = form.saveMode === 'field' && editable ? <SaveStatus status={form.fieldStatus(name)} labels={l} /> : null

  if (!editable) {
    return (
      <span ref={register} tabIndex={-1} data-slot="record-title" className="min-w-0 break-words outline-none">
        {value === '' ? fallback : value}
      </span>
    )
  }

  const finish = (commit: boolean, focusText: boolean) => {
    if (!editingRef.current) return
    editingRef.current = false
    refocus.current = focusText
    setEditing(false)
    if (commit && form.saveMode === 'field') void form.commitField(name)
  }

  if (editing) {
    return (
      <span className="inline-flex max-w-full items-center gap-2">
        <TextField
          ref={register}
          autoFocus
          data-slot="record-title"
          aria-label={definition.label}
          aria-invalid={invalid || undefined}
          aria-describedby={errorId}
          value={value}
          placeholder={emptyText}
          // As wide as its text, so the input does not shrink the title to a few words while it is edited.
          style={{width: `${Math.max(value.length === 0 ? emptyText.length : value.length, 12) + 2}ch`}}
          className={cn(size === 'page' ? 'heading-1' : 'heading-2', 'h-auto min-w-0 max-w-full py-0.5')}
          onChange={event => form.setFieldValue(name, event.target.value)}
          onBlur={() => finish(true, false)}
          onKeyDown={(event: ReactKeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              finish(true, true)
            } else if (event.key === 'Escape') {
              event.preventDefault()
              form.setFieldValue(name, openedWith.current)
              finish(false, true)
            }
          }}
        />
        {status}
      </span>
    )
  }

  const start = () => {
    openedWith.current = field.value
    editingRef.current = true
    setEditing(true)
  }
  return (
    <span className="inline-flex max-w-full items-center gap-2">
      <button
        ref={registerText}
        type="button"
        data-slot="record-title"
        title={fillLabel(l.edit, {field: definition.label})}
        aria-invalid={invalid || undefined}
        aria-describedby={errorId}
        className={cn(
          '-mx-1 min-w-0 cursor-text rounded-md px-1 text-left break-words outline-none',
          'hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring',
          'aria-invalid:ring-1 aria-invalid:ring-destructive',
        )}
        onClick={start}
        onKeyDown={event => {
          if (event.key !== 'F2') return
          event.preventDefault()
          start()
        }}
      >
        {value === '' ? <span className="text-muted-foreground">{emptyText}</span> : value}
      </button>
      {status}
    </span>
  )
}

export function SaveStatus({status, labels}: {status: FieldSaveStatus; labels: Pick<RecordFieldLabels, 'saving' | 'saved'>}) {
  const text = status === 'saving' ? labels.saving : status === 'saved' ? labels.saved : ''
  return (
    <span role="status" data-slot="field-status" data-status={status} title={text || undefined} className="inline-flex size-4 shrink-0 items-center justify-center text-muted-foreground empty:size-0">
      {status === 'saving' && <Spinner className="size-3.5" />}
      {status === 'saved' && <Check aria-hidden className="size-3.5 text-success-text" />}
      {text !== '' && <span className="sr-only">{text}</span>}
    </span>
  )
}
