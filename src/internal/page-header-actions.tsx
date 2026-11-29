'use client'

// The actions of a page header as data: the first is the primary button, up
// to two more are outline buttons, the rest sits in a menu. They are the
// page's commands in the palette, and an action with `shortcut` runs on its
// key while the page is in front. The action that creates a record (`create`)
// takes `C` unless it names a key of its own.

import {useRef} from 'react'
import {useActionConfirmHost} from '../hooks/action-confirm-context'
import {useActionInputHost} from '../hooks/action-input-context'
import {actionScopeContent, useShortcutScope} from '../hooks/use-shortcuts'
import {useLabels} from '../i18n/context'
import {visibleActions, type Action} from '../lib/actions'
import {ActionButton, type ActionLinkComponent} from '../molecules/ActionButton'
import {ActionMenu} from '../molecules/ActionMenu'
import {DEFAULT_SHORTCUT_LABELS} from './keyboard/labels'

/** Actions shown as buttons beside the primary one; the rest moves into the menu. */
const MAX_SECONDARY_ACTIONS = 2

/** The fixed key of the action that creates a record. */
export const CREATE_SHORTCUT = 'c'

/** The actions with the key of `create` filled in. */
export function withCreateShortcut(actions: readonly Action[]): Action[] {
  return actions.map(action => (action.create === true && action.shortcut === undefined ? {...action, shortcut: CREATE_SHORTCUT} : action))
}

export function PageHeaderActions({actions: given, linkComponent}: {actions: Action[]; linkComponent?: ActionLinkComponent}) {
  const keys = useLabels('shortcuts', DEFAULT_SHORTCUT_LABELS)
  const host = useActionInputHost()
  const confirmHost = useActionConfirmHost()
  const ref = useRef<HTMLDivElement>(null)
  const actions = withCreateShortcut(visibleActions(given))
  useShortcutScope(
    () => {
      const content = actionScopeContent([{id: 'page', label: keys.pageActions, actions, root: () => ref.current}], host, confirmHost)
      const creating = new Set(actions.filter(action => action.create === true).map(action => `page:${action.id}`))
      return {...content, shortcuts: content.shortcuts.map(shortcut => (creating.has(shortcut.id) ? {...shortcut, group: 'page' as const} : shortcut))}
    },
    {ref},
  )
  const [primary, ...others] = actions
  if (primary === undefined) return null
  const secondary = others.slice(0, MAX_SECONDARY_ACTIONS)
  const overflow = others.slice(MAX_SECONDARY_ACTIONS)
  return (
    <div ref={ref} data-slot="page-actions" className="contents">
      {secondary.map(action => (
        <ActionButton key={action.id} action={action} variant="outline" linkComponent={linkComponent} />
      ))}
      <ActionMenu actions={overflow} size="md" linkComponent={linkComponent} />
      <ActionButton action={primary} variant="solid" linkComponent={linkComponent} />
    </div>
  )
}
