'use client'

// What `FormDialog` with `form` does around a submit: where the focus starts
// when it opens, and the signal that a save went through. The outcome is read
// from react-hook-form's `isSubmitting`, so a submit through Cmd+S counts the
// same as one through the save button. Where the focus goes after a save that
// failed is `useRecordForm.submit`'s business.

import {useEffect, useLayoutEffect, useRef} from 'react'
import {useFormState} from 'react-hook-form'
import {recordFormShared, type AnyRecordForm} from '../hooks/form-context'

/** The first field of `form` bound inside `container`, in document order; `null` when none is. */
export function firstFieldElement(form: AnyRecordForm, container: Element | null): HTMLElement | null {
  if (container === null) return null
  const inside = [...recordFormShared(form).elements.values()].filter(element => element.isConnected && container.contains(element))
  inside.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
  return inside[0] ?? null
}

export interface SubmitOutcomeProps {
  form: AnyRecordForm
  /** A submit ended without an error: the schema held and the save succeeded. */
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
    if (latest.current.form.errors.length === 0) latest.current.onSuccess()
  }, [isSubmitting])
  return null
}
