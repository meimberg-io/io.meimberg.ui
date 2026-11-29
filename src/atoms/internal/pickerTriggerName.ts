// The accessible name of a popover picker's trigger (`DatePicker`,
// `MonthPicker`, `DateRangePicker`) that its caller names by `aria-label`.

import {createElement, useId, type ReactNode} from 'react'

export interface PickerTriggerName {
  /** Id of the element that holds the text the trigger shows. */
  textId: string
  /** Props of the trigger that name it. */
  triggerProps: {'aria-label'?: string; 'aria-labelledby'?: string}
  /** Holds the caller's `aria-label` for `aria-labelledby`; render it beside the trigger. */
  labelElement: ReactNode
}

/**
 * An `aria-label` alone would hide what the trigger shows, its day or its placeholder, from its name (WCAG 2.5.3,
 * label in name): the name is the caller's label, then the shown text, as the pickers of the filter menu are named.
 * A label that is the shown text, such as a chip whose placeholder is the field's label, stands once. An
 * `aria-labelledby` names the trigger as it is; without either the trigger keeps its text or its `<label for>`.
 */
export function usePickerTriggerName(ariaLabel: string | undefined, ariaLabelledBy: string | undefined, shown: ReactNode): PickerTriggerName {
  const textId = useId()
  const labelId = useId()
  if (ariaLabelledBy !== undefined || ariaLabel === undefined || ariaLabel === '') {
    return {textId, triggerProps: {'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy}, labelElement: null}
  }
  if (ariaLabel === shown) return {textId, triggerProps: {'aria-labelledby': textId}, labelElement: null}
  return {
    textId,
    triggerProps: {'aria-labelledby': `${labelId} ${textId}`},
    labelElement: createElement('span', {id: labelId, hidden: true}, ariaLabel),
  }
}
