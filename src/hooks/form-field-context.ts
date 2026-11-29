'use client'

// The ids of the surrounding `FormField`: its control, its label and the error
// or note under it. The controls of the library read them, so a control in a
// `FormField` is labelled and described without props.

import {createContext, useContext} from 'react'

export interface FormFieldContextValue {
  id: string
  labelId: string
  /** Id of the error or note under the control while one stands. */
  messageId: string | undefined
}
export const FormFieldContext = createContext<FormFieldContextValue | null>(null)

/** Field id of the surrounding `<FormField>`; controls set it as their `id` when they have none of their own. */
export function useFormFieldId(): string | undefined {
  return useContext(FormFieldContext)?.id
}

/**
 * Id of the label of the surrounding `<FormField>`, for controls that are not a labelable element (such as
 * `div role="combobox"`) and take their name through `aria-labelledby`.
 */
export function useFormFieldLabelId(): string | undefined {
  return useContext(FormFieldContext)?.labelId
}

/** Id of the error or the note under the control of the surrounding `<FormField>` while one stands, for `aria-describedby`. */
export function useFormFieldMessageId(): string | undefined {
  return useContext(FormFieldContext)?.messageId
}
