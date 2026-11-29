'use client'

// Hooks to the keyboard registry (`internal/keyboard/registry`). A component
// registers a scope for as long as it is mounted: the keys it owns, the
// actions the command palette offers from it, or the navigation of the app.
// The scope belongs to the element of `ref`: its keys apply while the focus is
// in it or in the layer it stands in (the document, or the dialog around it);
// without `ref` it belongs to the document.
//
// Actions are data (`Action`): their `shortcut` runs them, and the palette
// lists them under the heading of their source. A key on an action whose
// control stands in the source's `root` clicks that control, so its busy state
// shows and a link goes through the app's link component and leave guards.

import {useEffect, useLayoutEffect, useRef, type RefObject} from 'react'
import {afterConfirm, useActionConfirmHost, type ActionConfirmHost} from './action-confirm-context'
import {openActionInput, opensActionInput, useActionInputHost, type ActionInputHost} from './action-input-context'
import {isActionDisabled, subActions, visibleActions, type Action} from '../lib/actions'
import {
  navigateTo,
  registerScope,
  requestKeyboardDialog,
  type CommandSource,
  type Shortcut,
  type ShortcutScopeContent,
} from '../internal/keyboard/registry'

export type {CommandNavigationGroup, CommandNavigationItem, CommandSource, Shortcut, ShortcutGroup} from '../internal/keyboard/registry'

export interface ShortcutScopeOptions {
  /**
   * The element the scope belongs to: its keys apply while the focus is inside it or in the same layer (the
   * document, or the dialog it stands in). Without it the scope belongs to the document and applies while no dialog
   * is in front.
   */
  ref?: RefObject<HTMLElement | null>
  /** Default `true`. */
  enabled?: boolean
}

/** Registers a scope whose content is read when a key arrives or the palette opens. Not for apps: see `useShortcuts`. */
export function useShortcutScope(content: () => ShortcutScopeContent, {ref, enabled = true}: ShortcutScopeOptions = {}): void {
  const latest = useRef(content)
  useLayoutEffect(() => {
    latest.current = content
  })
  useEffect(() => {
    if (!enabled) return
    return registerScope({element: ref === undefined ? null : () => ref.current, content: () => latest.current()})
  }, [enabled, ref])
}

/**
 * Keys of the app's own, e.g. on a page of its own built on `Page`: each runs while its scope is in front and the shortcut
 * overview lists it. A key without Cmd, Ctrl or Alt does not run while the focus is in a text field or a menu.
 */
export function useShortcuts(shortcuts: readonly Shortcut[], options?: ShortcutScopeOptions): void {
  useShortcutScope(() => ({shortcuts}), options)
}

/** Actions under one heading of the palette, e.g. the actions of the page or of the selection. */
export interface ActionShortcutSource {
  /** Stable key, unique among the sources of a scope. */
  id: string
  /** The heading in the command palette. */
  label: string
  actions: readonly Action[] | undefined
  /** Where the controls of these actions stand; a key on an action with a control there clicks the control. */
  root?: () => Element | null
  /** Runs once an action of the source is done, as `ActionButton onDone`. */
  onDone?: () => void
}

/** The control that stands for an action inside `root`: a button or link marked with its id, enabled, not a menu. */
function actionControl(root: Element, id: string): HTMLElement | null {
  const slot = Array.from(root.querySelectorAll<HTMLElement>('[data-action-id]')).find(element => element.dataset.actionId === id)
  if (slot === undefined) return null
  const control = slot.matches('button, a[href]') ? slot : slot.querySelector<HTMLElement>('button, a[href]')
  if (control === null || control.matches(':disabled, [aria-disabled="true"], [aria-haspopup]')) return null
  return control
}

/**
 * Runs an action as its control would: clicks the control in `root` when there is one, else opens its form, follows
 * its link or calls `run`. An action that opens sub-actions does nothing here.
 */
export function runAction(
  action: Action,
  {root, host, confirmHost = null, onDone}: {root?: Element | null; host: ActionInputHost | null; confirmHost?: ActionConfirmHost | null; onDone?: () => void},
): void {
  if (isActionDisabled(action) || subActions(action) !== null) return
  const control = root == null ? null : actionControl(root, action.id)
  if (control !== null) {
    control.click()
    return
  }
  if (opensActionInput(action)) {
    openActionInput(host, action, onDone)
    return
  }
  if (action.href !== undefined) {
    navigateTo(action.href, action.external === true)
    return
  }
  const {run} = action
  if (run === undefined) return
  afterConfirm(confirmHost, action, () => {
    void Promise.resolve(run()).then(
      () => onDone?.(),
      () => {},
    )
  })
}

/** Every visible action of the list and of its sub-actions that names a shortcut. */
function withShortcut(actions: readonly Action[]): Action[] {
  return visibleActions(actions).flatMap(action => [...(action.shortcut === undefined ? [] : [action]), ...withShortcut(action.children ?? [])])
}

/** The keys and the palette commands of action sources; see `useActionShortcuts`. */
export function actionScopeContent(
  sources: readonly ActionShortcutSource[],
  host: ActionInputHost | null,
  confirmHost: ActionConfirmHost | null = null,
): Required<Pick<ShortcutScopeContent, 'shortcuts' | 'commands'>> {
  const shortcuts: Shortcut[] = []
  const commands: CommandSource[] = []
  for (const source of sources) {
    const actions = visibleActions(source.actions)
    if (actions.length === 0) continue
    const command: CommandSource = {
      id: source.id,
      label: source.label,
      actions,
      run: action => runAction(action, {root: source.root?.(), host, confirmHost, onDone: source.onDone}),
    }
    commands.push(command)
    for (const action of withShortcut(actions)) {
      shortcuts.push({
        id: `${source.id}:${action.id}`,
        shortcut: action.shortcut as string,
        label: action.label,
        group: 'actions',
        disabled: isActionDisabled(action),
        // An action with sub-actions opens them in the palette.
        run: () => (subActions(action) === null ? command.run(action) : requestKeyboardDialog({kind: 'palette', source: command, action})),
      })
    }
  }
  return {shortcuts, commands}
}

export interface UseActionShortcutsOptions extends ShortcutScopeOptions {
  /** The heading of the actions in the command palette. */
  label: string
  /** Default `actions`. */
  id?: string
  onDone?: () => void
}

/**
 * The actions of a region of the app's own, e.g. a panel: an action with `shortcut` runs on its key while the region
 * is in front, and the command palette lists every visible action under `label`. The region's controls for the
 * actions carry `data-action-id`, as `ActionButton` sets it, so a key runs through the control.
 */
export function useActionShortcuts(actions: readonly Action[] | undefined, {label, id = 'actions', onDone, ...options}: UseActionShortcutsOptions): void {
  const host = useActionInputHost()
  const confirmHost = useActionConfirmHost()
  const {ref} = options
  useShortcutScope(() => actionScopeContent([{id, label, actions, root: () => ref?.current ?? null, onDone}], host, confirmHost), options)
}
