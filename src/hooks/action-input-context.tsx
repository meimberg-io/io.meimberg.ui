'use client'

// The host that opens the small form of an action with `input` (R-18). `Page`
// provides it through `ActionInputHostProvider`, so every place that renders
// actions inside a page opens such an action the same way: page header, row
// menu, bulk bar, detail panel. The context lives apart from the dialog, so the
// action components read it without importing the dialog and its fields.

import {createContext, useContext} from 'react'
import type {Action} from '../lib/actions'
import type {ActionInputHost} from '../lib/record-components'

export type {ActionInputHost} from '../lib/record-components'

export const ActionInputHostContext = createContext<ActionInputHost | null>(null)

/** The host of the surrounding page; `null` outside one. */
export function useActionInputHost(): ActionInputHost | null {
  return useContext(ActionInputHostContext)
}

/** Whether the action opens a small form before it runs. Sub-actions win: such an action only opens its menu. */
export function opensActionInput(action: Action): boolean {
  return action.input !== undefined && action.children === undefined
}

/**
 * Opens the action's form through `host`. Without a host nothing opens and the console names the mistake: the
 * action stands outside a `Page` and outside an `ActionInputHostProvider`.
 */
export function openActionInput(host: ActionInputHost | null, action: Action, onDone?: () => void): void {
  if (host !== null) {
    host.open(action, onDone)
    return
  }
  console.error(`The action "${action.id}" has an input but no host opens it. Render it inside <Page> or <ActionInputHostProvider>.`)
}
