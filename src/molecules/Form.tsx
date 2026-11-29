'use client'

// Form — the `<form>` of a `RecordForm`: provides the form to the fields bound
// by name, asks before leaving unsaved changes and saves on Cmd+S or Ctrl+S in
// explicit mode.

import {useEffect, useLayoutEffect, useRef} from 'react'
import type {FieldValues} from 'react-hook-form'
import {DEFAULT_FORM_LABELS, RecordFormProvider, recordFormShared} from '../hooks/form-context'
import {useLeaveGuard} from '../hooks/use-leave-guard'
import {useLabels} from '../i18n/context'
import type {FormProps} from '../lib/record-components'

export type {FormLabels, FormProps} from '../lib/record-components'

/** The forms with a save shortcut, in mount order; without focus inside one, the latest takes the shortcut. */
const shortcutForms: HTMLFormElement[] = []

function isSaveShortcut(event: KeyboardEvent): boolean {
  return (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 's'
}

/** The form a save shortcut belongs to: the one holding the focus, else the latest mounted. */
function shortcutTarget(): HTMLFormElement | undefined {
  const focused = document.activeElement
  return shortcutForms.find(form => focused !== null && form.contains(focused)) ?? shortcutForms.at(-1)
}

export function Form<Row, Values extends FieldValues, Output>({
  form,
  saveShortcut = true,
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
        onSubmit={event => {
          event.preventDefault()
          if (form.saveMode === 'explicit' && !form.saving) void form.submit()
        }}
      >
        {children}
      </form>
      {guard.dialog}
    </RecordFormProvider>
  )
}
