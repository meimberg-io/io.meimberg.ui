'use client'

// The status line of a list that is loading, in the language of the app: the
// one part of `ListPageSkeleton` that reads a context, so the skeleton itself
// renders in a server component.

import {useLabels} from '../../i18n/context'
import {defaultListPageLabels, type ListPageLabels} from './labels'

export function LoadingStatus({labels}: {labels?: Partial<ListPageLabels>}) {
  const l = useLabels('listPage', defaultListPageLabels, labels)
  return (
    <div role="status" className="sr-only">
      {l.loading}
    </div>
  )
}
