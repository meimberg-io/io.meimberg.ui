// An action is data. Page header, row menu, context menu, bulk bar and command
// palette render the same actions from the same source.

import type {IconComponent, Tone} from './variants'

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
}

/** The actions of one row: at most one is shown directly, the rest live in the menu. */
export interface RowActions {
  primary?: Action
  menu?: Action[]
}

export function visibleActions(actions: readonly Action[] | undefined): Action[] {
  return (actions ?? []).filter(action => !action.hidden)
}

export function isActionDisabled(action: Action): boolean {
  return action.disabled === true || typeof action.disabled === 'string'
}
