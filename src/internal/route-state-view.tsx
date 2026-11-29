// A state of a route, in the content area of the frame or, `standalone`, as
// the single card of `SingleCardPage` outside it: the shared form of
// `NotFoundState`, `NoAccessState` and `RouteErrorState`. Its first action is
// the solid button, unless an action says `primary` itself.

import type {ReactNode} from 'react'
import type {Action} from '../lib/actions'
import type {IconComponent} from '../lib/variants'
import {ActionButton} from '../molecules/ActionButton'
import {SingleCardPage} from '../templates/SingleCardPage'
import {RouteStateBody, type RouteStateTone} from './route-state'

export interface RouteStateViewProps {
  icon: IconComponent
  tone: RouteStateTone
  title: ReactNode
  description: ReactNode
  actions: readonly Action[]
  standalone: boolean
  /** What stands after the actions, e.g. technical details. */
  after?: ReactNode
  className?: string
  slot: string
}

function withPrimary(actions: readonly Action[]): Action[] {
  const visible = actions.filter(action => !action.hidden)
  if (visible.some(action => action.primary === true)) return visible
  return visible.map((action, index) => (index === 0 ? {...action, primary: true} : action))
}

export function RouteStateView({icon, tone, title, description, actions, standalone, after, className, slot}: RouteStateViewProps) {
  const shown = withPrimary(actions)
  if (standalone) {
    return (
      <SingleCardPage data-slot={slot} icon={icon} tone={tone} title={title} description={description} actions={shown} className={className}>
        {after}
      </SingleCardPage>
    )
  }
  return (
    <RouteStateBody data-slot={slot} icon={icon} tone={tone} title={title} description={description} after={after} className={className}>
      {shown.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {shown.map(action => (
            <ActionButton key={action.id} action={action} size="lg" variant={action.primary === true ? 'solid' : 'outline'} />
          ))}
        </div>
      )}
    </RouteStateBody>
  )
}
