// The parts the states of a route share: the icon in a tinted tile, the title
// and the description, centred, in the content area of the frame
// (`RouteStateBody`) and on the single card of `SingleCardPage`. No hook and no
// context: a server component renders them.

import type {ReactNode} from 'react'
import {cn} from '../lib/cn'
import type {IconComponent, Tone} from '../lib/variants'

/** The tones a state's icon takes. */
export type RouteStateTone = Exclude<Tone, 'primary'>

const ICON_TILE: Record<RouteStateTone, string> = {
  neutral: 'bg-muted text-muted-foreground',
  info: 'bg-info/10 text-info-text',
  success: 'bg-success/10 text-success-text',
  warning: 'bg-warning/10 text-warning-text',
  destructive: 'bg-destructive/10 text-destructive-text',
}

export function RouteStateIcon({icon: Icon, tone = 'neutral', className}: {icon: IconComponent; tone?: RouteStateTone; className?: string}) {
  return (
    <div data-slot="state-icon" data-tone={tone} className={cn('flex size-12 items-center justify-center rounded-xl', ICON_TILE[tone], className)}>
      <Icon aria-hidden className="size-6" />
    </div>
  )
}

export interface RouteStateBodyProps {
  icon: IconComponent
  tone?: RouteStateTone
  title: ReactNode
  description?: ReactNode
  /** The actions under the text. */
  children?: ReactNode
  /** What stands after the actions, e.g. technical details. */
  after?: ReactNode
  className?: string
  'data-slot'?: string
}

/** A state in the content area of the frame: icon, title, description and actions, centred. */
export function RouteStateBody({icon, tone, title, description, children, after, className, 'data-slot': slot}: RouteStateBodyProps) {
  return (
    <div data-slot={slot} className={cn('flex flex-col items-center justify-center text-center py-16 px-4', className)}>
      <RouteStateIcon icon={icon} tone={tone} className="mb-4" />
      <h2 className="heading-2 font-semibold mb-2">{title}</h2>
      {description !== undefined && description !== null && <p className="body text-muted-foreground max-w-md mb-6">{description}</p>}
      {children}
      {after}
    </div>
  )
}
