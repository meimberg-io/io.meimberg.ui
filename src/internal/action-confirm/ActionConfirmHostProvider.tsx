'use client'

// The one dialog that asks before an action with `confirm` runs. The question
// defaults to the action's label with a question mark, the confirming button
// to its label and its tone. Closing returns the focus to the element that
// held it when the question opened, while that element is still there.

import {useCallback, useId, useMemo, useRef, useState, type ReactNode} from 'react'
import {ActionConfirmHostContext, type ActionConfirmHost} from '../../hooks/action-confirm-context'
import {useLabels} from '../../i18n/context'
import type {Action} from '../../lib/actions'
import {fillLabel} from '../data-table/labels'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../ui/alert-dialog'

export interface ActionConfirmLabels {
  /** The question without a title of the action's own; `{label}` is the action's label. */
  question: string
  cancel: string
}

export const DEFAULT_ACTION_CONFIRM_LABELS: ActionConfirmLabels = {
  question: '{label}?',
  cancel: 'Cancel',
}

interface Pending {
  action: Action
  resolve: (confirmed: boolean) => void
  returnFocus: HTMLElement | null
}

export function ActionConfirmHostProvider({children}: {children: ReactNode}) {
  const l = useLabels('actionConfirm', DEFAULT_ACTION_CONFIRM_LABELS)
  const [pending, setPending] = useState<Pending | null>(null)
  const [open, setOpen] = useState(false)
  const answered = useRef(false)
  const descriptionId = useId()

  const host = useMemo<ActionConfirmHost>(
    () => ({
      ask: action =>
        new Promise<boolean>(resolve => {
          const active = document.activeElement
          answered.current = false
          setPending({action, resolve, returnFocus: active instanceof HTMLElement && active !== document.body ? active : null})
          setOpen(true)
        }),
    }),
    [],
  )

  const answer = useCallback(
    (confirmed: boolean) => {
      if (pending === null || answered.current) return
      answered.current = true
      setOpen(false)
      pending.resolve(confirmed)
    },
    [pending],
  )

  const action = pending?.action
  const confirm = action?.confirm === true ? {} : (action?.confirm ?? {})
  return (
    <ActionConfirmHostContext.Provider value={host}>
      {children}
      {action !== undefined && (
        <AlertDialog
          open={open}
          onOpenChange={next => {
            if (!next) answer(false)
          }}
        >
          <AlertDialogContent
            data-slot="action-confirm"
            aria-describedby={confirm.description === undefined ? undefined : descriptionId}
            onCloseAutoFocus={event => {
              const target = pending?.returnFocus
              if (target == null || !target.isConnected) return
              event.preventDefault()
              target.focus()
            }}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>{confirm.title ?? fillLabel(l.question, {label: action.label})}</AlertDialogTitle>
              {confirm.description !== undefined && <AlertDialogDescription id={descriptionId}>{confirm.description}</AlertDialogDescription>}
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => answer(false)}>{l.cancel}</AlertDialogCancel>
              <AlertDialogAction tone={action.tone === 'destructive' ? 'destructive' : undefined} onClick={() => answer(true)}>
                {confirm.confirmLabel ?? action.label}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </ActionConfirmHostContext.Provider>
  )
}
