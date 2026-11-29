'use client'

// ActionInputDialog — the small form of an action with `input` (R-18) as a
// dialog: the action's fields, its schema and its submit. It saves on its own,
// whichever way the record saves; a failed run shows its messages at the fields
// and in the error overview and keeps what the user entered, a successful one
// closes the dialog and calls `onDone`. Each opening starts from the input's
// default values.
//
// `ActionInputHostProvider` is the host `Page` renders around its content: it
// opens the dialog for every action component inside the page.

import {useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode} from 'react'
import {ActionInputHostContext} from '../hooks/action-input-context'
import {recordFormShared} from '../hooks/form-context'
import {useRecordForm} from '../hooks/use-record-form'
import type {Action} from '../lib/actions'
import {fieldPlacementOf, formValuesOf, normalizeSaveResult, type ActionInput, type FieldEntry} from '../lib/form'
import type {ActionInputDialogProps, ActionInputHost, RecordForm} from '../lib/record-components'
import {Form} from '../molecules/Form'
import {FormErrorSummary} from '../molecules/FormErrorSummary'
import {RecordFieldScope} from '../molecules/RecordField'
import {RecordFields} from '../molecules/RecordFields'
import {FormDialog} from './FormDialog'

export type {ActionInputDialogProps, ActionInputHost} from '../lib/record-components'

type InputValues = Record<string, unknown>

/** The form of an action's input; `onSubmitted` runs once a submit succeeded. */
export function useActionInputForm(input: ActionInput, onSubmitted: () => void, leaveGuard: boolean): RecordForm<InputValues, InputValues, InputValues> {
  const latest = useRef({input, onSubmitted})
  useLayoutEffect(() => {
    latest.current = {input, onSubmitted}
  })
  const [defaultValues] = useState(() => ({...formValuesOf(input.fields, undefined), ...input.defaultValues?.()}))
  return useRecordForm<InputValues, InputValues, InputValues>({
    fields: input.fields,
    schema: input.schema,
    defaultValues,
    leaveGuard,
    save: {
      mode: 'explicit',
      submit: async values => {
        const result = await latest.current.input.submit(values)
        if (normalizeSaveResult(result).ok) latest.current.onSubmitted()
        return result
      },
    },
  })
}

/** The entries an input's form shows: its own, else every field in order. */
export function actionInputEntries(input: ActionInput): readonly FieldEntry[] {
  return input.entries ?? input.fields.map(field => field.id)
}

export function ActionInputDialog({action, open, onOpenChange, onDone}: ActionInputDialogProps) {
  const [opening, setOpening] = useState(0)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setOpening(count => count + 1)
  }
  if (action.input === undefined) return null
  return <DialogContent key={opening} action={action} input={action.input} open={open} onOpenChange={onOpenChange} onDone={onDone} />
}

interface DialogContentProps extends ActionInputDialogProps {
  input: ActionInput
}

function DialogContent({action, input, open, onOpenChange, onDone}: DialogContentProps) {
  const callbacks = useRef({onOpenChange, onDone})
  useLayoutEffect(() => {
    callbacks.current = {onOpenChange, onDone}
  })
  const form = useActionInputForm(
    input,
    () => {
      callbacks.current.onOpenChange(false)
      callbacks.current.onDone?.()
    },
    false,
  )
  const entries = actionInputEntries(input)
  const first = entries[0] === undefined ? undefined : fieldPlacementOf(entries[0]).field

  // The first field takes the focus once the dialog stands, instead of its close button; the dialog moves the focus
  // into its content when that has mounted in its portal, after this component's effects.
  useEffect(() => {
    if (!open || first === undefined) return
    const timer = window.setTimeout(() => recordFormShared(form).elements.get(first)?.focus(), 0)
    return () => window.clearTimeout(timer)
    // Only when the dialog opens: each opening mounts this content anew.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const title = input.title ?? action.label
  return (
    <FormDialog
      open={open}
      onOpenChange={next => {
        if (!next && form.saving) return
        onOpenChange(next)
      }}
      title={title}
      submitLabel={input.submitLabel ?? action.label}
      submitTone={action.tone === 'destructive' ? 'destructive' : 'primary'}
      submitBusy={form.saving}
      onSubmit={() => {
        void form.submit()
      }}
    >
      <Form form={form} aria-label={title} className="flex flex-col gap-4">
        {input.description !== undefined && <p className="body-sm text-muted-foreground">{input.description}</p>}
        <FormErrorSummary />
        <RecordFieldScope edits="placed">
          <RecordFields fields={entries} />
        </RecordFieldScope>
      </Form>
    </FormDialog>
  )
}

/**
 * The host of actions with input for everything inside it: opens `ActionInputDialog` for the action an
 * `ActionButton` or `ActionMenu` hands it. `Page` renders it; an app needs it only for actions outside a page.
 */
export function ActionInputHostProvider({children}: {children: ReactNode}) {
  const [current, setCurrent] = useState<{action: Action; onDone?: () => void; key: number} | null>(null)
  const [open, setOpen] = useState(false)
  const host = useMemo<ActionInputHost>(
    () => ({
      open: (action, onDone) => {
        if (action.input === undefined) return
        setCurrent(previous => ({action, onDone, key: (previous?.key ?? 0) + 1}))
        setOpen(true)
      },
    }),
    [],
  )
  return (
    <ActionInputHostContext.Provider value={host}>
      {children}
      {current !== null && <ActionInputDialog key={current.key} action={current.action} open={open} onOpenChange={setOpen} onDone={current.onDone} />}
    </ActionInputHostContext.Provider>
  )
}
