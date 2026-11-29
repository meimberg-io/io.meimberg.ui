'use client'

// Form — the `<form>` of a `RecordForm`: provides the form to the fields bound
// by name, asks before leaving unsaved changes and saves on Cmd+S or Ctrl+S in
// explicit mode; with `submitShortcut` also on Cmd+Enter or Ctrl+Enter inside it.

import {useLayoutEffect, useRef} from 'react'
import type {FieldValues} from 'react-hook-form'
import {DEFAULT_FORM_LABELS, RecordFormProvider, recordFormShared} from '../hooks/form-context'
import {useLeaveGuard} from '../hooks/use-leave-guard'
import {useShortcuts} from '../hooks/use-shortcuts'
import {DEFAULT_SHORTCUT_LABELS} from '../internal/keyboard/labels'
import {useLabels} from '../i18n/context'
import type {FormProps} from '../lib/record-components'

export type {FormLabels, FormProps} from '../lib/record-components'

/** Cmd+Enter or Ctrl+Enter, whatever the platform. */
function isSubmitShortcut(event: KeyboardEvent): boolean {
  return event.key === 'Enter' && (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && !event.isComposing
}

/**
 * Cmd+S or Ctrl+S, whatever the platform. With several forms the one holding the focus takes it, else the latest
 * mounted in the layer in front (see `useShortcuts`).
 */
const SAVE_SHORTCUT = 'mod+s'

/**
 * Whether a submit event saves this form. Not: a submit that reaches it through a portal from a form of its own
 * (e.g. the link form of the Markdown editor), and a click on a button that does not declare `type="submit"`, the
 * default type of a button that a library or app control inside the form forgot to set.
 */
function isOwnSubmit(target: EventTarget, form: HTMLFormElement, event: Event): boolean {
  if (target !== form) return false
  const submitter = (event as Partial<SubmitEvent>).submitter
  return !(submitter instanceof HTMLButtonElement && submitter.getAttribute('type') === null)
}

export function Form<Row, Values extends FieldValues, Output>({
  form,
  saveShortcut = true,
  submitShortcut = false,
  children,
  labels,
  noValidate = true,
  ...rest
}: FormProps<Row, Values, Output>) {
  const l = useLabels('form', DEFAULT_FORM_LABELS, labels)
  const element = useRef<HTMLFormElement>(null)
  const guard = useLeaveGuard({when: form.leaveGuard && form.dirty, labels})
  const latest = useRef(form)

  useLayoutEffect(() => {
    latest.current = form
    recordFormShared(form).saveFailedLabel = l.saveFailed
  })

  const confirmLeave = guard.confirm
  const control = form.methods.control
  useLayoutEffect(() => {
    const shared = recordFormShared({methods: {control}})
    shared.confirmLeave = confirmLeave
    return () => {
      if (shared.confirmLeave === confirmLeave) shared.confirmLeave = null
    }
  }, [control, confirmLeave])

  const explicit = form.saveMode === 'explicit'
  const keys = useLabels('shortcuts', DEFAULT_SHORTCUT_LABELS)
  useShortcuts(
    [
      {
        id: 'save',
        shortcut: SAVE_SHORTCUT,
        label: keys.save,
        run: () => {
          if (!latest.current.saving) void latest.current.submit()
        },
      },
      // Handled by the form element itself, inside it only.
      ...(submitShortcut ? [{id: 'submit', shortcut: 'mod+enter', label: keys.submit}] : []),
    ],
    {ref: element, enabled: saveShortcut && explicit},
  )

  return (
    <RecordFormProvider form={form}>
      <form
        ref={element}
        noValidate={noValidate}
        {...rest}
        onKeyDown={event => {
          rest.onKeyDown?.(event)
          if (!submitShortcut || form.saveMode !== 'explicit' || !isSubmitShortcut(event.nativeEvent)) return
          event.preventDefault()
          if (!form.saving) void form.submit()
        }}
        onSubmit={event => {
          event.preventDefault()
          if (!isOwnSubmit(event.target, event.currentTarget, event.nativeEvent)) return
          if (form.saveMode === 'explicit' && !form.saving) void form.submit()
        }}
      >
        {children}
      </form>
      {guard.dialog}
    </RecordFormProvider>
  )
}
