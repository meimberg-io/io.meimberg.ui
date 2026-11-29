'use client'

// ActionMenu — renders `Action[]` as a dropdown menu behind a "more" icon
// button. `ActionMenuItems` holds the items alone and renders them for a
// dropdown or a context menu frame, so both show the same actions the same way.
// An action with `children` is a submenu of its sub-actions in either frame; an
// action with `input` opens its small form through the page's host (R-18).
// An action with `pressed` is a checkbox item, its `count` stands after the
// label. The shortcut is named in `aria-keyshortcuts`; its printed form is not
// part of the item's name.

import {Fragment} from 'react'
import {IconButton} from '../atoms/IconButton'
import {afterConfirm, useActionConfirmHost} from '../hooks/action-confirm-context'
import {openActionInput, opensActionInput, useActionInputHost} from '../hooks/action-input-context'
import {actionLinkTarget, isActionDisabled, subActions, visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import {ariaKeyShortcuts, formatShortcut} from '../lib/shortcut'
import type {ControlSize} from '../lib/variants'
import {MoreVertical, OpenExternalIcon, SaveIcon as CheckIcon} from '../particles/icons'
import {useLabels, useUiLocale} from '../i18n/context'
import {formatNumber} from '../lib/format'
import {ContextMenuItem, ContextMenuPortal, ContextMenuShortcut, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger} from '../ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import {useLinkComponent} from '../hooks/link-context'
import type {ActionLinkComponent} from './ActionButton'

export interface ActionMenuLabels {
  /** Accessible name of the trigger button. */
  trigger: string
  /** Read after the label of an `external` action, in menus and on buttons. */
  opensInNewTab: string
}

const defaultLabels: ActionMenuLabels = {
  trigger: 'More actions',
  opensInNewTab: 'opens in a new tab',
}

/** The mark of an `external` action: an icon, and the words for assistive technology. */
export function ExternalMark({label, className}: {label: string; className?: string}) {
  return (
    <>
      <OpenExternalIcon aria-hidden data-slot="external-mark" className={cn('size-3.5 shrink-0 text-muted-foreground', className)} />
      {' '}
      <span className="sr-only">({label})</span>
    </>
  )
}

const ITEM_TONE_CLASS = 'text-destructive-text focus:bg-destructive/10 focus:text-destructive-text'
const SUB_TRIGGER_STATE_CLASS = 'data-[disabled]:pointer-events-none data-[disabled]:opacity-50'

const MENU_PARTS = {
  dropdown: {
    Item: DropdownMenuItem,
    Shortcut: DropdownMenuShortcut,
    Sub: DropdownMenuSub,
    SubTrigger: DropdownMenuSubTrigger,
    SubContent: DropdownMenuSubContent,
    Portal: DropdownMenuPortal,
  },
  context: {
    Item: ContextMenuItem,
    Shortcut: ContextMenuShortcut,
    Sub: ContextMenuSub,
    SubTrigger: ContextMenuSubTrigger,
    SubContent: ContextMenuSubContent,
    Portal: ContextMenuPortal,
  },
}

export interface ActionMenuItemsProps {
  actions: readonly Action[]
  /** The menu frame the items sit in. Default `dropdown`. */
  frame?: 'dropdown' | 'context'
  /** Renders `href` actions; default the link component of `UiProviders`, else a plain anchor. */
  linkComponent?: ActionLinkComponent
  /** Runs once a chosen action is done: its `run` settled without an error, or its form was submitted. */
  onDone?: () => void
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return typeof value === 'object' && value !== null && typeof (value as PromiseLike<unknown>).then === 'function'
}

export function ActionMenuItems({actions, frame = 'dropdown', linkComponent, onDone}: ActionMenuItemsProps) {
  const Link = useLinkComponent(linkComponent)
  const {Item, Shortcut, Sub, SubTrigger, SubContent, Portal} = MENU_PARTS[frame]
  const host = useActionInputHost()
  const confirmHost = useActionConfirmHost()
  const locale = useUiLocale()
  const l = useLabels('actionMenu', defaultLabels)
  const choose = (action: Action) => {
    if (opensActionInput(action)) {
      openActionInput(host, action, onDone)
      return
    }
    afterConfirm(confirmHost, action, () => {
      const result = action.run?.()
      if (onDone === undefined) return
      if (isPromiseLike(result)) void Promise.resolve(result).then(onDone, () => {})
      else onDone()
    })
  }
  return (
    <>
      {visibleActions(actions).map(action => {
        const disabled = isActionDisabled(action)
        const reason = typeof action.disabled === 'string' ? action.disabled : undefined
        const Icon = action.icon
        const children = subActions(action)
        const toggle = action.pressed !== undefined && children === null
        const shortcut = action.shortcut !== undefined && children === null ? action.shortcut : undefined
        const content = (
          <Fragment>
            {toggle && (
              <span aria-hidden data-slot="check" className="mr-2 flex size-4 shrink-0 items-center justify-center">
                {action.pressed && <CheckIcon className="size-4" />}
              </span>
            )}
            {Icon && <Icon aria-hidden className="mr-2 size-4 shrink-0" />}
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{action.label}</span>
              {reason && <span className="caption text-muted-foreground">{reason}</span>}
            </span>
            {action.count !== undefined && ' '}
            {action.count !== undefined && (
              <span data-slot="count" className="ml-auto pl-4 caption tabular-nums text-muted-foreground">
                {formatNumber(action.count, {locale})}
              </span>
            )}
            {shortcut && (
              <Shortcut aria-hidden className={cn('pl-4', action.count !== undefined && 'ml-0')}>
                {formatShortcut(shortcut)}
              </Shortcut>
            )}
          </Fragment>
        )
        const className = cn(action.tone === 'destructive' && ITEM_TONE_CLASS)
        const itemProps = {
          'aria-keyshortcuts': shortcut === undefined ? undefined : ariaKeyShortcuts(shortcut),
          ...(toggle ? {role: 'menuitemcheckbox', 'aria-checked': action.pressed, 'data-state': action.pressed ? 'checked' : 'unchecked'} : {}),
        }
        if (children !== null) {
          return (
            <Sub key={action.id}>
              <SubTrigger disabled={disabled} className={cn(SUB_TRIGGER_STATE_CLASS, className)}>
                {content}
              </SubTrigger>
              <Portal>
                <SubContent>
                  <ActionMenuItems actions={children} frame={frame} linkComponent={Link} onDone={onDone} />
                </SubContent>
              </Portal>
            </Sub>
          )
        }
        if (action.href !== undefined && !disabled && !opensActionInput(action)) {
          return (
            <Item key={action.id} asChild className={className} {...itemProps}>
              <Link href={action.href} {...actionLinkTarget(action)}>
                {content}
                {action.external === true && <ExternalMark label={l.opensInNewTab} className="ml-auto pl-0" />}
              </Link>
            </Item>
          )
        }
        return (
          <Item
            key={action.id}
            disabled={disabled}
            className={className}
            {...itemProps}
            onSelect={() => choose(action)}
          >
            {content}
          </Item>
        )
      })}
    </>
  )
}

export interface ActionMenuProps {
  actions: readonly Action[]
  /** Accessible name of the trigger. Takes precedence over `labels.trigger`. */
  label?: string
  /** Trigger size on the control scale. Default `sm`. */
  size?: ControlSize
  /** Alignment of the menu to the trigger. Default `end`. */
  align?: 'start' | 'center' | 'end'
  linkComponent?: ActionLinkComponent
  /** Runs once a chosen action is done: its `run` settled without an error, or its form was submitted. */
  onDone?: () => void
  className?: string
  tabIndex?: number
  labels?: Partial<ActionMenuLabels>
}

export function ActionMenu({actions, label, size = 'sm', align = 'end', linkComponent, onDone, className, tabIndex, labels}: ActionMenuProps) {
  const l = useLabels('actionMenu', defaultLabels, labels)
  if (visibleActions(actions).length === 0) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton size={size} className={className} aria-label={label ?? l.trigger} tabIndex={tabIndex} onClick={event => event.stopPropagation()}>
          <MoreVertical />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align}>
        <ActionMenuItems actions={actions} linkComponent={linkComponent} onDone={onDone} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
