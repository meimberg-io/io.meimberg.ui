'use client'

// NoAccessState — what a route shows when the user is signed in but may not
// see it: in the content area of the frame for a page or record without
// access, or `standalone` as a single card outside the frame for an app the
// account is not admitted to. It offers the way to the start page (`homeHref`)
// unless the app gives its own actions, e.g. signing in with another account.
//
// Its props cross from a server component, its own actions excepted.

import {useLabels} from '../i18n/context'
import {RouteStateView} from '../internal/route-state-view'
import type {Action} from '../lib/actions'
import {Lock} from '../particles/icons'

export interface NoAccessStateLabels {
  title: string
  description: string
  /** The action that leads to the start page. */
  home: string
}

const defaultLabels: NoAccessStateLabels = {
  title: 'No access',
  description: 'You are signed in, but this page is not open to you. Ask whoever runs the app for access.',
  home: 'Go to start',
}

export interface NoAccessStateProps {
  /** Where the action to the start leads. Default `/`. */
  homeHref?: string
  /** Replace the action to the start, e.g. "Sign in with another account". */
  actions?: readonly Action[]
  /** Stands alone as a single card outside the frame (`SingleCardPage`). Default: in the content area of the frame. */
  standalone?: boolean
  className?: string
  labels?: Partial<NoAccessStateLabels>
}

export function NoAccessState({homeHref = '/', actions, standalone = false, className, labels}: NoAccessStateProps) {
  const l = useLabels('noAccessState', defaultLabels, labels)
  return (
    <RouteStateView
      slot="no-access-state"
      icon={Lock}
      tone="warning"
      title={l.title}
      description={l.description}
      actions={actions ?? [{id: 'home', label: l.home, href: homeHref}]}
      standalone={standalone}
      className={className}
    />
  )
}
