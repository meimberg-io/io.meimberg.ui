// One group of a list of choices under its head: the caption of the group with its icon, then its entries. Every
// grouped list draws its groups this way: the options of a combobox, the values of a filter.

import {useId, type ReactNode} from 'react'
import type {IconComponent} from '../../lib/variants'
import {cn} from '../../lib/cn'

export interface ListGroupHead {
  id: string
  label: ReactNode
  icon?: IconComponent
}

export function ListGroup({group, className, children}: {group: ListGroupHead; className?: string; children: ReactNode}) {
  const headId = useId()
  const Icon = group.icon
  return (
    <div role="group" aria-labelledby={headId} data-slot="list-group" data-group={group.id}>
      <div
        id={headId}
        role="presentation"
        data-slot="list-group-label"
        className={cn('caption flex items-center gap-1.5 pt-2.5 pb-1 font-medium text-muted-foreground [&_svg]:size-3.5', className)}
      >
        {Icon && <Icon aria-hidden />}
        {group.label}
      </div>
      {children}
    </div>
  )
}
