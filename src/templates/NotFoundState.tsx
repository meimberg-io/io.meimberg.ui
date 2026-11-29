'use client'

// NotFoundState — what a route shows when its record or page does not exist,
// the sibling of `RouteErrorState`: in the content area of the frame, e.g. the
// `not-found.tsx` of the app's route group, or `standalone` as a single card
// outside the frame, e.g. the root `not-found.tsx`. It offers the way to the
// start page (`homeHref`) unless the app gives its own actions.
//
// Its props cross from a server component: `not-found.tsx` renders it as it is.

import {useLabels} from '../i18n/context'
import {RouteStateView} from '../internal/route-state-view'
import type {Action} from '../lib/actions'
import {SearchX} from '../particles/icons'

export interface NotFoundStateLabels {
  title: string
  description: string
  /** The action that leads to the start page. */
  home: string
}

const defaultLabels: NotFoundStateLabels = {
  title: 'Page not found',
  description: 'This page does not exist or no longer exists. Check the address or go back to the start.',
  home: 'Go to start',
}

export interface NotFoundStateProps {
  /** Where the action to the start leads. Default `/`. */
  homeHref?: string
  /** Replace the action to the start, e.g. back to the list a record was looked for in. */
  actions?: readonly Action[]
  /** Stands alone as a single card outside the frame (`SingleCardPage`). Default: in the content area of the frame. */
  standalone?: boolean
  className?: string
  labels?: Partial<NotFoundStateLabels>
}

export function NotFoundState({homeHref = '/', actions, standalone = false, className, labels}: NotFoundStateProps) {
  const l = useLabels('notFoundState', defaultLabels, labels)
  return (
    <RouteStateView
      slot="not-found-state"
      icon={SearchX}
      tone="neutral"
      title={l.title}
      description={l.description}
      actions={actions ?? [{id: 'home', label: l.home, href: homeHref}]}
      standalone={standalone}
      className={className}
    />
  )
}
