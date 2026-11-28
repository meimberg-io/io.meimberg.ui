'use client'

// ActionMenu — renders `Action[]` as a dropdown menu behind a "more" icon
// button. `ActionMenuItems` holds the items alone and renders them for a
// dropdown or a context menu frame, so both show the same actions the same way.

import {Fragment} from 'react'
import {IconButton} from '../atoms/IconButton'
import {isActionDisabled, visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import {formatShortcut} from '../lib/shortcut'
import type {ControlSize} from '../lib/variants'
import {MoreVertical} from '../particles/icons'
import {useLabels} from '../i18n/context'
import {ContextMenuItem, ContextMenuShortcut} from '../ui/context-menu'
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuShortcut, DropdownMenuTrigger} from '../ui/dropdown-menu'
import type {ActionLinkComponent} from './ActionButton'

export interface ActionMenuLabels {
  /** Accessible name of the trigger button. */
  trigger: string
}

const defaultLabels: ActionMenuLabels = {
  trigger: 'More actions',
}

const DefaultLink: ActionLinkComponent = props => <a {...props} />

const ITEM_TONE_CLASS = 'text-destructive focus:bg-destructive/10 focus:text-destructive'

const MENU_PARTS = {
  dropdown: {Item: DropdownMenuItem, Shortcut: DropdownMenuShortcut},
  context: {Item: ContextMenuItem, Shortcut: ContextMenuShortcut},
}

export interface ActionMenuItemsProps {
  actions: readonly Action[]
  /** The menu frame the items sit in. Default `dropdown`. */
  frame?: 'dropdown' | 'context'
  /** Renders `href` actions; default a plain anchor. */
  linkComponent?: ActionLinkComponent
}

export function ActionMenuItems({actions, frame = 'dropdown', linkComponent: Link = DefaultLink}: ActionMenuItemsProps) {
  const {Item, Shortcut} = MENU_PARTS[frame]
  return (
    <>
      {visibleActions(actions).map(action => {
        const disabled = isActionDisabled(action)
        const reason = typeof action.disabled === 'string' ? action.disabled : undefined
        const Icon = action.icon
        const content = (
          <Fragment>
            {Icon && <Icon aria-hidden className="mr-2 size-4 shrink-0" />}
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{action.label}</span>
              {reason && <span className="caption text-muted-foreground">{reason}</span>}
            </span>
            {action.shortcut && <Shortcut className="pl-4">{formatShortcut(action.shortcut)}</Shortcut>}
          </Fragment>
        )
        const className = cn(action.tone === 'destructive' && ITEM_TONE_CLASS)
        if (action.href !== undefined && !disabled) {
          return (
            <Item key={action.id} asChild className={className}>
              <Link href={action.href}>{content}</Link>
            </Item>
          )
        }
        return (
          <Item
            key={action.id}
            disabled={disabled}
            className={className}
            onSelect={() => {
              void action.run?.()
            }}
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
  className?: string
  tabIndex?: number
  labels?: Partial<ActionMenuLabels>
}

export function ActionMenu({actions, label, size = 'sm', align = 'end', linkComponent, className, tabIndex, labels}: ActionMenuProps) {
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
        <ActionMenuItems actions={actions} linkComponent={linkComponent} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
