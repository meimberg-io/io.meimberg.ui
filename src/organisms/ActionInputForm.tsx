'use client'

// ActionInputForm — the small form of an action with `input` (R-18) standing
// open, e.g. as a section pinned on a record page: the action's fields and a
// submit button. It saves on its own, whichever way the record saves; after a
// successful run it starts over from the input's default values and calls
// `onDone`. Enter in a single-line input submits.
//
// It renders no `<form>` element: a pinned section stands inside the record's
// own form, and forms do not nest.

import {useState, type KeyboardEvent} from 'react'
import {Button} from '../atoms/Button'
import {RecordFormProvider} from '../hooks/form-context'
import {useLeaveGuard} from '../hooks/use-leave-guard'
import {isActionDisabled} from '../lib/actions'
import {cn} from '../lib/cn'
import type {ActionInput} from '../lib/form'
import type {ActionInputFormProps} from '../lib/record-components'
import {FormErrorSummary} from '../molecules/FormErrorSummary'
import {RecordFieldScope} from '../molecules/RecordField'
import {RecordFields} from '../molecules/RecordFields'
import {actionInputEntries, useActionInputForm} from './ActionInputDialog'

export type {ActionInputFormProps} from '../lib/record-components'

// Inputs whose Enter belongs to the input: lists, pickers and multi-line text.
const OWN_ENTER = '[role="combobox"], [aria-haspopup], [aria-expanded], textarea, [contenteditable="true"]'

export function ActionInputForm({action, onDone, className}: ActionInputFormProps) {
  const [round, setRound] = useState(0)
  if (action.input === undefined) return null
  return (
    <FormContent
      key={round}
      action={action}
      input={action.input}
      className={className}
      onSubmitted={() => {
        setRound(count => count + 1)
        onDone?.()
      }}
    />
  )
}

interface FormContentProps extends Omit<ActionInputFormProps, 'onDone'> {
  input: ActionInput
  onSubmitted: () => void
}

function FormContent({action, input, className, onSubmitted}: FormContentProps) {
  const form = useActionInputForm(input, onSubmitted, true)
  const guard = useLeaveGuard({when: form.dirty})
  const disabled = isActionDisabled(action)
  const title = input.title ?? action.label

  const submit = () => {
    if (!disabled && !form.saving) void form.submit()
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' || event.defaultPrevented || event.shiftKey || event.altKey) return
    const target = event.target
    if (!(target instanceof HTMLInputElement) || target.closest(OWN_ENTER) !== null) return
    if (!event.currentTarget.contains(target)) return
    // Enter belongs to this form, not to the record's form around it.
    event.preventDefault()
    // The input parses its text on this key first; text it cannot read keeps the form from submitting.
    queueMicrotask(() => {
      if (target.getAttribute('aria-invalid') !== 'true') submit()
    })
  }

  return (
    <RecordFormProvider form={form}>
      <div role="group" aria-label={title} data-slot="action-input-form" className={cn('flex flex-col gap-4', className)} onKeyDown={handleKeyDown}>
        {input.description !== undefined && <p className="body-sm text-muted-foreground">{input.description}</p>}
        <FormErrorSummary />
        <RecordFieldScope edits="placed">
          <RecordFields fields={actionInputEntries(input)} />
        </RecordFieldScope>
        <div className="flex justify-end">
          <Button
            type="button"
            size="md"
            tone={action.tone === 'destructive' ? 'destructive' : 'primary'}
            busy={form.saving}
            disabled={disabled}
            onClick={submit}
          >
            {input.submitLabel ?? action.label}
          </Button>
        </div>
      </div>
      {guard.dialog}
    </RecordFormProvider>
  )
}
