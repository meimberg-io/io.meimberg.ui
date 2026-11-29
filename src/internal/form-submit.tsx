'use client'

// What `FormDialog` with `form` does around a submit: where the focus starts
// when it opens, and the signal that a save went through. The moment is read
// from react-hook-form's `isSubmitting`, so a submit through Cmd+S counts the
// same as one through the save button; whether it saved, from the form's
// latest submit, so a save that answers `{ok: false}` without a message holds
// the dialog open as well. Where the focus goes after a save that
// failed is `useRecordForm.submit`'s business.

import {useEffect, useLayoutEffect, useRef} from 'react'
import {useFormState} from 'react-hook-form'
import {recordFormShared, type AnyRecordForm} from '../hooks/form-context'

/**
 * Whether a dialog that shows `form` may close, asked when the user closes it. Per field what is not saved yet saves
 * first; while the form then still holds changes, its leave guard asks. Leaving discards them. Resolves `false` to
 * stay open.
 */
export async function confirmFormClose(form: AnyRecordForm): Promise<boolean> {
  const saved = form.saveMode === 'field' ? await form.commitPending() : false
  const confirm = recordFormShared(form).confirmLeave
  if (!saved && confirm !== null && !(await confirm())) return false
  form.discard()
  return true
}

/** The first field of `form` bound inside `container`, in document order; `null` when none is. */
export function firstFieldElement(form: AnyRecordForm, container: Element | null): HTMLElement | null {
  if (container === null) return null
  const inside = [...recordFormShared(form).elements.values()].filter(element => element.isConnected && container.contains(element))
  inside.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
  return inside[0] ?? null
}

export interface SubmitOutcomeProps {
  form: AnyRecordForm
  /** A submit ended with a save that went through: the schema held and the save answered with a success. */
  onSuccess: () => void
}

/** Watches the submits of `form` and calls `onSuccess` once one went through. Renders nothing. */
export function SubmitOutcome({form, onSuccess}: SubmitOutcomeProps) {
  const {isSubmitting} = useFormState({control: form.methods.control})
  const latest = useRef({form, onSuccess})
  useLayoutEffect(() => {
    latest.current = {form, onSuccess}
  })
  const submitting = useRef(false)
  useEffect(() => {
    if (isSubmitting) {
      submitting.current = true
      return
    }
    if (!submitting.current) return
    submitting.current = false
    if (recordFormShared(latest.current.form).lastSubmitOk === true) latest.current.onSuccess()
  }, [isSubmitting])
  return null
}
