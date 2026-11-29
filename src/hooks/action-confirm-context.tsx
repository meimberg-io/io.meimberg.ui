'use client'

// The host that asks before an action with `confirm` runs (A-33). Every place
// that runs actions asks through it, so a delete asks the same way in a page
// header, a menu, the bulk bar, a dialog, on its shortcut and in the command
// palette. `UiProviders` provides it; the context lives apart from the dialog,
// so the action components read it without importing the dialog.

import {createContext, useContext} from 'react'
import {asksFirst, type Action} from '../lib/actions'

export interface ActionConfirmHost {
  /** Asks the action's question; resolves `true` once the user confirmed, `false` once they cancelled. */
  ask: (action: Action) => Promise<boolean>
}

export const ActionConfirmHostContext = createContext<ActionConfirmHost | null>(null)

/** The host of `UiProviders`; `null` outside one. */
export function useActionConfirmHost(): ActionConfirmHost | null {
  return useContext(ActionConfirmHostContext)
}

/**
 * Runs `proceed` at once for an action that does not ask, else after the user confirmed. Without a host nothing runs
 * and the console names the mistake: the action stands outside `UiProviders`.
 */
export function afterConfirm(host: ActionConfirmHost | null, action: Action, proceed: () => void): void {
  if (!asksFirst(action)) {
    proceed()
    return
  }
  if (host === null) {
    console.error(`The action "${action.id}" asks first but no host asks. Render it inside <UiProviders> or <ActionConfirmHostProvider>.`)
    return
  }
  void host.ask(action).then(confirmed => {
    if (confirmed) proceed()
  })
}
