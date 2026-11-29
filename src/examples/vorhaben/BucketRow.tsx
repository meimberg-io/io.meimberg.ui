'use client'

// One linked list as the parts of a row: the mark of the tool it comes from,
// its name, source and when it was last synchronised, and its open tasks by
// priority as meta. What a linked list shows is the application's (R-30); how
// the parts stand and the frame of the row (actions, focus) are the list's.

import {Badge, formatRelativeTime, useUiLocale, type RowParts} from '../../index'
import {ClipboardList, Inbox, ListTodo, SquareKanban, Ticket} from '../../particles/icons'
import {DETAIL_NOW} from './detail-data'
import {SOURCE_OPTIONS, type Bucket, type BucketSource} from './detail-fields'
import {taskCountItems} from './UndertakingTile'

const SOURCE_ICONS: Record<BucketSource, typeof ClipboardList> = {tasks: ListTodo, tickets: Ticket, mail: Inbox, board: SquareKanban}

function SyncedAt({at}: {at: string}) {
  const locale = useUiLocale()
  return <time dateTime={at}>{formatRelativeTime(at, {locale, now: DETAIL_NOW})}</time>
}

export function bucketRow(bucket: Bucket): RowParts {
  const source = SOURCE_OPTIONS.find(option => option.value === bucket.source)
  const Icon = SOURCE_ICONS[bucket.source]
  return {
    leading: (
      <Badge shape="rounded" iconOnly leading={<Icon className="size-4" />} className="size-8 justify-center p-0">
        {source?.label}
      </Badge>
    ),
    title: bucket.name,
    description: (
      <>
        {source?.label} · <SyncedAt at={bucket.syncedAt} />
      </>
    ),
    meta: taskCountItems(bucket.tasks),
  }
}
