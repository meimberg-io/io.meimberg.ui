'use client'

// RouteErrorState — what a route shows when it failed to load, e.g. the
// `error.tsx` of the App Router: in the content area of the frame, or
// `standalone` as a single card outside it, e.g. a `global-error.tsx`. The
// siblings `NotFoundState` and `NoAccessState` share its form.

import { useEffect } from 'react'
import { AlertTriangle } from '../particles/icons'
import { Button } from '../atoms/Button'
import { useLabels } from '../i18n/context'
import { RouteStateBody } from '../internal/route-state'
import { SingleCardPage } from '../templates/SingleCardPage'

export interface RouteErrorStateLabels {
  title: string
  description: string
  retry: string
  /** Summary of the collapsible technical details (dev only). */
  details: string
}

const defaultLabels: RouteErrorStateLabels = {
  title: 'Something went wrong',
  description: 'The page could not be loaded. Try again or reload the app.',
  retry: 'Try again',
  details: 'Technical details',
}

export interface RouteErrorStateProps {
  error: Error & { digest?: string }
  reset: () => void
  /** Stands alone as a single card outside the frame (`SingleCardPage`). Default: in the content area of the frame. */
  standalone?: boolean
  className?: string
  labels?: Partial<RouteErrorStateLabels>
}

export function RouteErrorState({ error, reset, standalone = false, className, labels }: RouteErrorStateProps) {
  const l = useLabels('routeErrorState', defaultLabels, labels)

  useEffect(() => {
    console.error(error)
  }, [error])

  // `process` is injected by bundlers like Next; guard for environments without it.
  const isDev = typeof process !== 'undefined' && process.env.NODE_ENV !== 'production'

  const details = isDev && (
    <details className='mt-6 w-full max-w-2xl text-left'>
      <summary className='caption text-muted-foreground cursor-pointer'>{l.details}</summary>
      <pre className='caption font-mono mt-2 whitespace-pre-wrap break-all bg-surface-2 p-3 rounded'>
        {error.message}
        {error.digest ? `\n\ndigest: ${error.digest}` : ''}
        {error.stack ? `\n\n${error.stack}` : ''}
      </pre>
    </details>
  )

  if (standalone) {
    return (
      <SingleCardPage
        data-slot='route-error-state'
        icon={AlertTriangle}
        tone='destructive'
        title={l.title}
        description={l.description}
        actions={[{ id: 'retry', label: l.retry, run: reset, primary: true }]}
        className={className}
      >
        {details}
      </SingleCardPage>
    )
  }

  return (
    <RouteStateBody icon={AlertTriangle} tone='destructive' title={l.title} description={l.description} after={details} className={className}>
      <Button size='lg' onClick={reset}>{l.retry}</Button>
    </RouteStateBody>
  )
}
