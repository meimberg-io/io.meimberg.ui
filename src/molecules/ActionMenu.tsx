'use client'

// ActionMenu — renders `Action[]` as a dropdown menu behind a "more" icon
// button. `ActionMenuItems` holds the items alone, so another menu frame (a
// context menu) can show the same actions.

import {Fragment} from 'react'
import {IconButton} from '../atoms/IconButton'
import {isActionDisabled, visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import {formatShortcut} from '../lib/shortcut'
import type {ControlSize} from '../lib/variants'
import {MoreVertical} from '../particles/icons'
import {useLabels} from '../i18n/context'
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

export interface ActionMenuItemsProps {
  actions: readonly Action[]
  /** Renders `href` actions; default a plain anchor. */
  linkComponent?: ActionLinkComponent
}

export function ActionMenuItems({actions, linkComponent: Link = DefaultLink}: ActionMenuItemsProps) {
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
            {action.shortcut && <DropdownMenuShortcut className="pl-4">{formatShortcut(action.shortcut)}</DropdownMenuShortcut>}
          </Fragment>
        )
        const className = cn(action.tone === 'destructive' && ITEM_TONE_CLASS)
        if (action.href !== undefined && !disabled) {
          return (
            <DropdownMenuItem key={action.id} asChild className={className}>
              <Link href={action.href}>{content}</Link>
            </DropdownMenuItem>
          )
        }
        return (
          <DropdownMenuItem
            key={action.id}
            disabled={disabled}
            className={className}
            onSelect={() => {
              void action.run?.()
            }}
          >
            {content}
          </DropdownMenuItem>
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
