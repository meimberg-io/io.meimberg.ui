'use client'

// CardActions — the actions of a card of the app's own, e.g. a dashboard card
// that opens a record: as row actions (E-08), one direct action as an icon and
// the rest in a menu, both in the size of the zone. They stand in the top right
// corner of the card (or inline) and show on hover and focus unless
// `permanent`. A click on them stays with them and does not reach the card.

import type { SyntheticEvent } from 'react'
import { visibleActions, type RowActions } from '../lib/actions'
import { cn } from '../lib/cn'
import { ActionButton, type ActionLinkComponent } from '../atoms/ActionButton'
import { ActionMenu } from '../atoms/ActionMenu'

type Position = 'top-right' | 'inline'

const stop = (event: SyntheticEvent) => event.stopPropagation()

export interface CardActionsProps {
  /** One direct action, shown as its icon (the label as tooltip), and the rest in the menu. */
  actions: RowActions
  /** `top-right` (default): over the corner of a card with `relative`. `inline`: in the flow. */
  position?: Position
  /** Shows the actions always instead of on hover and focus. */
  permanent?: boolean
  /** Accessible name of the menu; default the label of `ActionMenu`. */
  menuLabel?: string
  /** Renders `href` actions; default the link component of `UiProviders`, else a plain anchor. */
  linkComponent?: ActionLinkComponent
  className?: string
}

export function CardActions({ actions, position = 'top-right', permanent = false, menuLabel, linkComponent, className }: CardActionsProps) {
  const primary = actions.primary && !actions.primary.hidden ? actions.primary : undefined
  const menu = visibleActions(actions.menu)
  if (primary === undefined && menu.length === 0) return null
  return (
    <div
      data-slot="card-actions"
      className={cn(
        'flex items-center gap-0.5',
        position === 'top-right' && 'absolute top-2 right-2 z-10',
        !permanent && 'hover-reveal',
        className,
      )}
      // Events of the menu reach the card through its portal as well; they stay here.
      onClick={stop}
      onPointerDown={stop}
      onMouseDown={stop}
    >
      {primary && <ActionButton action={primary} iconOnly size="md" linkComponent={linkComponent} />}
      <ActionMenu actions={menu} size="md" label={menuLabel} linkComponent={linkComponent} />
    </div>
  )
}
