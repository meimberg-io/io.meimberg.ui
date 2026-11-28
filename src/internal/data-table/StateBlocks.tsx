'use client'

import type {ReactNode} from 'react'
import {Button} from '../../atoms/Button'
import {EmptyState} from '../../molecules/EmptyState'
import {AlertTriangle, Inbox} from '../../particles/icons'
import type {DataTableLabels} from './labels'
import type {DataTableError} from './types'

export function EmptyBlock({empty, labels}: {empty?: ReactNode; labels: Pick<DataTableLabels, 'emptyTitle' | 'emptyDescription'>}) {
  if (empty !== undefined) return <>{empty}</>
  return <EmptyState className="py-10" icon={Inbox} titleAs="p" title={labels.emptyTitle} description={labels.emptyDescription} />
}

export function ErrorBlock({error, labels}: {error: DataTableError; labels: Pick<DataTableLabels, 'errorTitle' | 'errorDescription' | 'retry'>}) {
  return (
    <EmptyState
      role="alert"
      className="py-10"
      icon={AlertTriangle}
      titleAs="p"
      title={error.title ?? labels.errorTitle}
      description={error.description ?? labels.errorDescription}
      action={
        error.onRetry ? (
          <Button variant="outline" onClick={error.onRetry}>
            {labels.retry}
          </Button>
        ) : undefined
      }
    />
  )
}
