'use client'

// Form — the `<form>` of a `RecordForm`: provides the form to the fields bound
// by name, asks before leaving unsaved changes and saves on Cmd+S or Ctrl+S in
// explicit mode; with `submitShortcut` also on Cmd+Enter or Ctrl+Enter inside it.

import {useEffect, useLayoutEffect, useRef} from 'react'
import type {FieldValues} from 'react-hook-form'
import {DEFAULT_FORM_LABELS, RecordFormProvider, recordFormShared} from '../hooks/form-context'
import {useLeaveGuard} from '../hooks/use-leave-guard'
import {useLabels} from '../i18n/context'
import type {FormProps} from '../lib/record-components'

export type {FormLabels, FormProps} from '../lib/record-components'

/** The forms with a save shortcut, in mount order; without focus inside one, the latest takes the shortcut. */
const shortcutForms: HTMLFormElement[] = []

/** Cmd+Enter or Ctrl+Enter, whatever the platform. */
function isSubmitShortcut(event: KeyboardEvent): boolean {
  return event.key === 'Enter' && (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && !event.isComposing
}

function isSaveShortcut(event: KeyboardEvent): boolean {
  return (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 's'
}

/** The form a save shortcut belongs to: the one holding the focus, else the latest mounted. */
function shortcutTarget(): HTMLFormElement | undefined {
  const focused = document.activeElement
  return shortcutForms.find(form => focused !== null && form.contains(focused)) ?? shortcutForms.at(-1)
}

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
  useEffect(() => {
    const node = element.current
    if (!saveShortcut || !explicit || node === null) return
    shortcutForms.push(node)
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isSaveShortcut(event) || shortcutTarget() !== node) return
      event.preventDefault()
      if (!latest.current.saving) void latest.current.submit()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      shortcutForms.splice(shortcutForms.indexOf(node), 1)
    }
  }, [saveShortcut, explicit])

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
