// An action is data. Page header, row menu, context menu, bulk bar and command
// palette render the same actions from the same source.

import type {ActionInput} from './form'
import type {IconComponent, Tone} from './variants'

/** The question an action asks before it runs, e.g. before it deletes. */
export interface ActionConfirm {
  /** The question; default the action's label with a question mark, e.g. "Delete signal?". */
  title?: string
  /** What follows from confirming, e.g. "The signal and its notes are gone for good." */
  description?: string
  /** The label of the confirming button; default the action's label. */
  confirmLabel?: string
}

export interface Action {
  /** Stable key: React key, command id, test hook. */
  id: string
  label: string
  icon?: IconComponent
  /**
   * Keyboard shortcut in the notation `mod+k`, `shift+enter`, `c`. `mod` is
   * Cmd on macOS and Ctrl elsewhere.
   */
  shortcut?: string
  /** Default `neutral`; `destructive` for actions that delete or cannot be undone. */
  tone?: Tone
  /** `true`, or the reason shown as a tooltip. */
  disabled?: boolean | string
  /** Leaves the action out without the caller filtering its list. */
  hidden?: boolean
  /** Runs the action. A promise shows the busy state until it settles. */
  run?: () => void | Promise<void>
  /** Navigates instead of running; rendered through the app's `linkComponent`. */
  href?: string
  /**
   * With `href`: the target lies outside the app and opens in a new tab (`target="_blank"`, `rel="noopener
   * noreferrer"`), through the app's `linkComponent` as well; an icon and the words "opens in a new tab" say so.
   */
  external?: boolean
  /**
   * Opens a small form first (R-18), built with `actionInput`. Its submit is what the action does; `run` and
   * `href` are not used. Every place that shows actions opens it: page header, menus, bulk bar, detail panel.
   */
  input?: ActionInput
  /**
   * Asks before `run` runs, in the same dialog wherever the action stands: page header, menus, context menu, bulk
   * bar, detail panel, dialogs, shortcuts and the command palette. `true` asks with the defaults; the confirming
   * button takes the action's `tone`. An action with `input` asks through its form, one with `href` navigates without
   * asking. The dialog comes from `UiProviders` or an `ActionConfirmHostProvider`.
   */
  confirm?: true | ActionConfirm
  /**
   * Sub-actions, e.g. one per target status of "Set status". The action then
   * opens them (a submenu in a menu, a menu on a button) and neither runs nor
   * navigates itself. Without a visible sub-action the action is left out.
   */
  children?: Action[]
  /** Where a list of actions sits in a menu (a group header), this one is shown as a button beside it. */
  primary?: boolean
  /**
   * The action creates a record of the page, e.g. "New ticket". Among the actions of a page header it takes the
   * fixed key `C` unless it names a `shortcut` of its own.
   */
  create?: boolean
  /**
   * The action is a toggle and this is its state, e.g. a filter that is on: a button with `aria-pressed`, a checkbox
   * item in a menu. `run` switches it; the app passes the new state.
   */
  pressed?: boolean
  /** A number beside the label, e.g. how many entries the toggle shows; part of the action's accessible name. */
  count?: number
  /**
   * Where the action stands as a control of its own, e.g. in a section header, only its icon shows; the label names
   * it and shows as its tooltip. Without `icon` the label shows. Menus show the label.
   */
  iconOnly?: boolean
  /**
   * With `href`: where the action stands as a control of its own, it reads as a text link, not as a button, e.g.
   * "Show all" in a section header. Menus show it as an item.
   */
  link?: boolean
}

/** The actions of one row: at most one is shown directly, the rest live in the menu. */
export interface RowActions {
  primary?: Action
  menu?: Action[]
}

function isVisible(action: Action): boolean {
  return !action.hidden && (action.children === undefined || action.children.some(isVisible))
}

export function visibleActions(actions: readonly Action[] | undefined): Action[] {
  return (actions ?? []).filter(isVisible)
}

/** The visible sub-actions of an action that opens a menu, or `null` for an action that runs or navigates. */
export function subActions(action: Action): Action[] | null {
  return action.children === undefined ? null : visibleActions(action.children)
}

export function isActionDisabled(action: Action): boolean {
  return action.disabled === true || typeof action.disabled === 'string'
}

/** The attributes of the link of an action with `href`: a new tab for an `external` one, none otherwise. */
export function actionLinkTarget(action: Pick<Action, 'external'>): {target?: '_blank'; rel?: string} {
  return action.external === true ? {target: '_blank', rel: 'noopener noreferrer'} : {}
}

/** Whether running the action asks first: it has `confirm` and runs rather than opening a form or a menu. */
export function asksFirst(action: Action): boolean {
  return action.confirm !== undefined && action.input === undefined && action.children === undefined
}

/** Whether the action does something when chosen: it runs, navigates, opens a form or opens its sub-actions. */
export function actionDoesSomething(action: Action): boolean {
  return action.run !== undefined || action.href !== undefined || action.input !== undefined || action.children !== undefined
}
