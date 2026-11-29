'use client'

// DetailDialogWrapper — the frame of a detail dialog: head with icon, title,
// description and a passive slot, a scrolling body and an optional footer.
//
// With `form` the body stands inside `Form`, so its record fields bind to it,
// and closing asks as a form dialog does: per field what is not saved yet
// saves first and the dialog stays open when a save fails; while the form
// then still holds changes, its leave guard asks, and leaving drops them.
// `titleField` edits the title in place as that field, with its error under it
// and its saving state beside it.

import {useId, useLayoutEffect, useRef, type ReactNode} from 'react'
import type {FieldValues} from 'react-hook-form'
import type {AnyRecordForm} from '../hooks/form-context'
import {DEFAULT_FORM_LABELS} from '../hooks/form-context'
import {useLabels} from '../i18n/context'
import {confirmFormClose} from '../internal/form-submit'
import {RecordTitle, titleErrorOf} from '../internal/record-title'
import {cn} from '../lib/cn'
import type {RecordForm} from '../lib/record-components'
import {Form} from '../molecules/Form'
import {DEFAULT_RECORD_FIELD_LABELS} from '../molecules/RecordField'
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from '../ui/dialog'

type Size = 'sm' | 'md' | 'lg' | 'xl'

const SIZE_CLASS: Record<Size, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
}

export interface DetailDialogWrapperProps<Row = unknown, Values extends FieldValues = FieldValues, Output = Values> {
  open: boolean
  onOpenChange: (open: boolean) => void
  size?: Size
  icon?: ReactNode
  iconBgClass?: string
  /** The heading; with `titleField` what it shows while that field is empty and cannot be edited. */
  title: ReactNode
  description?: ReactNode
  headerAside?: ReactNode
  footer?: ReactNode
  className?: string
  /** The record the dialog edits: the body stands inside `Form`, and closing saves or asks first. */
  form?: RecordForm<Row, Values, Output>
  /** With `form`: the field the title shows, edited in place as that field. */
  titleField?: string
  children: ReactNode
}

export function DetailDialogWrapper<Row = unknown, Values extends FieldValues = FieldValues, Output = Values>({
  open,
  onOpenChange,
  size = 'md',
  icon,
  iconBgClass = 'bg-surface-2',
  title,
  description,
  headerAside,
  footer,
  className,
  form: typedForm,
  titleField,
  children,
}: DetailDialogWrapperProps<Row, Values, Output>) {
  const form = typedForm as unknown as AnyRecordForm | undefined
  const fieldLabels = useLabels('recordField', DEFAULT_RECORD_FIELD_LABELS)
  const formLabels = useLabels('form', DEFAULT_FORM_LABELS)
  const titleErrorId = useId()
  const closing = useRef(false)
  const latest = useRef({form, onOpenChange})
  useLayoutEffect(() => {
    latest.current = {form, onOpenChange}
  })

  const requestClose = async () => {
    const current = latest.current.form
    if (current === undefined) {
      latest.current.onOpenChange(false)
      return
    }
    if (closing.current) return
    closing.current = true
    try {
      if (await confirmFormClose(current)) latest.current.onOpenChange(false)
    } finally {
      closing.current = false
    }
  }

  const titleError = form === undefined ? undefined : titleErrorOf(form, titleField)

  return (
    <Dialog
      open={open}
      onOpenChange={next => {
        if (!next && form !== undefined) {
          void requestClose()
          return
        }
        onOpenChange(next)
      }}
    >
      <DialogContent
        className={cn(SIZE_CLASS[size], 'bg-card max-h-[90vh] overflow-hidden flex flex-col p-0 gap-0', className)}
        onEscapeKeyDown={event => {
          // The title edited in place takes its own Escape.
          if (event.target instanceof Element && event.target.closest('input[data-slot="record-title"]') !== null) event.preventDefault()
        }}
      >
        <DialogHeader className="border-b border-border/40 px-6 pt-6 pb-4 pr-16">
          <div className="flex items-start gap-3">
            {icon && <div className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', iconBgClass)}>{icon}</div>}
            <div className="min-w-0 flex-1">
              <DialogTitle className={titleField === undefined || form === undefined ? 'truncate' : 'min-w-0'}>
                {titleField === undefined || form === undefined ? (
                  title
                ) : (
                  <RecordTitle form={form} name={titleField} fallback={title} errorId={titleError === undefined ? undefined : titleErrorId} labels={fieldLabels} size="dialog" />
                )}
              </DialogTitle>
              {titleError !== undefined && (
                <p id={titleErrorId} data-slot="title-error" className="caption mt-1 text-destructive-text">
                  {titleError}
                </p>
              )}
              {/* asChild + <div>: `description` may carry block content (rows of pills etc.). Without asChild Radix
               *  renders a <p>, where a <div> would be invalid HTML and cause a hydration error. */}
              {description && (
                <DialogDescription asChild>
                  <div>{description}</div>
                </DialogDescription>
              )}
            </div>
            {headerAside && <div className="shrink-0">{headerAside}</div>}
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {form === undefined ? (
            children
          ) : (
            <Form
              form={form}
              labels={{
                leaveTitle: formLabels.dialogLeaveTitle,
                leaveDescription: formLabels.dialogLeaveDescription,
                leaveConfirm: formLabels.dialogLeaveConfirm,
              }}
            >
              {children}
            </Form>
          )}
        </div>

        {footer && <DialogFooter className="border-t border-border/40 px-6 py-4">{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  )
}
